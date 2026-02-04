import * as bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function createAdminSession(adminId: string) {
  const cookieStore = await cookies()
  cookieStore.set('admin-session', adminId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 1 week
    path: '/',
  })
}

export async function getAdminSession() {
  const cookieStore = await cookies()
  const adminId = cookieStore.get('admin-session')?.value
  
  if (!adminId) return null
  
  const admin = await db.admin.findUnique({
    where: { id: adminId },
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
      createdAt: true,
    },
  })
  
  if (!admin || !admin.isActive) {
    return null
  }
  
  return admin
}

export async function deleteAdminSession() {
  const cookieStore = await cookies()
  cookieStore.delete('admin-session')
}

export async function requireAdmin() {
  const admin = await getAdminSession()
  if (!admin) {
    throw new Error('Unauthorized')
  }
  return admin
}
