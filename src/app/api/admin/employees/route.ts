import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

// GET all employees with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search') || ''
    const isActive = searchParams.get('isActive')
    const territoryId = searchParams.get('territoryId')
    const regionId = searchParams.get('regionId')

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = {}
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { idNumber: { contains: search } },
        { phoneNumber: { contains: search } },
        { sequenceNumber: { contains: search } },
      ]
    }
    
    if (isActive !== null && isActive !== undefined) {
      where.isActive = isActive === 'true'
    }
    
    if (territoryId) {
      where.territoryId = territoryId
    }
    
    if (regionId) {
      where.regionId = regionId
    }

    const [employees, total] = await Promise.all([
      db.employee.findMany({
        where,
        skip,
        take: limit,
        include: {
          territory: true,
          region: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      db.employee.count({ where }),
    ])

    return NextResponse.json({
      employees,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Get employees error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST create new employee
export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()

    const {
      idNumber,
      phoneNumber,
      name,
      role,
      territoryId,
      regionId,
      department,
      team,
      comment,
      isActive,
    } = body

    // Validate required fields
    if (!idNumber || !phoneNumber || !name) {
      return NextResponse.json(
        { error: 'ID Number, Phone Number, and Name are required' },
        { status: 400 }
      )
    }

    // Check if employee with same ID or phone exists
    const existingEmployee = await db.employee.findFirst({
      where: {
        OR: [
          { idNumber },
          { phoneNumber },
        ],
      },
    })

    if (existingEmployee) {
      return NextResponse.json(
        { error: 'Employee with this ID Number or Phone Number already exists' },
        { status: 409 }
      )
    }

    // Generate sequence number
    const sequenceNumber = await generateSequenceNumber()

    // Create employee
    const employee = await db.employee.create({
      data: {
        sequenceNumber,
        idNumber,
        phoneNumber,
        name,
        role: role || 'BRAND AMBASSADOR',
        territoryId,
        regionId,
        department: department || 'SAFARICOM DISTRIBUTION',
        team,
        comment,
        isActive: isActive ?? true,
        createdBy: admin.id,
        validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
      },
      include: {
        territory: true,
        region: true,
      },
    })

    return NextResponse.json({ employee }, { status: 201 })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Create employee error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper function to generate unique sequence number
async function generateSequenceNumber(): Promise<string> {
  const timestamp = Date.now().toString().slice(-8)
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return `${timestamp}${random}`
}
