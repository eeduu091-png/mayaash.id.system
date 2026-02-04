'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Building2, Plus, Edit, Trash2, ArrowLeft, Loader2, Map } from 'lucide-react'
import { Region } from '@/types'

export default function RegionManagement() {
  const router = useRouter()
  const [regions, setRegions] = useState<Region[]>([])
  const [loading, setLoading] = useState(true)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadRegions()
  }, [])

  const loadRegions = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/regions')
      const data = await response.json()

      if (response.ok) {
        setRegions(data.regions || [])
      }
    } catch (error) {
      console.error('Load regions error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.name || !formData.code) {
      setError('Name and code are required')
      return
    }

    setSubmitting(true)

    try {
      const url = editingId
        ? `/api/admin/regions/${editingId}`
        : '/api/admin/regions'

      const method = editingId ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        setDialogOpen(false)
        resetForm()
        loadRegions()
      } else {
        setError(data.error || 'Failed to save region')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (region: Region) => {
    setFormData({
      name: region.name,
      code: region.code,
    })
    setEditingId(region.id)
    setDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this region?')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/regions/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        loadRegions()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to delete region')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
    })
    setEditingId(null)
    setError('')
  }

  const openAddDialog = () => {
    resetForm()
    setDialogOpen(true)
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
                <h1 className="text-lg font-bold">Region Management</h1>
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
                <CardTitle>Regions</CardTitle>
                <CardDescription>Manage geographical regions</CardDescription>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-green-700 hover:bg-green-800" onClick={openAddDialog}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Region
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingId ? 'Edit Region' : 'Add New Region'}</DialogTitle>
                    <DialogDescription>
                      Fill in the region details below
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g., MOUNTAIN"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">Code *</Label>
                        <Input
                          id="code"
                          value={formData.code}
                          onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                          placeholder="e.g., MOUNTAIN"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={submitting} className="bg-green-700 hover:bg-green-800">
                        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {editingId ? 'Update' : 'Create'} Region
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-green-700" />
              </div>
            ) : regions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No regions found. Add your first region to get started.
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-green-700 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">Code</th>
                      <th className="px-4 py-3 text-left">Name</th>
                      <th className="px-4 py-3 text-left">Territories</th>
                      <th className="px-4 py-3 text-left">Employees</th>
                      <th className="px-4 py-3 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regions.map((region) => (
                      <tr key={region.id} className="border-b hover:bg-green-50">
                        <td className="px-4 py-3 font-mono">{region.code}</td>
                        <td className="px-4 py-3 font-semibold">{region.name}</td>
                        <td className="px-4 py-3">{region.territories?.length || 0}</td>
                        <td className="px-4 py-3">{region._count?.employees || 0}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleEdit(region)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDelete(region.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
