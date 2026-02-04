'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Map, Plus, Edit, Trash2, ArrowLeft, Loader2, Building2 } from 'lucide-react'
import { Territory, Region } from '@/types'

export default function TerritoryManagement() {
  const router = useRouter()
  const [territories, setTerritories] = useState<Territory[]>([])
  const [regions, setRegions] = useState<Region[]>([])
  const [loading, setLoading] = useState(true)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    regionId: '',
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      const [terrRes, regionRes] = await Promise.all([
        fetch('/api/admin/territories'),
        fetch('/api/admin/regions'),
      ])

      const terrData = await terrRes.json()
      const regionData = await regionRes.json()

      if (terrRes.ok) {
        setTerritories(terrData.territories || [])
      }
      if (regionRes.ok) {
        setRegions(regionData.regions || [])
      }
    } catch (error) {
      console.error('Load data error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.name || !formData.code || !formData.regionId) {
      setError('Name, code, and region are required')
      return
    }

    setSubmitting(true)

    try {
      const url = editingId
        ? `/api/admin/territories/${editingId}`
        : '/api/admin/territories'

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
        loadData()
      } else {
        setError(data.error || 'Failed to save territory')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (territory: Territory) => {
    setFormData({
      name: territory.name,
      code: territory.code,
      regionId: territory.regionId,
    })
    setEditingId(territory.id)
    setDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this territory?')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/territories/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        loadData()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to delete territory')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      regionId: '',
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
                <h1 className="text-lg font-bold">Territory Management</h1>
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
                <CardTitle>Territories</CardTitle>
                <CardDescription>Manage territories within regions</CardDescription>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-green-700 hover:bg-green-800" onClick={openAddDialog}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Territory
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingId ? 'Edit Territory' : 'Add New Territory'}</DialogTitle>
                    <DialogDescription>
                      Fill in the territory details below
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                      <div className="bg-red-50 border border-red-200 text-red-900 px-4 py-2 rounded">
                        {error}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g., MERU MJINI"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">Code *</Label>
                        <Input
                          id="code"
                          value={formData.code}
                          onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                          placeholder="e.g., MERU_MJINI"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="region">Region *</Label>
                      <Select value={formData.regionId} onValueChange={(v) => setFormData({ ...formData, regionId: v })}>
                        <SelectTrigger id="region">
                          <SelectValue placeholder="Select region" />
                        </SelectTrigger>
                        <SelectContent>
                          {regions.map((region) => (
                            <SelectItem key={region.id} value={region.id}>
                              {region.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={submitting} className="bg-green-700 hover:bg-green-800">
                        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {editingId ? 'Update' : 'Create'} Territory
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
            ) : territories.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No territories found. Add your first territory to get started.
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-green-700 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">Code</th>
                      <th className="px-4 py-3 text-left">Name</th>
                      <th className="px-4 py-3 text-left">Region</th>
                      <th className="px-4 py-3 text-left">Employees</th>
                      <th className="px-4 py-3 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {territories.map((territory) => (
                      <tr key={territory.id} className="border-b hover:bg-green-50">
                        <td className="px-4 py-3 font-mono">{territory.code}</td>
                        <td className="px-4 py-3 font-semibold">{territory.name}</td>
                        <td className="px-4 py-3">{territory.region?.name || '-'}</td>
                        <td className="px-4 py-3">{territory._count?.employees || 0}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleEdit(territory)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDelete(territory.id)}>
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
