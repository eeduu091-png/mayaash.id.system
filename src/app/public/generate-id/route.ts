import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import QRCode from 'qrcode'
import sharp from 'sharp'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sequenceNumber, paymentMethod, downloadCode } = body

    if (!sequenceNumber) {
      return NextResponse.json(
        { error: 'Sequence number is required' },
        { status: 400 }
      )
    }

    // Get employee
    const employee = await db.employee.findUnique({
      where: { sequenceNumber },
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

    // Verify payment
    if (paymentMethod === 'DOWNLOAD_CODE') {
      if (!downloadCode) {
        return NextResponse.json(
          { error: 'Download code is required' },
          { status: 400 }
        )
      }

      const code = await db.downloadCode.findUnique({
        where: { code: downloadCode.toUpperCase() },
      })

      if (!code || !code.isActive || code.usageCount >= code.maxUses) {
        return NextResponse.json(
          { error: 'Invalid or expired download code' },
          { status: 403 }
        )
      }

      // Update usage count
      await db.downloadCode.update({
        where: { id: code.id },
        data: { usageCount: { increment: 1 } },
      })
    } else if (paymentMethod === 'MPESA') {
      // Check for successful payment
      const payment = await db.payment.findFirst({
        where: {
          employeeId: employee.id,
          status: 'COMPLETED',
          paymentMethod: 'MPESA',
        },
        orderBy: { createdAt: 'desc' },
      })

      if (!payment) {
        return NextResponse.json(
          { error: 'No valid payment found. Please complete payment first.' },
          { status: 403 }
        )
      }
    }

    // Generate QR code
    const qrData = JSON.stringify({
      sequenceNumber: employee.sequenceNumber,
      idNumber: employee.idNumber,
      name: employee.name,
      role: employee.role,
      territory: employee.territory?.name || employee.team || '',
      region: employee.region?.name || employee.region || '',
      department: employee.department,
      validUntil: employee.validUntil,
    })

    const qrCodeUrl = await QRCode.toDataURL(qrData, {
      width: 200,
      margin: 1,
      color: {
        dark: '#006400',
        light: '#FFFFFF',
      },
    })

    // Generate ID card using canvas
    const idCardBuffer = await generateIDCard(employee, qrCodeUrl)

    // Create download log
    await db.downloadLog.create({
      data: {
        employeeId: employee.id,
        downloadMethod: paymentMethod,
      },
    })

    // Return image
    return new NextResponse(idCardBuffer, {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="ID-${employee.sequenceNumber}.png"`,
      },
    })
  } catch (error) {
    console.error('Generate ID error:', error)
    return NextResponse.json(
      { error: 'Failed to generate ID card' },
      { status: 500 }
    )
  }
}

async function generateIDCard(employee: any, qrCodeUrl: string): Promise<Buffer> {
  const width = 1024
  const height = 650

  // Create SVG template
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <!-- Background -->
      <rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF"/>
      
      <!-- Header - Green bar -->
      <rect x="0" y="0" width="${width}" height="80" fill="#006400"/>
      
      <!-- Logo circle -->
      <circle cx="60" cy="40" r="30" fill="#FFFFFF"/>
      <text x="60" y="50" font-family="Arial" font-size="24" font-weight="bold" fill="#006400" text-anchor="middle">S</text>
      
      <!-- Company name -->
      <text x="100" y="30" font-family="Arial" font-size="18" font-weight="bold" fill="#FFFFFF">MAYAASH COMMUNICATION LTD</text>
      <text x="100" y="55" font-family="Arial" font-size="12" fill="#A8D6A8">Subsidiary of Safaricom Kenya</text>
      
      <!-- Role badge -->
      <rect x="${width - 160}" y="20" width="140" height="40" fill="#DC2626" rx="4"/>
      <text x="${width - 90}" y="46" font-family="Arial" font-size="14" font-weight="bold" fill="#FFFFFF" text-anchor="middle">${employee.role}</text>
      
      <!-- Main content area -->
      <!-- Photo placeholder -->
      <rect x="40" y="100" width="200" height="250" fill="#F3F4F6" stroke="#DC2626" stroke-width="3"/>
      <rect x="45" y="105" width="190" height="240" fill="#F3F4F6" stroke="#D4AF37" stroke-width="2"/>
      
      <!-- Photo label -->
      <text x="140" y="370" font-family="Arial" font-size="14" font-weight="bold" fill="#000000" text-anchor="middle">ID: ${employee.sequenceNumber}</text>
      
      <!-- Employee details -->
      <text x="270" y="120" font-family="Arial" font-size="12" font-weight="bold" fill="#006400">EMPLOYEE NAME</text>
      <text x="270" y="145" font-family="Arial" font-size="20" font-weight="bold" fill="#000000">${employee.name.toUpperCase()}</text>
      
      <text x="270" y="180" font-family="Arial" font-size="12" font-weight="bold" fill="#006400">ID NUMBER</text>
      <text x="270" y="205" font-family="Arial" font-size="16" fill="#000000">${employee.idNumber}</text>
      
      <text x="500" y="180" font-family="Arial" font-size="12" font-weight="bold" fill="#006400">PHONE NUMBER</text>
      <text x="500" y="205" font-family="Arial" font-size="16" fill="#000000">${employee.phoneNumber}</text>
      
      <text x="270" y="240" font-family="Arial" font-size="12" font-weight="bold" fill="#006400">TERRITORY</text>
      <text x="270" y="265" font-family="Arial" font-size="16" fill="#000000">${employee.territory?.name || employee.team || 'N/A'}</text>
      
      <text x="500" y="240" font-family="Arial" font-size="12" font-weight="bold" fill="#006400">REGION</text>
      <text x="500" y="265" font-family="Arial" font-size="16" fill="#000000">${employee.region?.name || employee.region || 'N/A'}</text>
      
      <text x="270" y="300" font-family="Arial" font-size="12" font-weight="bold" fill="#006400">DEPARTMENT</text>
      <text x="270" y="325" font-family="Arial" font-size="16" fill="#000000">${employee.department}</text>
      
      <text x="500" y="300" font-family="Arial" font-size="12" font-weight="bold" fill="#006400">VALID UNTIL</text>
      <text x="500" y="325" font-family="Arial" font-size="16" fill="#006400">${employee.validUntil ? new Date(employee.validUntil).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : 'N/A'}</text>
      
      <!-- QR Code placeholder -->
      <rect x="700" y="100" width="220" height="220" fill="#FFFFFF" stroke="#006400" stroke-width="2"/>
      <image href="${qrCodeUrl}" x="705" y="105" width="210" height="210"/>
      
      <!-- Contact box -->
      <rect x="40" y="410" width="400" height="80" fill="#006400" rx="8"/>
      <text x="60" y="440" font-family="Arial" font-size="14" font-weight="bold" fill="#FFFFFF">CONTACT:</text>
      <text x="60" y="465" font-family="Arial" font-size="14" fill="#FFFFFF">Phone: +254 747047555</text>
      <text x="60" y="485" font-family="Arial" font-size="12" fill="#A8D6A8">Email: serabsales@gmail.com</text>
      
      <!-- Footer -->
      <text x="512" y="630" font-family="Arial" font-size="10" fill="#FFFFFF" text-anchor="middle">Generated by Mayaash Communication Ltd • A Subsidiary of Safaricom Kenya</text>
      <text x="${width - 60}" y="630" font-family="Arial" font-size="10" fill="#FFFFFF" text-anchor="middle">MCL-KENYA | MCL-${employee.sequenceNumber.slice(-4)}</text>
    </svg>
  `

  // Convert SVG to PNG using sharp
  const idCardBuffer = await sharp(Buffer.from(svg))
    .png()
    .toBuffer()

  return idCardBuffer
}
