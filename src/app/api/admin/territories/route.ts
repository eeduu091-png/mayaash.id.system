import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

// GET all territories
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    
    const { searchParams } = new URL(request.url)
    const regionId = searchParams.get('regionId')

    const territories = await db.territory.findMany({
      where: {
        isActive: true,
        ...(regionId && { regionId }),
      },
      include: {
        region: true,
        _count: {
          select: { employees: true },
        },
      },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json({ territories })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Get territories error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST create territory
export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const { name, code, regionId } = body

    if (!name || !code || !regionId) {
      return NextResponse.json(
        { error: 'Name, code, and region are required' },
        { status: 400 }
      )
    }

    // Verify region exists
    const region = await db.region.findUnique({
      where: { id: regionId },
    })

    if (!region) {
      return NextResponse.json(
        { error: 'Region not found' },
        { status: 404 }
      )
    }

    const territory = await db.territory.create({
      data: {
        name: name.toUpperCase(),
        code: code.toUpperCase(),
        regionId,
        createdBy: admin.id,
      },
      include: {
        region: true,
      },
    })

    return NextResponse.json({ territory }, { status: 201 })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Territory with this name already exists in this region' },
        { status: 409 }
      )
    }
    console.error('Create territory error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
