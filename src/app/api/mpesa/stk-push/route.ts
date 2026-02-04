import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import crypto from 'crypto'

// Generate M-Pesa access token
async function getMpesaAccessToken() {
  const config = await db.darajaConfig.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  })

  if (!config || !config.consumerKey || !config.consumerSecret) {
    throw new Error('Daraja credentials not configured')
  }

  const auth = Buffer.from(`${config.consumerKey}:${config.consumerSecret}`).toString('base64')
  
  const environment = config.environment === 'PRODUCTION'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke'

  const response = await fetch(
    `${environment}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
      },
    }
  )

  const data = await response.json()
  
  if (!response.ok) {
    throw new Error('Failed to get M-Pesa access token')
  }

  return data.access_token as string
}

// POST initiate STK push
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phoneNumber, employeeId, amount = 50 } = body

    if (!phoneNumber || !employeeId) {
      return NextResponse.json(
        { error: 'Phone number and employee ID are required' },
        { status: 400 }
      )
    }

    // Get Daraja config
    const config = await db.darajaConfig.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    })

    if (!config) {
      return NextResponse.json(
        { error: 'Payment system not configured. Please contact administrator.' },
        { status: 500 }
      )
    }

    // Validate employee
    const employee = await db.employee.findUnique({
      where: { id: employeeId },
    })

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      )
    }

    // Get access token
    const accessToken = await getMpesaAccessToken()

    // Format phone number
    const formattedPhone = phoneNumber.startsWith('0')
      ? `254${phoneNumber.slice(1)}`
      : phoneNumber.startsWith('254')
      ? phoneNumber
      : `254${phoneNumber}`

    // Generate timestamps
    const timestamp = new Date()
    const dateStr = timestamp.toISOString().replace(/[-:.]/g, '').slice(0, -5)
    const password = Buffer.from(
      `${config.shortcode}${config.passkey}${dateStr}`
    ).toString('base64')

    // Prepare STK push payload
    const environment = config.environment === 'PRODUCTION'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke'

    const payload = {
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: dateStr,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: formattedPhone,
      PartyB: config.shortcode,
      PhoneNumber: formattedPhone,
      CallBackURL: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/mpesa/callback`,
      AccountReference: employee.sequenceNumber,
      TransactionDesc: 'Work ID Card Generation',
    }

    const response = await fetch(
      `${environment}/mpesa/stkpush/v1/processrequest`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      console.error('M-Pesa STK Push error:', data)
      return NextResponse.json(
        { error: data.errorMessage || 'Failed to initiate payment' },
        { status: 400 }
      )
    }

    // Create payment record
    const payment = await db.payment.create({
      data: {
        employeeId: employee.id,
        transactionId: data.MerchantRequestID,
        phoneNumber: formattedPhone,
        amount: amount,
        currency: 'KES',
        status: 'PENDING',
        merchantRequest: data.MerchantRequestID,
        checkoutRequest: data.CheckoutRequestID,
        paymentMethod: 'MPESA',
      },
    })

    return NextResponse.json({
      success: true,
      merchantRequestID: data.MerchantRequestID,
      checkoutRequestID: data.CheckoutRequestID,
      customerMessage: data.CustomerMessage,
      paymentId: payment.id,
    })
  } catch (error: any) {
    console.error('STK Push error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to initiate payment' },
      { status: 500 }
    )
  }
}
