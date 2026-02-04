import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const regionId = searchParams.get('regionId')

    const territories = await db.territory.findMany({
      where: {
        isActive: true,
        ...(regionId && { regionId }),
      },
      include: {
        region: true,
      },
      orderBy: {
        name: 'asc',
      },
    })

    return NextResponse.json({ territories })
  } catch (error) {
    console.error('Get territories error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch territories' },
      { status: 500 }
    )
  }
}
