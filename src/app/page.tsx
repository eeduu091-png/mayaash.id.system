'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Shield, UserPlus, QrCode, CheckCircle, XCircle, Loader2, Building2, ArrowLeft, Users } from 'lucide-react'

type Tab = 'verify' | 'generate' | 'register' | 'admin'

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('verify')
  const [loading, setLoading] = useState(false)

  // Verify state
  const [verifyInput, setVerifyInput] = useState('')
  const [verifyResult, setVerifyResult] = useState<any>(null)
  const [verifyError, setVerifyError] = useState('')

  // Generate state
  const [generateInput, setGenerateInput] = useState('')
  const [employeeData, setEmployeeData] = useState<any>(null)
  const [generateError, setGenerateError] = useState('')

  // Admin state
  const [adminEmail, setAdminEmail] = useState('greencorairtime@gmail.com')
  const [adminPassword, setAdminPassword] = useState('Mayaash@@123')
  const [loginError, setLoginError] = useState('')

  // Registration state
  const [regIdNumber, setRegIdNumber] = useState('')
  const [regPhoneNumber, setRegPhoneNumber] = useState('')
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regTerritory, setRegTerritory] = useState('')
  const [regRegion, setRegRegion] = useState('')
  const [regTeam, setRegTeam] = useState('')
  const [regError, setRegError] = useState('')
  const [regSuccess, setRegSuccess] = useState('')
  const [regLoading, setRegLoading] = useState(false)
  
  // Registration dropdowns state
  const [availableRegions, setAvailableRegions] = useState<any[]>([])
  const [availableTerritories, setAvailableTerritories] = useState<any[]>([])

  // Verify employee
  const handleVerify = async () => {
    if (!verifyInput.trim()) {
      setVerifyError('Please enter an ID number or sequence number')
      return
    }

    setLoading(true)
    setVerifyError('')
    setVerifyResult(null)

    try {
      const response = await fetch('/api/public/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idNumber: isNaN(Number(verifyInput)) ? undefined : verifyInput,
          sequenceNumber: isNaN(Number(verifyInput)) ? verifyInput : undefined,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setVerifyResult(data)
      } else {
        setVerifyError(data.error || 'Verification failed')
      }
    } catch (error) {
      setVerifyError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Search employee for ID generation
  const handleSearch = async () => {
    if (!generateInput.trim()) {
      setGenerateError('Please enter your ID number')
      return
    }

    setLoading(true)
    setGenerateError('')
    setEmployeeData(null)

    try {
      const response = await fetch('/api/public/search-employee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idNumber: generateInput }),
      })

      const data = await response.json()

      if (response.ok) {
        setEmployeeData(data.employee)
      } else {
        setGenerateError(data.error || 'Employee not found')
      }
    } catch (error) {
      setGenerateError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Admin login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')

    if (!adminEmail || !adminPassword) {
      setLoginError('Please enter email and password')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      })

      const data = await response.json()

      if (response.ok) {
        window.location.href = '/admin/dashboard'
      } else {
        setLoginError(data.error || 'Login failed')
      }
    } catch (error) {
      setLoginError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Load regions and territories for registration
  useEffect(() => {
    loadRegionsForRegistration()
  }, [])

  useEffect(() => {
    if (regRegion) {
      loadTerritoriesForRegistration(regRegion)
    } else {
      setAvailableTerritories([])
    }
  }, [regRegion])

  const loadRegionsForRegistration = async () => {
    try {
      const response = await fetch('/api/public/regions')
      const data = await response.json()
      if (response.ok) {
        setAvailableRegions(data.regions || [])
      }
    } catch (error) {
      console.error('Failed to load regions:', error)
    }
  }

  const loadTerritoriesForRegistration = async (regionId: string) => {
    try {
      const response = await fetch(`/api/public/territories?regionId=${regionId}`)
      const data = await response.json()
      if (response.ok) {
        setAvailableTerritories(data.territories || [])
      }
    } catch (error) {
      console.error('Failed to load territories:', error)
    }
  }

  // Handle user registration
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setRegError('')
    setRegSuccess('')

    if (!regIdNumber || !regPhoneNumber || !regName) {
      setRegError('ID Number, Phone Number, and Name are required')
      return
    }

    setRegLoading(true)

    try {
      const response = await fetch('/api/public/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idNumber: regIdNumber,
          phoneNumber: regPhoneNumber,
          name: regName,
          email: regEmail || undefined,
          regionId: regRegion || undefined,
          territoryId: regTerritory || undefined,
          team: regTeam || undefined,
          role: 'BRAND AMBASSADOR',
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setRegSuccess(data.message || 'Registration submitted successfully!')
        setRegIdNumber('')
        setRegPhoneNumber('')
        setRegName('')
        setRegEmail('')
        setRegTerritory('')
        setRegRegion('')
        setRegTeam('')
      } else {
        setRegError(data.error || 'Registration failed')
      }
    } catch (error) {
      setRegError('Network error. Please try again.')
    } finally {
      setRegLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex flex-col">
      <header className="bg-green-700 text-white shadow-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                <span className="text-green-700 font-bold text-xl">S</span>
              </div>
              <div>
                <h1 className="text-xl font-bold">MAYAASH COMMUNICATION LTD</h1>
                <p className="text-sm text-green-200">Subsidiary of Safaricom Kenya</p>
              </div>
            </div>
            <div>
              <Button
                variant="ghost"
                className="text-white hover:bg-green-600"
                onClick={() => setActiveTab('admin')}
              >
                <Shield className="w-4 h-4 mr-2" />
                Admin
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as Tab)}>
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="verify" className="data-[state=active]:bg-green-700">
              <CheckCircle className="w-4 h-4 mr-2" />
              Verify ID
            </TabsTrigger>
            <TabsTrigger value="generate" className="data-[state=active]:bg-green-700">
              <QrCode className="w-4 h-4 mr-2" />
              Generate ID
            </TabsTrigger>
            <TabsTrigger value="register" className="data-[state=active]:bg-green-700">
              <UserPlus className="w-4 h-4 mr-2" />
              Register
            </TabsTrigger>
            <TabsTrigger value="admin" className="data-[state=active]:bg-green-700">
              <Shield className="w-4 h-4 mr-2" />
              Admin
            </TabsTrigger>
          </TabsList>

          {/* Verify ID Tab */}
          <TabsContent value="verify">
            <Card>
              <CardHeader>
                <CardTitle>Verify Employee ID</CardTitle>
                <CardDescription>
                  Enter ID number or sequence number to verify employee details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="verify-input">ID Number / Sequence Number</Label>
                  <Input
                    id="verify-input"
                    placeholder="Enter ID number or sequence number"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                  />
                </div>

                {verifyError && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{verifyError}</AlertDescription>
                  </Alert>
                )}

                {verifyResult && (
                  <div className="space-y-4">
                    <Alert className="bg-green-50 border-green-200">
                      <CheckCircle className="h-4 w-4 text-green-700" />
                      <AlertDescription className="text-green-900">
                        Employee Verified Successfully
                      </AlertDescription>
                    </Alert>

                    <div className="border rounded-lg p-6 bg-green-50 space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Sequence Number</p>
                          <p className="font-semibold text-lg">{verifyResult.employee.sequenceNumber}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">ID Number</p>
                          <p className="font-semibold text-lg">{verifyResult.employee.idNumber}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-sm text-gray-600">Name</p>
                          <p className="font-semibold text-xl">{verifyResult.employee.name.toUpperCase()}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Role</p>
                          <p className="font-semibold">{verifyResult.employee.role}</p>
                        </div>
                        <div>
                          <Badge variant={verifyResult.employee.isActive ? 'default' : 'secondary'}>
                            {verifyResult.employee.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Territory</p>
                          <p className="font-semibold">{verifyResult.employee.territory}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Region</p>
                          <p className="font-semibold">{verifyResult.employee.region}</p>
                        </div>
                        {verifyResult.employee.validUntil && (
                          <div className="col-span-2">
                            <p className="text-sm text-gray-600">Valid Until</p>
                            <p className="font-semibold">{new Date(verifyResult.employee.validUntil).toLocaleDateString('en-GB')}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleVerify}
                  disabled={loading}
                  className="w-full bg-green-700 hover:bg-green-800"
                  size="lg"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Verify ID
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Generate ID Tab */}
          <TabsContent value="generate">
            <Card>
              <CardHeader>
                <CardTitle>Generate Work ID Card</CardTitle>
                <CardDescription>
                  Enter your ID number to search and generate your work ID card
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="generate-input">Your ID Number</Label>
                  <Input
                    id="generate-input"
                    placeholder="Enter your ID number"
                    value={generateInput}
                    onChange={(e) => setGenerateInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>

                {generateError && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{generateError}</AlertDescription>
                  </Alert>
                )}

                {employeeData && (
                  <div className="space-y-4">
                    <Alert className="bg-blue-50 border-blue-200">
                      <Building2 className="h-4 w-4 text-blue-700" />
                      <AlertDescription className="text-blue-900">
                        Employee Found! Click below to generate ID card.
                      </AlertDescription>
                    </Alert>

                    <div className="border rounded-lg p-6 bg-green-50 space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-600">Sequence Number</p>
                          <p className="font-semibold">{employeeData.sequenceNumber}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">ID Number</p>
                          <p className="font-semibold">{employeeData.idNumber}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-sm text-gray-600">Name</p>
                          <p className="font-semibold text-xl">{employeeData.name.toUpperCase()}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Role</p>
                          <Badge className="bg-red-600">{employeeData.role}</Badge>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Status</p>
                          <Badge variant={employeeData.isActive ? 'default' : 'secondary'}>
                            {employeeData.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Territory</p>
                          <p className="font-semibold">{employeeData.territory || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Region</p>
                          <p className="font-semibold">{employeeData.region || 'N/A'}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-sm text-gray-600">Phone Number</p>
                          <p className="font-semibold">{employeeData.phoneNumber}</p>
                        </div>
                      </div>
                    </div>

                    {!employeeData.isActive && (
                      <Alert variant="destructive">
                        <XCircle className="h-4 w-4" />
                        <AlertDescription>
                          Your account is not active. Please contact your administrator.
                        </AlertDescription>
                      </Alert>
                    )}

                    {employeeData.isActive && (
                      <Button
                        onClick={() => window.location.href = `/generate/${employeeData.sequenceNumber}`}
                        className="w-full bg-green-700 hover:bg-green-800"
                        size="lg"
                      >
                        <QrCode className="mr-2 h-5 w-5" />
                        Generate ID Card
                      </Button>
                    )}
                  </div>
                )}

                <Button
                  onClick={handleSearch}
                  disabled={loading}
                  className="w-full bg-green-700 hover:bg-green-800"
                  size="lg"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Search
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Register Tab */}
          <TabsContent value="register">
            <Card>
              <CardHeader>
                <CardTitle>User Registration</CardTitle>
                <CardDescription>
                  Register to get your work ID. Your account will be activated by an admin.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {regError && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{regError}</AlertDescription>
                  </Alert>
                )}

                {regSuccess && (
                  <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="h-4 w-4 text-green-700" />
                    <AlertDescription className="text-green-900">
                      {regSuccess}
                    </AlertDescription>
                  </Alert>
                )}

                <Alert className="bg-blue-50 border-blue-200">
                  <AlertDescription className="text-blue-900">
                    Users can register themselves! Your registration will be reviewed by an administrator.
                    Once approved, you will receive a sequence number and can generate your ID card.
                  </AlertDescription>
                </Alert>

                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-id">ID Number *</Label>
                      <Input
                        id="reg-id"
                        type="text"
                        placeholder="Enter your ID number"
                        value={regIdNumber}
                        onChange={(e) => setRegIdNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-phone">Phone Number *</Label>
                      <Input
                        id="reg-phone"
                        type="tel"
                        placeholder="Enter your phone number"
                        value={regPhoneNumber}
                        onChange={(e) => setRegPhoneNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-name">Full Name *</Label>
                      <Input
                        id="reg-name"
                        placeholder="Enter your full name"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email (Optional)</Label>
                      <Input
                      id="reg-email"
                      type="email"
                      placeholder="Enter your email address"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-region">Region</Label>
                      <Select value={regRegion} onValueChange={(v) => setRegRegion(v)}>
                        <SelectTrigger id="reg-region">
                          <SelectValue placeholder="Select region" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableRegions.map((r) => (
                            <SelectItem key={r.id} value={r.id}>
                              {r.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-territory">Territory</Label>
                      <Select value={regTerritory} onValueChange={(v) => setRegTerritory(v)} disabled={!regRegion}>
                        <SelectTrigger id="reg-territory">
                          <SelectValue placeholder="Select territory" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableTerritories.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-team">Team (Optional)</Label>
                      <Input
                        id="reg-team"
                        placeholder="Enter your team name"
                        value={regTeam}
                        onChange={(e) => setRegTeam(e.target.value)}
                      />
                  </div>

                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertDescription className="text-blue-900">
                      Anyone can register themselves! Your registration will be reviewed by an administrator.
                      Once approved, you will receive a sequence number and can generate your ID card.
                    </AlertDescription>
                  </Alert>

                  <Button
                    type="submit"
                    disabled={regLoading}
                    className="w-full bg-green-700 hover:bg-green-800"
                    size="lg"
                  >
                    {regLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <UserPlus className="mr-2 h-5 w-5" />
                    Submit Registration
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Admin Tab */}
          <TabsContent value="admin">
            <Card className="max-w-md mx-auto">
              <CardHeader>
                <CardTitle>Admin Login</CardTitle>
                <CardDescription>
                  Sign in to access admin dashboard
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="admin@example.com"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="•••••••••••"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
                    />
                  </div>

                  {loginError && (
                    <Alert variant="destructive">
                      <XCircle className="h-4 w-4" />
                      <AlertDescription>{loginError}</AlertDescription>
                    </Alert>
                  )}

                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertDescription className="text-blue-900">
                      Anyone can register themselves! Your registration will be reviewed by an administrator.
                      Once approved, you will receive a sequence number and can generate your ID card.
                    </AlertDescription>
                  </Alert>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-green-700 hover:bg-green-800"
                    size="lg"
                  >
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Shield className="mr-2 h-5 w-5" />
                    Sign In
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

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
