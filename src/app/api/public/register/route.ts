import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST create new user registration
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      idNumber,
      phoneNumber,
      name,
      email,
      territoryId,
      regionId,
      team,
      role,
    } = body

    // Validate required fields
    if (!idNumber || !phoneNumber || !name) {
      return NextResponse.json(
        { error: 'ID Number, Phone Number, and Name are required' },
        { status: 400 }
      )
    }

    // Check if user with same ID or phone already exists
    const existingUser = await db.userRegistration.findFirst({
      where: {
        OR: [
          { idNumber },
          { phoneNumber },
        ],
      },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this ID Number or Phone Number already registered' },
        { status: 409 }
      )
    }

    // Check if employee with same ID or phone already exists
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
        { error: 'You are already registered as an employee. Please contact admin if you need assistance.' },
        { status: 409 }
      )
    }

    // Get region and territory names if IDs are provided
    let regionName = undefined
    let territoryName = undefined

    if (regionId) {
      const region = await db.region.findUnique({
        where: { id: regionId },
      })
      if (region) {
        regionName = region.name
      }
    }

    if (territoryId) {
      const territory = await db.territory.findUnique({
        where: { id: territoryId },
      })
      if (territory) {
        territoryName = territory.name
      }
    }

    // Create registration
    const registration = await db.userRegistration.create({
      data: {
        idNumber,
        phoneNumber,
        name: name.toUpperCase(),
        email,
        territory: territoryName?.toUpperCase(),
        region: regionName?.toUpperCase(),
        team: team?.toUpperCase(),
        role: role?.toUpperCase() || 'BRAND AMBASSADOR',
        isActive: false, // Inactive until admin approval
      },
    })

    return NextResponse.json({
      success: true,
      registration: {
        id: registration.id,
        idNumber: registration.idNumber,
        name: registration.name,
      },
      message: 'Registration submitted successfully. Please wait for admin approval.',
    }, { status: 201 })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
