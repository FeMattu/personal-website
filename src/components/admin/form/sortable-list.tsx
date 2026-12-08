'use client'

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type HandleProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: (el: HTMLElement | null) => void
}

/** Drag handle (GripVertical) for a SortableList row; keyboard: Space to lift, arrows to move. */
export function DragHandle({
  handle,
  label,
  className,
}: {
  handle: HandleProps
  label: string
  className?: string
}) {
  return (
    <button
      type="button"
      {...handle}
      aria-label={`Trascina per riordinare: ${label}`}
      className={cn(
        'inline-flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground active:cursor-grabbing',
        className,
      )}
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  )
}

function Row({
  id,
  as: Tag,
  className,
  children,
}: {
  id: string
  as: 'li' | 'div'
  className?: string
  children: (handle: HandleProps, dragging: boolean) => ReactNode
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })
  const handle: HandleProps = {
    ...attributes,
    ...listeners,
    ref: setActivatorNodeRef,
  } as HandleProps
  return (
    <Tag
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(className, isDragging && 'relative z-10 opacity-90')}
    >
      {children(handle, isDragging)}
    </Tag>
  )
}

/**
 * dnd-kit wrapper (§3.4). Calls `onReorder` with the new array (optimistic: the caller updates state
 * and persists). `layout="grid"` for tile grids.
 */
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  renderItem,
  layout = 'list',
  as = 'li',
  className,
  itemClassName,
}: {
  items: T[]
  onReorder: (next: T[]) => void
  renderItem: (item: T, handle: HandleProps, index: number, dragging: boolean) => ReactNode
  layout?: 'list' | 'grid'
  as?: 'li' | 'div'
  className?: string
  itemClassName?: string
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = items.findIndex((i) => i.id === active.id)
    const to = items.findIndex((i) => i.id === over.id)
    if (from < 0 || to < 0) return
    onReorder(arrayMove(items, from, to))
  }
  const Wrapper = as === 'li' ? 'ul' : 'div'
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext
        items={items.map((i) => i.id)}
        strategy={layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}
      >
        <Wrapper className={className}>
          {items.map((item, index) => (
            <Row key={item.id} id={item.id} as={as} className={itemClassName}>
              {(handle, dragging) => renderItem(item, handle, index, dragging)}
            </Row>
          ))}
        </Wrapper>
      </SortableContext>
    </DndContext>
  )
}
