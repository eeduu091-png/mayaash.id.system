'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { QrCode, Plus, RefreshCw, ArrowLeft, Loader2, Download } from 'lucide-react'
import { DownloadCode } from '@/types'

export default function DownloadCodeManagement() {
  const router = useRouter()
  const [codes, setCodes] = useState<DownloadCode[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  // Create code form state
  const [maxUses, setMaxUses] = useState(1)
  const [expiryHours, setExpiryHours] = useState(24)
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadCodes()
  }, [page])

  const loadCodes = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/download-codes?page=${page}&limit=50`)
      const data = await response.json()

      if (response.ok) {
        setCodes(data.codes || [])
      }
    } catch (error) {
      console.error('Load codes error:', error)
    } finally {
      setLoading(false)
    }
  }

  const createCode = async () => {
    if (maxUses < 1) {
      setMessage('Maximum uses must be at least 1')
      return
    }

    setCreating(true)
    setMessage('')

    try {
      const response = await fetch('/api/admin/download-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxUses,
          expiryHours: expiryHours > 0 ? expiryHours : null,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setMessage('Download code created successfully!')
        setMaxUses(1)
        setExpiryHours(24)
        loadCodes()
        setTimeout(() => setMessage(''), 3000)
      } else {
        setMessage(data.error || 'Failed to create code')
      }
    } catch (error) {
      setMessage('Network error. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  const toggleCode = async (id: string, isActive: boolean) => {
    try {
      const response = await fetch(`/api/admin/download-codes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      })

      if (response.ok) {
        loadCodes()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to update code')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    }
  }

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    alert('Code copied to clipboard!')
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
                <h1 className="text-lg font-bold">Download Code Management</h1>
                <p className="text-sm text-green-200">Mayaash Communication Ltd</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 space-y-6">
        {/* Create Code Card */}
        <Card>
          <CardHeader>
            <CardTitle>Generate New Download Code</CardTitle>
            <CardDescription>
              Create codes that employees can use to download their ID cards
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="maxUses">Maximum Uses</Label>
                <Input
                  id="maxUses"
                  type="number"
                  min={1}
                  value={maxUses}
                  onChange={(e) => setMaxUses(parseInt(e.target.value) || 1)}
                  placeholder="1"
                />
                <p className="text-xs text-gray-600 mt-1">
                  How many times this code can be used
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="expiryHours">Expiry (Hours)</Label>
                <Input
                  id="expiryHours"
                  type="number"
                  min={0}
                  value={expiryHours}
                  onChange={(e) => setExpiryHours(parseInt(e.target.value) || 0)}
                  placeholder="24"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Leave empty for no expiry
                </p>
              </div>

              <div className="flex items-end">
                <Button
                  onClick={createCode}
                  disabled={creating}
                  className="w-full bg-green-700 hover:bg-green-800"
                  size="lg"
                >
                  {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <QrCode className="w-4 h-4 mr-2" />
                  Generate Code
                </Button>
              </div>
            </div>

            {message && (
              <Alert className={message.includes('success') ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Codes List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>All Download Codes</CardTitle>
                <CardDescription>
                  Manage and track download codes
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadCodes()}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-green-700" />
              </div>
            ) : codes.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No download codes found. Generate your first code above.
              </div>
            ) : (
              <div className="space-y-3">
                {codes.map((code) => (
                  <div key={code.id} className="border rounded-lg p-4 flex items-center justify-between hover:bg-green-50">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-green-700 rounded-lg flex items-center justify-center">
                          <QrCode className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <p className="text-2xl font-mono font-bold tracking-wider">
                            {code.code}
                          </p>
                          <p className="text-xs text-gray-600 mt-1">
                            Created by {code.admin.email}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyCode(code.code)}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 ml-4">
                      <div className="text-sm space-y-1">
                        <div>
                          <span className="text-gray-600">Usage:</span>{' '}
                          <span className="font-semibold">{code.usageCount} / {code.maxUses}</span>
                        </div>
                        {code.expiresAt && (
                          <div>
                            <span className="text-gray-600">Expires:</span>{' '}
                            <span className={new Date(code.expiresAt) < new Date() ? 'text-red-600' : ''}>
                              {new Date(code.expiresAt).toLocaleString()}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="text-gray-600">Status:</span>{' '}
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            code.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {code.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant={code.isActive ? 'outline' : 'default'}
                        size="sm"
                        onClick={() => toggleCode(code.id, !code.isActive)}
                      >
                        {code.isActive ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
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
