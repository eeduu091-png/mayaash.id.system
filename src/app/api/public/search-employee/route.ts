import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { idNumber, sequenceNumber } = body

    if (!idNumber && !sequenceNumber) {
      return NextResponse.json(
        { error: 'ID Number or Sequence Number is required' },
        { status: 400 }
      )
    }

    let searchValue = idNumber || sequenceNumber
    if (!searchValue) {
      return NextResponse.json(
        { error: 'ID Number or Sequence Number is required' },
        { status: 400 }
      )
    }

    // Trim and normalize input
    searchValue = searchValue.trim()
    console.log('Searching for employee with:', { idNumber, sequenceNumber, searchValue })

    let employee = null

    // First try by sequenceNumber if provided
    if (sequenceNumber) {
      employee = await db.employee.findUnique({
        where: { sequenceNumber },
        include: {
          territory: true,
          region: true,
        },
      })
      
      if (employee) {
        console.log('Employee found by sequence number:', employee.id)
      }
    }

    // If not found and idNumber provided, try by idNumber
    if (!employee && idNumber) {
      console.log('Searching by ID number...')
      
      // Try exact match
      employee = await db.employee.findUnique({
        where: { idNumber },
        include: {
          territory: true,
          region: true,
        },
      })
      
      if (!employee) {
        console.log('Exact match not found, trying by phone number...')
        // Try by phone number
        employee = await db.employee.findFirst({
          where: {
            phoneNumber: idNumber,
          },
          include: {
            territory: true,
            region: true,
          },
        })
        
        if (employee) {
          console.log('Employee found by phone number:', employee.id)
        }
      }
    }

    // If still not found, try by phoneNumber
    if (!employee && searchValue) {
      console.log('Trying by phone number...')
      employee = await db.employee.findFirst({
        where: {
          phoneNumber: searchValue,
        },
        include: {
          territory: true,
          region: true,
        },
      })
      
      if (employee) {
        console.log('Employee found by phone number:', employee.id)
      }
    }

    if (!employee) {
      console.log('Employee not found with search term:', searchValue)
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      )
    }

    console.log('Employee found:', { id: employee.id, name: employee.name, isActive: employee.isActive })

    return NextResponse.json({
      employee: {
        sequenceNumber: employee.sequenceNumber,
        idNumber: employee.idNumber,
        name: employee.name,
        phoneNumber: employee.phoneNumber,
        role: employee.role,
        territory: employee.territory?.name || employee.team || '',
        territoryId: employee.territoryId,
        region: employee.region?.name || employee.region || '',
        regionId: employee.regionId,
        department: employee.department,
        validUntil: employee.validUntil,
        hasPhoto: !!employee.passportPhoto,
        isActive: employee.isActive,
      },
    })
  } catch (error) {
    console.error('Search employee error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
