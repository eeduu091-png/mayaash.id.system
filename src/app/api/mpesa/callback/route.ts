import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST handle M-Pesa callback
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Log callback for debugging
    console.log('M-Pesa Callback received:', JSON.stringify(body, null, 2))

    const { Body } = body

    if (!Body || !Body.stkCallback) {
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Success' })
    }

    const { stkCallback } = Body
    const { CallbackMetadata, ResultCode, ResultDesc, MerchantRequestID, CheckoutRequestID } = stkCallback

    // Find payment record
    const payment = await db.payment.findFirst({
      where: {
        OR: [
          { merchantRequest: MerchantRequestID },
          { checkoutRequest: CheckoutRequestID },
        ],
      },
    })

    if (!payment) {
      console.error('Payment not found for request:', MerchantRequestID)
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Success' })
    }

    // Update payment record with callback data
    await db.payment.update({
      where: { id: payment.id },
      data: {
        callbackData: JSON.stringify(body),
        status: ResultCode === '0' ? 'COMPLETED' : 'FAILED',
        mpesaReceipt: CallbackMetadata?.Item?.find((i: any) => i.Key === 'MpesaReceiptNumber')?.Value,
        paidAt: ResultCode === '0' ? new Date() : null,
      },
    })

    // Update download code usage if applicable
    if (ResultCode === '0' && payment.downloadCodeId) {
      await db.downloadCode.update({
        where: { id: payment.downloadCodeId },
        data: {
          usageCount: { increment: 1 },
        },
      })
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Success' })
  } catch (error) {
    console.error('M-Pesa Callback error:', error)
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Success' })
  }
}
