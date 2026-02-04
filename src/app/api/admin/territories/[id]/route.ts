import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

// PUT update territory
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin()
    
    const body = await request.json()
    const { name, code, regionId } = body

    if (!name || !code || !regionId) {
      return NextResponse.json(
        { error: 'Name, code, and region are required' },
        { status: 400 }
      )
    }

    const territory = await db.territory.update({
      where: { id: params.id },
      data: { name: name.toUpperCase(), code: code.toUpperCase(), regionId },
    })

    return NextResponse.json({ territory })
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
    console.error('Update territory error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE territory
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin()
    
    await db.territory.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Delete territory error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
