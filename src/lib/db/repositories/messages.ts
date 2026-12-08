import 'server-only'
import { prisma } from '@/lib/db/prisma'

export const messagesRepo = {
  create: (data: {
    name: string
    email: string
    body: string
    locale: string | null
    ipHash: string
  }) => prisma.message.create({ data }),
  countSince: (ipHash: string, since: Date) =>
    prisma.message.count({ where: { ipHash, createdAt: { gte: since } } }),
  recent: (take = 5) => prisma.message.findMany({ orderBy: { createdAt: 'desc' }, take }),
  unreadCount: () => prisma.message.count({ where: { read: false } }),
  markRead: (id: string) => prisma.message.update({ where: { id }, data: { read: true } }),
  remove: (id: string) => prisma.message.delete({ where: { id } }),
}
