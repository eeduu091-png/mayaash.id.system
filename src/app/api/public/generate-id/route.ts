import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import QRCode from 'qrcode'
import sharp from 'sharp'

// POST generate ID card
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sequenceNumber, paymentMethod, downloadCode, photoData } = body

    if (!sequenceNumber) {
      return NextResponse.json(
        { error: 'Sequence number is required' },
        { status: 400 }
      )
    }

    // Get employee data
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
    let paymentVerified = false

    if (paymentMethod === 'DOWNLOAD_CODE' && downloadCode) {
      const code = await db.downloadCode.findUnique({
        where: { code: downloadCode.toUpperCase() },
      })

      if (!code || !code.isActive) {
        return NextResponse.json(
          { error: 'Invalid or inactive download code' },
          { status: 403 }
        )
      }

      if (code.expiresAt && code.expiresAt < new Date()) {
        return NextResponse.json(
          { error: 'Download code has expired' },
          { status: 403 }
        )
      }

      if (code.usageCount >= code.maxUses) {
        return NextResponse.json(
          { error: 'Download code has reached maximum uses' },
          { status: 403 }
        )
      }

      paymentVerified = true

      // Update code usage
      await db.downloadCode.update({
        where: { id: code.id },
        data: { usageCount: { increment: 1 } },
      })
    } else if (paymentMethod === 'MPESA') {
      const payment = await db.payment.findFirst({
        where: {
          employeeId: employee.id,
          status: 'COMPLETED',
          paymentMethod: 'MPESA',
        },
        orderBy: { createdAt: 'desc' },
      })

      if (payment) {
        paymentVerified = true
      } else {
        return NextResponse.json(
          { error: 'Payment not completed. Please complete payment first.' },
          { status: 402 }
        )
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid payment method' },
        { status: 400 }
      )
    }

    // Log download
    await db.downloadLog.create({
      data: {
        employeeId: employee.id,
        downloadMethod: paymentMethod,
      },
    })

    // Generate ID card
    const imageBuffer = await generateIDCard(employee, body.photoData)

    // Return image
    return new NextResponse(imageBuffer, {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="ID-${employee.sequenceNumber}.png"`,
      },
    })
  } catch (error: any) {
    console.error('Generate ID error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate ID card' },
      { status: 500 }
    )
  }
}

async function generateIDCard(employee: any, photoData?: string): Promise<Buffer> {
  const width = 800
  const height = 480

  // Employee data for QR
  const qrData = JSON.stringify({
    sequenceNumber: employee.sequenceNumber,
    idNumber: employee.idNumber,
    name: employee.name,
    role: employee.role,
    territory: employee.territory?.name || employee.team || 'N/A',
    region: employee.region?.name || employee.region || 'N/A',
    phoneNumber: employee.phoneNumber,
    validUntil: employee.validUntil,
  })

  // Generate QR code
  const qrCodeBuffer = await QRCode.toBuffer(qrData, {
    type: 'png',
    width: 100,
    margin: 2,
    color: { dark: '#006B3F', light: '#FFFFFF' },
  })

  const qrCodeBase64 = qrCodeBuffer.toString('base64')

  // Process photo - use uploaded photoData or stored passportPhoto
  let photoBase64: string | null = null
  
  if (photoData) {
    // Use newly uploaded photo
    photoBase64 = `data:image/jpeg;base64,${photoData}`
  } else if (employee.passportPhoto) {
    // Use stored photo from database
    try {
      const fs = await import('fs')
      const path = await import('path')
      const photoPath = path.join(process.cwd(), employee.passportPhoto)
      if (fs.existsSync(photoPath)) {
        const photoBuffer = fs.readFileSync(photoPath)
        photoBase64 = `data:image/jpeg;base64,${photoBuffer.toString('base64')}`
      }
    } catch (error) {
      console.error('Error reading photo file:', error)
    }
  }

  // ID card SVG template
  const svgTemplate = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <!-- Header - Green background -->
      <rect x="0" y="0" width="${width}" height="85" fill="#006B3F" />
      
      <!-- Logo circle -->
      <circle cx="60" cy="42" r="32" fill="white" stroke="#FFD700" stroke-width="3" />
      <text x="60" y="52" text-anchor="middle" fill="#006B3F" font-size="28" font-weight="bold">S</text>
      
      <!-- Company name -->
      <text x="110" y="38" fill="white" font-size="20" font-weight="bold">MAYAASH COMMUNICATION LTD</text>
      <text x="110" y="58" fill="#90EE90" font-size="13">Subsidiary of Safaricom Kenya</text>
      
      <!-- Role badge -->
      <rect x="${width - 180}" y="25" width="170" height="45" fill="#DC2626" rx="6" />
      <text x="${width - 95}" y="53" text-anchor="middle" fill="white" font-size="15" font-weight="bold">${employee.role}</text>
      
      <!-- Main content area - light green background -->
      <rect x="20" y="100" width="760" height="355" fill="#F0FDF4" rx="8" />
      
      <!-- Left side - Photo -->
      <rect x="40" y="120" width="140" height="180" fill="white" stroke="#FFD700" stroke-width="4" rx="6" />
      ${photoBase64 
        ? `<image href="${photoBase64}" x="44" y="124" width="132" height="172" preserveAspectRatio="xMidYMid slice" />` 
        : '<rect x="44" y="124" width="132" height="172" fill="#F5F5F5" rx="4" />'
      }
      
      <!-- ID Number below photo -->
      <text x="110" y="315" text-anchor="middle" fill="#006B3F" font-size="14" font-weight="bold">ID: ${employee.sequenceNumber}</text>
      
      <!-- Right side - Details -->
      <text x="220" y="135" fill="#006B3F" font-size="11" font-weight="bold">EMPLOYEE NAME</text>
      <text x="220" y="160" fill="#000000" font-size="20" font-weight="bold">${employee.name.toUpperCase()}</text>
      
      <!-- Role banner -->
      <rect x="220" y="175" width="160" height="35" fill="#DC2626" rx="4" />
      <text x="300" y="198" text-anchor="middle" fill="white" font-size="15" font-weight="bold">${employee.role}</text>
      
      <!-- Details grid -->
      <text x="220" y="235" fill="#006B3F" font-size="10">ID NUMBER</text>
      <text x="220" y="255" fill="#000000" font-size="15" font-weight="bold">${employee.idNumber}</text>
      
      <text x="420" y="235" fill="#006B3F" font-size="10">PHONE NUMBER</text>
      <text x="420" y="255" fill="#000000" font-size="15">${employee.phoneNumber}</text>
      
      <text x="220" y="285" fill="#006B3F" font-size="10">TERRITORY</text>
      <text x="220" y="305" fill="#000000" font-size="15" font-weight="bold">${employee.territory?.name || employee.team || 'N/A'}</text>
      
      <text x="420" y="285" fill="#006B3F" font-size="10">REGION</text>
      <text x="420" y="305" fill="#000000" font-size="15" font-weight="bold">${employee.region?.name || employee.region || 'N/A'}</text>
      
      <text x="220" y="335" fill="#006B3F" font-size="10">DEPARTMENT</text>
      <text x="220" y="355" fill="#000000" font-size="15">${employee.department}</text>
      
      <text x="420" y="335" fill="#006B3F" font-size="10">VALID UNTIL</text>
      <text x="420" y="355" fill="#006B3F" font-size="15" font-weight="bold">${employee.validUntil ? new Date(employee.validUntil).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : 'N/A'}</text>
      
      <!-- QR Code - positioned to avoid overlap -->
      <rect x="600" y="135" width="110" height="110" fill="white" stroke="#006B3F" stroke-width="2" rx="6" />
      <image href="data:image/png;base64,${qrCodeBase64}" x="605" y="140" width="100" height="100" />
      
      <!-- Contact box -->
      <rect x="220" y="395" width="540" height="55" fill="#006B3F" rx="6" />
      <text x="235" y="415" fill="white" font-size="12" font-weight="bold">CONTACT:</text>
      <text x="235" y="435" fill="white" font-size="13">📞 +254747047555 | ✉️ serabsales@gmail.com</text>
      
      <!-- Footer -->
      <text x="20" y="460" fill="white" font-size="9">Generated by Mayaash Communication Ltd • A Subsidiary of Safaricom Kenya</text>
      <text x="${width - 180}" y="460" fill="white" font-size="9">MCL-KENYA | MCL-432</text>
    </svg>
  `

  const svgBuffer = Buffer.from(svgTemplate)

  // Convert SVG to PNG using sharp
  const pngBuffer = await sharp(svgBuffer)
    .png()
    .toBuffer()

  return pngBuffer
}