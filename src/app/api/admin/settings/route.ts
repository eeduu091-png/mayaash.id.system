import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { db } from '@/lib/db'

// GET settings
export async function GET(request: NextRequest) {
  try {
    await requireAdmin()
    
    const config = await db.darajaConfig.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    })

    // Don't return sensitive credentials
    const safeConfig = config
      ? {
          environment: config.environment,
          shortcode: config.shortcode,
          tillNumber: config.tillNumber,
          hasCredentials: !!(config.consumerKey && config.consumerSecret && config.passkey),
        }
      : {
          environment: 'SANDBOX',
          shortcode: '',
          tillNumber: '6604923',
          hasCredentials: false,
        }

    return NextResponse.json({ config: safeConfig })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Get settings error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST update settings
export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const { action, config } = body

    if (action === 'save-daraja') {
      if (!config.consumerKey || !config.consumerSecret || !config.passkey) {
        return NextResponse.json(
          { error: 'Consumer Key, Consumer Secret, and Pass Key are required' },
          { status: 400 }
        )
      }

      // Deactivate existing configs
      await db.darajaConfig.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      })

      // Create new config
      const newConfig = await db.darajaConfig.create({
        data: {
          consumerKey: config.consumerKey,
          consumerSecret: config.consumerSecret,
          passkey: config.passkey,
          shortcode: config.shortcode || '174379',
          environment: config.environment || 'SANDBOX',
          tillNumber: '6604923',
          isActive: true,
          createdBy: admin.id,
        },
      })

      return NextResponse.json({ success: true, config: newConfig })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Update settings error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
