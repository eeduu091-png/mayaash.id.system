'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { UserPlus, Check, X, ArrowLeft, Loader2, Users } from 'lucide-react'
import { UserRegistration } from '@/types'

export default function RegistrationManagement() {
  const router = useRouter()
  const [registrations, setRegistrations] = useState<UserRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('pending')

  useEffect(() => {
    loadRegistrations()
  }, [filter])

  const loadRegistrations = async () => {
    try {
      setLoading(true)
      const activeFilter = filter === 'all' ? undefined : filter === 'pending' ? 'false' : 'true'
      const response = await fetch(`/api/admin/registrations${activeFilter !== undefined ? `?isActive=${activeFilter}` : ''}`)
      const data = await response.json()

      if (response.ok) {
        setRegistrations(data.registrations || [])
      }
    } catch (error) {
      console.error('Load registrations error:', error)
    } finally {
      setLoading(false)
    }
  }

  const processRegistration = async (id: string, action: 'approve' | 'reject') => {
    if (!confirm(`Are you sure you want to ${action} this registration?`)) {
      return
    }

    try {
      const response = await fetch('/api/admin/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationId: id, action }),
      })

      const data = await response.json()

      if (response.ok) {
        loadRegistrations()
      } else {
        alert(data.error || 'Failed to process registration')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    }
  }

  const pendingCount = registrations.filter(r => !r.isActive).length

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
                <h1 className="text-lg font-bold">User Registrations</h1>
                <p className="text-sm text-green-200">Mayaash Communication Ltd</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Pending Registrations</CardTitle>
                <CardDescription>
                  Approve or reject new user registrations
                </CardDescription>
              </div>
              {pendingCount > 0 && (
                <Badge className="bg-red-600 text-white">
                  {pendingCount} Pending
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {/* Filter Tabs */}
            <div className="flex gap-2 mb-4">
              <Button
                variant={filter === 'pending' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('pending')}
              >
                <Users className="w-4 h-4 mr-2" />
                Pending ({pendingCount})
              </Button>
              <Button
                variant={filter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('all')}
              >
                All ({registrations.length})
              </Button>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-green-700" />
              </div>
            ) : registrations.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No registrations found.
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Number</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead>Territory</TableHead>
                      <TableHead>Team</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((reg) => (
                      <TableRow key={reg.id} className={reg.isActive ? 'bg-green-50' : 'bg-yellow-50'}>
                        <TableCell className="font-mono">{reg.idNumber}</TableCell>
                        <TableCell className="font-semibold">{reg.name}</TableCell>
                        <TableCell>{reg.phoneNumber}</TableCell>
                        <TableCell>{reg.region || '-'}</TableCell>
                        <TableCell>{reg.territory || '-'}</TableCell>
                        <TableCell>{reg.team || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={reg.isActive ? 'default' : 'secondary'}>
                            {reg.isActive ? 'Approved' : 'Pending'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {!reg.isActive && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => processRegistration(reg.id, 'approve')}
                                className="bg-green-700 hover:bg-green-800"
                              >
                                <Check className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => processRegistration(reg.id, 'reject')}
                              >
                                <X className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          )}
                          {reg.isActive && reg.sequenceNumber && (
                            <span className="text-sm text-green-600">
                              Created employee: {reg.sequenceNumber}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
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
