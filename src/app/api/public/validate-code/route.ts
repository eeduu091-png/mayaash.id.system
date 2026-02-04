import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code } = body

    if (!code) {
      return NextResponse.json(
        { error: 'Code is required' },
        { status: 400 }
      )
    }

    const downloadCode = await db.downloadCode.findUnique({
      where: { code: code.toUpperCase() },
    })

    if (!downloadCode) {
      return NextResponse.json(
        { error: 'Invalid download code' },
        { status: 404 }
      )
    }

    // Check if code is active
    if (!downloadCode.isActive) {
      return NextResponse.json(
        { error: 'Download code has been deactivated' },
        { status: 403 }
      )
    }

    // Check if code has expired
    if (downloadCode.expiresAt && downloadCode.expiresAt < new Date()) {
      return NextResponse.json(
        { error: 'Download code has expired' },
        { status: 403 }
      )
    }

    // Check if code has reached max uses
    if (downloadCode.usageCount >= downloadCode.maxUses) {
      return NextResponse.json(
        { error: 'Download code has reached maximum uses' },
        { status: 403 }
      )
    }

    return NextResponse.json({
      valid: true,
      remainingUses: downloadCode.maxUses - downloadCode.usageCount,
      expiresAt: downloadCode.expiresAt,
    })
  } catch (error) {
    console.error('Validate code error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
