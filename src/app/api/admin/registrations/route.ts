import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

// GET all user registrations
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    
    const { searchParams } = new URL(request.url)
    const isActive = searchParams.get('isActive')

    const where: any = {}
    if (isActive !== null && isActive !== undefined) {
      where.isActive = isActive === 'true'
    }

    const registrations = await db.userRegistration.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ registrations })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Get registrations error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST approve/reject registration
export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    
    const body = await request.json()
    const { registrationId, action } = body

    if (!registrationId || !action) {
      return NextResponse.json(
        { error: 'Registration ID and action are required' },
        { status: 400 }
      )
    }

    const registration = await db.userRegistration.findUnique({
      where: { id: registrationId },
    })

    if (!registration) {
      return NextResponse.json(
        { error: 'Registration not found' },
        { status: 404 }
      )
    }

    if (action === 'approve') {
      // Check if employee already exists
      const existingEmployee = await db.employee.findFirst({
        where: {
          OR: [
            { idNumber: registration.idNumber },
            { phoneNumber: registration.phoneNumber },
          ],
        },
      })

      if (existingEmployee) {
        return NextResponse.json(
          { error: 'Employee with this ID or phone already exists' },
          { status: 409 }
        )
      }

      // Find or create region and territory
      let regionId: string | undefined
      let territoryId: string | undefined

      if (registration.region) {
        const region = await db.region.findFirst({
          where: {
            OR: [
              { name: registration.region },
              { code: registration.region },
            ],
          },
        })
        regionId = region?.id

        if (region && registration.territory) {
          const territory = await db.territory.findFirst({
            where: {
              name: registration.territory,
              regionId: region.id,
            },
          })
          territoryId = territory?.id
        }
      }

      // Generate sequence number
      const timestamp = Date.now().toString().slice(-8)
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
      const sequenceNumber = `${timestamp}${random}`

      // Create employee from registration
      await db.employee.create({
        data: {
          sequenceNumber,
          idNumber: registration.idNumber,
          phoneNumber: registration.phoneNumber,
          name: registration.name,
          role: registration.role || 'BRAND AMBASSADOR',
          regionId,
          territoryId,
          department: 'SAFARICOM DISTRIBUTION',
          team: registration.team,
          isActive: true,
          validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      })

      // Mark registration as active (or we could delete it)
      await db.userRegistration.update({
        where: { id: registrationId },
        data: {
          isActive: true,
          sequenceNumber,
        },
      })

      return NextResponse.json({ 
        success: true,
        message: 'Registration approved successfully' 
      })
    } else if (action === 'reject') {
      await db.userRegistration.delete({
        where: { id: registrationId },
      })

      return NextResponse.json({ 
        success: true,
        message: 'Registration rejected' 
      })
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "approve" or "reject"' },
        { status: 400 }
      )
    }
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Process registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
