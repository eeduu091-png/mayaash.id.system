'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Settings, LogOut, ArrowLeft, Loader2, Key, Shield } from 'lucide-react'

export default function AdminSettings() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('daraja')

  // Daraja config state
  const [darajaConfig, setDarajaConfig] = useState({
    consumerKey: '',
    consumerSecret: '',
    passkey: '',
    shortcode: '',
    environment: 'SANDBOX',
  })
  const [saveLoading, setSaveLoading] = useState(false)
  const [message, setMessage] = useState('')

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [securityCode, setSecurityCode] = useState('')
  const [showSecurityCode, setShowSecurityCode] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/settings')
      const data = await response.json()

      if (response.ok && data.config) {
        setDarajaConfig(data.config)
      }
    } catch (error) {
      console.error('Load settings error:', error)
    } finally {
      setLoading(false)
    }
  }

  const saveDarajaConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')

    if (!darajaConfig.consumerKey || !darajaConfig.consumerSecret || !darajaConfig.passkey) {
      setMessage('All Daraja credentials are required')
      return
    }

    setSaveLoading(true)

    try {
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save-daraja',
          config: darajaConfig,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setMessage('Daraja credentials saved successfully!')
        setTimeout(() => setMessage(''), 3000)
      } else {
        setMessage(data.error || 'Failed to save credentials')
      }
    } catch (error) {
      setMessage('Network error. Please try again.')
    } finally {
      setSaveLoading(false)
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMessage('')

    if (!currentPassword || !newPassword || (showSecurityCode && !securityCode)) {
      setPasswordMessage('All required fields must be filled')
      return
    }

    setPasswordLoading(true)

    try {
      const response = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          securityCode: showSecurityCode ? securityCode : undefined,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setPasswordMessage('Password changed successfully!')
        setCurrentPassword('')
        setNewPassword('')
        setSecurityCode('')
        setShowSecurityCode(false)
        setTimeout(() => setPasswordMessage(''), 3000)
      } else {
        setPasswordMessage(data.error || 'Failed to change password')
      }
    } catch (error) {
      setPasswordMessage('Network error. Please try again.')
    } finally {
      setPasswordLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-green-700" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-white">
      {/* Header */}
      <header className="bg-green-700 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" className="text-white hover:bg-green-600" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <span className="text-green-700 font-bold">S</span>
              </div>
              <div>
                <h1 className="text-lg font-bold">Admin Settings</h1>
                <p className="text-sm text-green-200">Mayaash Communication Ltd</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="daraja">
              <Key className="w-4 h-4 mr-2" />
              Daraja Credentials
            </TabsTrigger>
            <TabsTrigger value="password">
              <Shield className="w-4 h-4 mr-2" />
              Change Password
            </TabsTrigger>
          </TabsList>

          {/* Daraja Credentials Tab */}
          <TabsContent value="daraja">
            <Card>
              <CardHeader>
                <CardTitle>M-Pesa Daraja API Credentials</CardTitle>
                <CardDescription>
                  Configure M-Pesa API credentials for STK push payments
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={saveDarajaConfig} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="consumerKey">Consumer Key *</Label>
                      <Input
                        id="consumerKey"
                        value={darajaConfig.consumerKey}
                        onChange={(e) => setDarajaConfig({ ...darajaConfig, consumerKey: e.target.value })}
                        placeholder="Enter Consumer Key"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="consumerSecret">Consumer Secret *</Label>
                      <Input
                        id="consumerSecret"
                        type="password"
                        value={darajaConfig.consumerSecret}
                        onChange={(e) => setDarajaConfig({ ...darajaConfig, consumerSecret: e.target.value })}
                        placeholder="Enter Consumer Secret"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="passkey">Pass Key *</Label>
                      <Input
                        id="passkey"
                        type="password"
                        value={darajaConfig.passkey}
                        onChange={(e) => setDarajaConfig({ ...darajaConfig, passkey: e.target.value })}
                        placeholder="Enter Pass Key"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="shortcode">Shortcode *</Label>
                      <Input
                        id="shortcode"
                        value={darajaConfig.shortcode}
                        onChange={(e) => setDarajaConfig({ ...darajaConfig, shortcode: e.target.value })}
                        placeholder="e.g., 174379"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="environment">Environment *</Label>
                    <select
                      id="environment"
                      value={darajaConfig.environment}
                      onChange={(e) => setDarajaConfig({ ...darajaConfig, environment: e.target.value })}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="SANDBOX">Sandbox (Testing)</option>
                      <option value="PRODUCTION">Production (Live)</option>
                    </select>
                  </div>

                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertDescription className="text-blue-900">
                      <strong>Important:</strong> Your Till Number is 6604923 (BUY GOODS GREEN COLOR NETWORKS).
                      Make sure the shortcode matches your Daraja account settings.
                    </AlertDescription>
                  </Alert>

                  {message && (
                    <Alert className={message.includes('success') ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                      <AlertDescription>{message}</AlertDescription>
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    disabled={saveLoading}
                    className="w-full bg-green-700 hover:bg-green-800"
                    size="lg"
                  >
                    {saveLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Daraja Credentials
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Change Password Tab */}
          <TabsContent value="password">
            <Card>
              <CardHeader>
                <CardTitle>Change Admin Password</CardTitle>
                <CardDescription>
                  Change your password using the security code
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={changePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password *</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password *</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-2">
                      <Label htmlFor="securityCode">Security Code *</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowSecurityCode(!showSecurityCode)}
                      >
                        {showSecurityCode ? 'Hide' : 'Show'} Code
                      </Button>
                    </div>
                    {showSecurityCode && (
                      <Input
                        id="securityCode"
                        value={securityCode}
                        onChange={(e) => setSecurityCode(e.target.value)}
                        placeholder="Enter security code"
                        required
                      />
                    )}
                    <p className="text-xs text-gray-600 mt-1">
                      Default security code is: 123
                    </p>
                  </div>

                  {passwordMessage && (
                    <Alert className={passwordMessage.includes('success') ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                      <AlertDescription>{passwordMessage}</AlertDescription>
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    disabled={passwordLoading}
                    className="w-full bg-green-700 hover:bg-green-800"
                    size="lg"
                  >
                    {passwordLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Change Password
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="bg-green-800 text-white mt-12 py-6">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-green-200">
            © {new Date().getFullYear()} Mayaash Communication Ltd - A Subsidiary of Safaricom Kenya
          </p>
        </div>
      </footer>
    </div>
  )
}
