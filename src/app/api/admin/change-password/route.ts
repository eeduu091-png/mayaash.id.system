import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, hashPassword, verifyPassword } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const { currentPassword, newPassword, securityCode } = body

    if (!currentPassword || !newPassword || !securityCode) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    // Get full admin data
    const adminData = await db.admin.findUnique({
      where: { id: admin.id },
    })

    if (!adminData) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      )
    }

    // Verify security code
    if (adminData.securityCode !== securityCode) {
      return NextResponse.json(
        { error: 'Invalid security code' },
        { status: 400 }
      )
    }

    // Verify current password
    const isValid = await verifyPassword(currentPassword, adminData.password)
    if (!isValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 401 }
      )
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword)

    // Update password
    await db.admin.update({
      where: { id: admin.id },
      data: {
        password: hashedPassword,
        lastPasswordChange: new Date(),
      },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    console.error('Change password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
