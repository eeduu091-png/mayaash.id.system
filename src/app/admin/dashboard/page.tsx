'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Users, Map, QrCode, Settings, LogOut, UserPlus, Building2, Shield, Download } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Admin } from '@/types'

export default function AdminDashboard() {
  const router = useRouter()
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    const authenticate = async () => {
      try {
        const response = await fetch('/api/auth/me')
        const data = await response.json()
        
        if (response.ok && isMounted) {
          setAdmin(data.admin)
          setLoading(false)
        } else if (!response.ok) {
          router.push('/')
        }
      } catch (error) {
        if (isMounted) {
          router.push('/')
        }
      }
    }

    authenticate()

    return () => {
      isMounted = false
    }
  }, [])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-green-700 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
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
                <h1 className="text-lg font-bold">Admin Dashboard</h1>
                <p className="text-sm text-green-200">Mayaash Communication Ltd</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm">
                {admin?.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="text-white border-white hover:bg-green-600"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="employees" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 bg-white">
            <TabsTrigger value="employees" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
              <Users className="w-4 h-4 mr-2" />
              Employees
            </TabsTrigger>
            <TabsTrigger value="regions" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
              <Map className="w-4 h-4 mr-2" />
              Regions
            </TabsTrigger>
            <TabsTrigger value="territories" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
              <Building2 className="w-4 h-4 mr-2" />
              Territories
            </TabsTrigger>
            <TabsTrigger value="codes" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
              <QrCode className="w-4 h-4 mr-2" />
              Codes
            </TabsTrigger>
            <TabsTrigger value="registrations" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
              <UserPlus className="w-4 h-4 mr-2" />
              Registrations
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-green-700 data-[state=active]:text-white">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* Employees Tab */}
          <TabsContent value="employees">
            <Card>
              <CardHeader>
                <CardTitle>Employee Management</CardTitle>
                <CardDescription>
                  Add, edit, activate/deactivate employees
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4">
                  <Button className="bg-green-700 hover:bg-green-800" onClick={() => router.push('/admin/employees')}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Manage Employees
                  </Button>
                  <Button variant="outline" onClick={() => router.push('/admin/employees/export')}>
                    <Download className="w-4 h-4 mr-2" />
                    Export Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Regions Tab */}
          <TabsContent value="regions">
            <Card>
              <CardHeader>
                <CardTitle>Region Management</CardTitle>
                <CardDescription>
                  Add and manage geographical regions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="bg-green-700 hover:bg-green-800" onClick={() => router.push('/admin/regions')}>
                  <Building2 className="w-4 h-4 mr-2" />
                  Manage Regions
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Territories Tab */}
          <TabsContent value="territories">
            <Card>
              <CardHeader>
                <CardTitle>Territory Management</CardTitle>
                <CardDescription>
                  Add and manage territories within regions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="bg-green-700 hover:bg-green-800" onClick={() => router.push('/admin/territories')}>
                  <Map className="w-4 h-4 mr-2" />
                  Manage Territories
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Download Codes Tab */}
          <TabsContent value="codes">
            <Card>
              <CardHeader>
                <CardTitle>Download Code Management</CardTitle>
                <CardDescription>
                  Generate, manage, and reactivate download codes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="bg-green-700 hover:bg-green-800" onClick={() => router.push('/admin/download-codes')}>
                  <QrCode className="w-4 h-4 mr-2" />
                  Manage Codes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Registrations Tab */}
          <TabsContent value="registrations">
            <Card>
              <CardHeader>
                <CardTitle>User Registrations</CardTitle>
                <CardDescription>
                  Review and approve new user registrations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="bg-green-700 hover:bg-green-800" onClick={() => router.push('/admin/registrations')}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Manage Registrations
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Settings</CardTitle>
                <CardDescription>
                  Configure Daraja API credentials and other settings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="bg-green-700 hover:bg-green-800" onClick={() => router.push('/admin/settings')}>
                  <Settings className="w-4 h-4 mr-2" />
                  Configure Settings
                </Button>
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
