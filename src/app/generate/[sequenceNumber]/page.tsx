'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Upload, CheckCircle, XCircle, Loader2, QrCode, CreditCard, Download, Camera } from 'lucide-react'

type PaymentMethod = 'mpesa' | 'download-code'

export default function GenerateIDPage() {
  const params = useParams()
  const router = useRouter()
  const sequenceNumber = params.sequenceNumber

  const [loading, setLoading] = useState(false)
  const [employeeData, setEmployeeData] = useState<any>(null)
  const [error, setError] = useState('')

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mpesa')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [downloadCode, setDownloadCode] = useState('')
  const [codeValid, setCodeValid] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(false)

  // Photo upload state
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  // Load employee data
  useEffect(() => {
    loadEmployeeData()
  }, [sequenceNumber])

  const loadEmployeeData = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`/api/public/search-employee`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sequenceNumber: sequenceNumber }),
      })

      const data = await response.json()

      if (response.ok) {
        setEmployeeData(data.employee)
      } else {
        setError(data.error || 'Employee not found')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Handle photo upload
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setUploadError('Please upload a JPEG or PNG image')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Photo must be less than 5MB')
      return
    }

    setPhotoFile(file)
    setUploadError('')

    // Read file and create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result as string
      setPhotoPreview(result)
    }
    reader.readAsDataURL(file)
  }

  const removePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview('')
    setUploadError('')
  }

  // Validate download code
  const validateDownloadCode = async () => {
    if (!downloadCode.trim()) {
      setPaymentError('Please enter a download code')
      return
    }

    setPaymentLoading(true)
    setPaymentError('')

    try {
      const response = await fetch('/api/public/validate-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: downloadCode }),
      })

      const data = await response.json()

      if (response.ok && data.valid) {
        setCodeValid(true)
        setPaymentError('')
      } else {
        setCodeValid(false)
        setPaymentError(data.error || 'Invalid download code')
      }
    } catch (error) {
      setPaymentError('Failed to validate code')
    } finally {
      setPaymentLoading(false)
    }
  }

  // Initiate M-Pesa payment
  const initiateMpesaPayment = async () => {
    if (!phoneNumber.trim()) {
      setPaymentError('Please enter phone number')
      return
    }

    setPaymentLoading(true)
    setPaymentError('')

    try {
      const response = await fetch('/api/mpesa/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phoneNumber,
          employeeId: sequenceNumber,
          amount: 50,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setPaymentSuccess(true)
        setPaymentError('')
      } else {
        setPaymentError(data.error || 'Payment initiation failed')
      }
    } catch (error) {
      setPaymentError('Network error. Please try again.')
    } finally {
      setPaymentLoading(false)
    }
  }

  // Generate and download ID card
  const generateIDCard = async () => {
    if (!employeeData) {
      setError('Employee data not loaded')
      return
    }

    if (paymentMethod === 'mpesa' && !paymentSuccess) {
      setPaymentError('Please complete payment first')
      return
    }

    if (paymentMethod === 'download-code' && !codeValid) {
      setPaymentError('Please validate download code first')
      return
    }

    setPaymentLoading(true)
    setError('')

    try {
      const payload = {
        sequenceNumber,
        paymentMethod: paymentMethod === 'mpesa' ? 'MPESA' : 'DOWNLOAD_CODE',
        downloadCode: paymentMethod === 'download-code' ? downloadCode : undefined,
      }

      // Add photo data if uploaded
      if (photoPreview && photoFile) {
        payload.photoData = photoPreview.split(',')[1] // Get base64 data
      }

      const response = await fetch('/api/public/generate-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = await response.json()
        setPaymentError(data.error || 'Failed to generate ID')
        setPaymentLoading(false)
        return
      }

      // Download the image
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ID-${employeeData.sequenceNumber}.png`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setPaymentLoading(false)
      setError('')
    } catch (error) {
      console.error('Download error:', error)
      setPaymentError('Failed to download ID card')
      setPaymentLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-green-700" />
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-white">
      {/* Header */}
      <header className="bg-green-700 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <span className="text-green-700 font-bold">S</span>
              </div>
              <div>
                <h1 className="text-lg font-bold">Generate Work ID Card</h1>
                <p className="text-sm text-green-200">Mayaash Communication Ltd</p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="text-white hover:bg-green-600"
              onClick={() => router.push('/')}
            >
              Back
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {error && (
          <Alert variant="destructive" className="mb-6">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!loading && employeeData && (
          <>
            {/* Employee Info Card */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Employee Information</CardTitle>
                <CardDescription>
                  Review your details before generating ID card
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3 border rounded-lg p-4 bg-green-50">
                    <p className="text-sm text-gray-600">Sequence Number</p>
                    <p className="font-semibold text-lg">{employeeData.sequenceNumber}</p>
                  </div>
                  <div className="space-y-3 border rounded-lg p-4 bg-green-50">
                    <p className="text-sm text-gray-600">ID Number</p>
                    <p className="font-semibold text-lg">{employeeData.idNumber}</p>
                  </div>
                  <div className="col-span-1 md:col-span-2 space-y-3 border rounded-lg p-4 bg-green-50">
                    <p className="text-sm text-gray-600">Full Name</p>
                    <p className="font-semibold text-xl">{employeeData.name.toUpperCase()}</p>
                  </div>
                  <div className="space-y-3 border rounded-lg p-4 bg-green-50">
                    <p className="text-sm text-gray-600">Role</p>
                    <div className="inline-block bg-red-600 text-white px-3 py-1 rounded">
                      <span className="font-semibold">{employeeData.role}</span>
                    </div>
                  </div>
                  <div className="space-y-3 border rounded-lg p-4 bg-green-50">
                    <p className="text-sm text-gray-600">Status</p>
                    <span className={`px-3 py-1 rounded text-white font-semibold ${
                      employeeData.isActive ? 'bg-green-700' : 'bg-red-600'
                    }`}>
                      {employeeData.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="space-y-3 border rounded-lg p-4 bg-green-50">
                    <p className="text-sm text-gray-600">Territory</p>
                    <p className="font-semibold">{employeeData.territory || 'N/A'}</p>
                  </div>
                  <div className="space-y-3 border rounded-lg p-4 bg-green-50">
                    <p className="text-sm text-gray-600">Region</p>
                    <p className="font-semibold">{employeeData.region || 'N/A'}</p>
                  </div>
                </div>

                {!employeeData.isActive && (
                  <Alert variant="destructive" className="mt-4">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>
                      Your account is not active. Please contact your administrator.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Photo Upload Card */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Upload Passport Photo</CardTitle>
                <CardDescription>
                  Add your photo to appear on the ID card (optional)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {photoPreview ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 border rounded-lg p-4 bg-gray-50">
                      <div className="w-32 h-40 bg-white rounded-lg flex items-center justify-center overflow-hidden">
                        <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold">{photoFile?.name}</p>
                        <p className="text-sm text-gray-600">
                          {((photoFile?.size || 0) / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={removePhoto}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed rounded-lg p-12 text-center">
                    <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                    <p className="text-lg font-semibold mb-2">Upload Passport Photo</p>
                    <p className="text-gray-600 mb-4">Accepted formats: JPEG, PNG (max 5MB)</p>
                    <Label htmlFor="photo-upload" className="cursor-pointer">
                      <Input
                        id="photo-upload"
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={handlePhotoChange}
                        disabled={uploading}
                        className="hidden"
                      />
                    </Label>
                    <Button
                      onClick={() => document.getElementById('photo-upload')?.click()}
                      disabled={uploading}
                      className="bg-green-700 hover:bg-green-800"
                    >
                      {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      <Camera className="mr-2 h-5 w-5" />
                      Choose Photo
                    </Button>
                  </div>
                )}

                {uploadError && (
                  <Alert variant="destructive">
                    <AlertDescription>{uploadError}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Payment Section */}
            <Card>
              <CardHeader>
                <CardTitle>Payment</CardTitle>
                <CardDescription>
                  Complete payment to download your ID card
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="mpesa" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
                      <CreditCard className="w-4 h-4 mr-2" />
                      M-Pesa (KES 50)
                    </TabsTrigger>
                    <TabsTrigger value="download-code" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
                      <QrCode className="w-4 h-4 mr-2" />
                      Download Code
                    </TabsTrigger>
                  </TabsList>

                  {/* M-Pesa Tab */}
                  <TabsContent value="mpesa">
                    <div className="space-y-4">
                      <Alert className="bg-blue-50 border-blue-200">
                        <AlertDescription className="text-blue-900">
                          Pay <strong>KES 50</strong> via M-Pesa STK Push to download your ID card.
                          Your payment will be processed securely through Safaricom M-Pesa.
                        </AlertDescription>
                      </Alert>

                      <div className="space-y-2">
                        <Label htmlFor="mpesa-phone">M-Pesa Phone Number</Label>
                        <Input
                          id="mpesa-phone"
                          placeholder="254XXXXXXXXX"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          disabled={paymentSuccess}
                        />
                        <p className="text-xs text-gray-600">
                          Enter the phone number to receive the STK push
                        </p>
                      </div>

                      {paymentError && (
                        <Alert variant="destructive">
                          <AlertDescription>{paymentError}</AlertDescription>
                        </Alert>
                      )}

                      {paymentSuccess && (
                        <Alert className="bg-green-50 border-green-200">
                          <CheckCircle className="h-4 w-4 text-green-700" />
                          <AlertDescription className="text-green-900">
                            <strong>Payment Initiated!</strong> Check your phone and enter your M-Pesa PIN.
                            Your ID card will be ready once payment is confirmed.
                          </AlertDescription>
                        </Alert>
                      )}

                      {paymentSuccess && (
                        <Button
                          onClick={generateIDCard}
                          disabled={paymentLoading}
                          className="w-full bg-green-700 hover:bg-green-800"
                          size="lg"
                        >
                          {paymentLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          <Download className="mr-2 h-5 w-5" />
                          Download ID Card
                        </Button>
                      )}
                    </div>
                  </TabsContent>

                  {/* Download Code Tab */}
                  <TabsContent value="download-code">
                    <div className="space-y-4">
                      <Alert className="bg-blue-50 border-blue-200">
                        <AlertDescription className="text-blue-900">
                          Enter a download code provided by your administrator to download your ID card without payment.
                        </AlertDescription>
                      </Alert>

                      <div className="space-y-2">
                        <Label htmlFor="download-code">Download Code</Label>
                        <Input
                          id="download-code"
                          placeholder="XXXX-XXXX-XXXX-XXXX"
                          value={downloadCode.toUpperCase()}
                          onChange={(e) => setDownloadCode(e.target.value)}
                          maxLength={19}
                        />
                      </div>

                      <Button
                        onClick={validateDownloadCode}
                        disabled={paymentLoading || !downloadCode}
                        className="w-full bg-green-700 hover:bg-green-800"
                        size="lg"
                      >
                        {paymentLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Validate Code
                      </Button>

                      {paymentError && (
                        <Alert variant="destructive">
                          <AlertDescription>{paymentError}</AlertDescription>
                        </Alert>
                      )}

                      {codeValid && (
                        <Alert className="bg-green-50 border-green-200">
                          <CheckCircle className="h-4 w-4 text-green-700" />
                          <AlertDescription className="text-green-900">
                            <strong>Code is valid!</strong> You can now download your ID card.
                            <p className="mt-2 text-sm">
                              Remaining uses: <strong>Unlimited</strong> (no limit found)
                            </p>
                          </AlertDescription>
                        </Alert>
                      )}

                      {codeValid && (
                        <Button
                          onClick={generateIDCard}
                          disabled={paymentLoading}
                          className="w-full bg-green-700 hover:bg-green-800"
                          size="lg"
                        >
                          {paymentLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          <Download className="mr-2 h-5 w-5" />
                          Download ID Card
                        </Button>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-green-800 text-white mt-auto py-6">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-green-200">
            © {new Date().getFullYear()} Mayaash Communication Ltd - A Subsidiary of Safaricom Kenya
          </p>
        </div>
      </footer>
    </div>
  )
}
