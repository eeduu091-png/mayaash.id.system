import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

// GET single employee
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin()
    
    const employee = await db.employee.findUnique({
      where: { id: params.id },
      include: {
        territory: true,
        region: true,
      },
    })

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ employee })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Get employee error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT update employee
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin()
    
    const employeeId = params.id
    
    if (!employeeId) {
      return NextResponse.json(
        { error: 'Employee ID is required' },
        { status: 400 }
      )
    }
    
    const body = await request.json()

    const {
      name,
      role,
      territoryId,
      regionId,
      department,
      team,
      comment,
      isActive,
    } = body

    console.log('PUT employee update:', { id: employeeId, isActive, bodyKeys: Object.keys(body) })

    // Build update data
    const updateData: any = {}
    if (name) updateData.name = name
    if (role) updateData.role = role
    if (territoryId !== undefined) updateData.territoryId = territoryId
    if (regionId !== undefined) updateData.regionId = regionId
    if (department) updateData.department = department
    if (team !== undefined) updateData.team = team
    if (comment !== undefined) updateData.comment = comment
    if (typeof isActive === 'boolean') updateData.isActive = isActive

    const employee = await db.employee.update({
      where: { id: employeeId },
      data: updateData,
      include: {
        territory: true,
        region: true,
      },
    })

    console.log('Employee updated:', { id: employeeId, isActive: updateData.isActive, result: employee.isActive })

    return NextResponse.json({ employee })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Update employee error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE employee
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin()
    
    await db.employee.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Delete employee error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
