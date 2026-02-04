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

    let employee = null

    if (sequenceNumber) {
      employee = await db.employee.findUnique({
        where: { sequenceNumber },
        include: {
          territory: true,
          region: true,
        },
      })
    } else if (idNumber) {
      employee = await db.employee.findUnique({
        where: { idNumber },
        include: {
          territory: true,
          region: true,
        },
      })
    }

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      valid: true,
      isActive: employee.isActive,
      employee: {
        sequenceNumber: employee.sequenceNumber,
        idNumber: employee.idNumber,
        name: employee.name,
        role: employee.role,
        territory: employee.territory?.name || employee.team || 'N/A',
        region: employee.region?.name || employee.region || 'N/A',
        validUntil: employee.validUntil,
      },
    })
  } catch (error) {
    console.error('Verify error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
