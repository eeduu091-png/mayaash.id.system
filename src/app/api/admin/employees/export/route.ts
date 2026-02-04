import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

// GET export all employees as CSV
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    
    const employees = await db.employee.findMany({
      include: {
        territory: true,
        region: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    // Create CSV content
    const headers = [
      'Sequence Number',
      'ID Number',
      'Name',
      'Phone Number',
      'Role',
      'Territory',
      'Region',
      'Department',
      'Team',
      'Status',
      'Valid Until',
      'Created At',
    ]

    const rows = employees.map((emp) => [
      emp.sequenceNumber,
      emp.idNumber,
      emp.name,
      emp.phoneNumber,
      emp.role,
      emp.territory?.name || emp.team || '',
      emp.region?.name || '',
      emp.department,
      emp.team || '',
      emp.isActive ? 'Active' : 'Inactive',
      emp.validUntil ? new Date(emp.validUntil).toISOString() : '',
      new Date(emp.createdAt).toISOString(),
    ])

    // Convert to CSV
    const csvContent = [
      headers.join(','),
      ...rows.map((row) => 
        row.map((cell) => {
          // Escape commas and quotes
          const cellStr = String(cell || '')
          if (cellStr.includes(',') || cellStr.includes('"')) {
            return `"${cellStr.replace(/"/g, '""')}"`
          }
          return cellStr
        }).join(',')
      ),
    ].join('\n')

    // Return CSV file
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="employees-${new Date().toISOString().slice(0,10)}.csv"`,
      },
    })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Export error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
