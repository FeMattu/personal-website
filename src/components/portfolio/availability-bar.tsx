/** Thin strip above the navbar: green dot + availability message + location (§4.1). */
export function AvailabilityBar({ message, location }: { message: string; location: string }) {
  return (
    <div className="border-b">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-6 py-2 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <span aria-hidden className="size-1.5 rounded-full bg-success" />
          {message}
        </p>
        {location ? <p className="hidden sm:block">{location}</p> : null}
      </div>
    </div>
  )
}
