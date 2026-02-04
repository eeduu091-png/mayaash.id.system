'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { UserPlus, Edit, Trash2, Search, ArrowLeft, Loader2, Plus, Shield, Check, X } from 'lucide-react'
import { Employee, Region, Territory } from '@/types'

export default function EmployeeManagement() {
  const router = useRouter()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [regions, setRegions] = useState<Region[]>([])
  const [territories, setTerritories] = useState<Territory[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<Set<string>>(new Set())
  const [batchLoading, setBatchLoading] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    idNumber: '',
    phoneNumber: '',
    name: '',
    role: 'BRAND AMBASSADOR',
    regionId: '',
    territoryId: '',
    department: 'SAFARICOM DISTRIBUTION',
    team: '',
    comment: '',
    isActive: true,
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [showInactive, searchTerm])

  const loadData = async () => {
    try {
      setLoading(true)
      
      const [empRes, regionRes] = await Promise.all([
        fetch(`/api/admin/employees?isActive=${showInactive ? 'true' : 'false'}&search=${encodeURIComponent(searchTerm)}`),
        fetch('/api/admin/regions'),
      ])

      const empData = await empRes.json()
      const regionData = await regionRes.json()

      if (empRes.ok) {
        setEmployees(empData.employees || [])
      }
      if (regionRes.ok) {
        setRegions(regionData.regions || [])
      }
    } catch (error) {
      console.error('Load error:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (formData.regionId) {
      loadTerritories(formData.regionId)
    }
  }, [formData.regionId])

  const loadTerritories = async (regionId: string) => {
    try {
      const response = await fetch(`/api/admin/territories?regionId=${regionId}`)
      const data = await response.json()
      if (response.ok) {
        setTerritories(data.territories || [])
      }
    } catch (error) {
      console.error('Load territories error:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.idNumber || !formData.phoneNumber || !formData.name) {
      setError('ID Number, Phone Number, and Name are required')
      return
    }

    setSubmitting(true)

    try {
      const url = editingId
        ? `/api/admin/employees/${editingId}`
        : '/api/admin/employees'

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
        setError(data.error || 'Failed to save employee')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (employee: Employee) => {
    setFormData({
      idNumber: employee.idNumber,
      phoneNumber: employee.phoneNumber,
      name: employee.name,
      role: employee.role,
      regionId: employee.regionId || '',
      territoryId: employee.territoryId || '',
      department: employee.department,
      team: employee.team || '',
      comment: employee.comment || '',
      isActive: employee.isActive,
    })
    setEditingId(employee.id)
    setDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee?')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/employees/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        loadData()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to delete employee')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    }
  }

  const toggleActive = async (employee: Employee) => {
    const newStatus = !employee.isActive
    console.log('Toggling employee status:', { id: employee.id, currentStatus: employee.isActive, newStatus })
    
    try {
      const response = await fetch(`/api/admin/employees/${employee.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: newStatus }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log('Toggle response:', data)
        // Update local state to show immediate feedback
        setEmployees(prev => prev.map(emp => 
          emp.id === employee.id ? { ...emp, isActive: newStatus } : emp
        ))
      } else {
        const errorData = await response.json()
        console.error('Toggle failed:', errorData)
        alert(`Failed to ${newStatus ? 'activate' : 'deactivate'} employee: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Toggle active error:', error)
      alert('Network error. Please try again.')
    }
  }

  const resetForm = () => {
    setFormData({
      idNumber: '',
      phoneNumber: '',
      name: '',
      role: 'BRAND AMBASSADOR',
      regionId: '',
      territoryId: '',
      department: 'SAFARICOM DISTRIBUTION',
      team: '',
      comment: '',
      isActive: true,
    })
    setEditingId(null)
    setError('')
  }

  const openAddDialog = () => {
    resetForm()
    setDialogOpen(true)
  }

  const toggleSelectAll = () => {
    if (selectedEmployeeIds.size === employees.length) {
      setSelectedEmployeeIds(new Set())
    } else {
      setSelectedEmployeeIds(new Set(employees.map(e => e.id)))
    }
  }

  const toggleSelectEmployee = (id: string) => {
    const newSelected = new Set(selectedEmployeeIds)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedEmployeeIds(newSelected)
  }

  const batchActivateAll = async () => {
    if (selectedEmployeeIds.size === 0) {
      alert('Please select at least one employee')
      return
    }

    if (!confirm(`Are you sure you want to activate ${selectedEmployeeIds.size} employee(s)?`)) {
      return
    }

    setBatchLoading(true)
    try {
      const response = await fetch('/api/admin/employees/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: Array.from(selectedEmployeeIds),
          isActive: true,
        }),
      })

      if (response.ok) {
        setSelectedEmployeeIds(new Set())
        loadData()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to activate employees')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    } finally {
      setBatchLoading(false)
    }
  }

  const batchDeactivateAll = async () => {
    if (selectedEmployeeIds.size === 0) {
      alert('Please select at least one employee')
      return
    }

    if (!confirm(`Are you sure you want to deactivate ${selectedEmployeeIds.size} employee(s)?`)) {
      return
    }

    setBatchLoading(true)
    try {
      const response = await fetch('/api/admin/employees/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: Array.from(selectedEmployeeIds),
          isActive: false,
        }),
      })

      if (response.ok) {
        setSelectedEmployeeIds(new Set())
        loadData()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to deactivate employees')
      }
    } catch (error) {
      alert('Network error. Please try again.')
    } finally {
      setBatchLoading(false)
    }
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
                <h1 className="text-lg font-bold">Employee Management</h1>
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
                <CardTitle>Employees</CardTitle>
                <CardDescription>Manage employee records and activate/deactivate accounts</CardDescription>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-green-700 hover:bg-green-800" onClick={openAddDialog}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Employee
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingId ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
                    <DialogDescription>
                      Fill in the employee details below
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
                        <Label htmlFor="idNumber">ID Number *</Label>
                        <Input
                          id="idNumber"
                          value={formData.idNumber}
                          onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phoneNumber">Phone Number *</Label>
                        <Input
                          id="phoneNumber"
                          value={formData.phoneNumber}
                          onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="role">Role</Label>
                        <Input
                          id="role"
                          value={formData.role}
                          onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <Input
                          id="department"
                          value={formData.department}
                          onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="region">Region</Label>
                        <Select value={formData.regionId} onValueChange={(v) => setFormData({ ...formData, regionId: v, territoryId: '' })}>
                          <SelectTrigger id="region">
                            <SelectValue placeholder="Select region" />
                          </SelectTrigger>
                          <SelectContent>
                            {regions.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="territory">Territory</Label>
                        <Select value={formData.territoryId} onValueChange={(v) => setFormData({ ...formData, territoryId: v })} disabled={!formData.regionId}>
                          <SelectTrigger id="territory">
                            <SelectValue placeholder="Select territory" />
                          </SelectTrigger>
                          <SelectContent>
                            {territories.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="team">Team</Label>
                      <Input
                        id="team"
                        value={formData.team}
                        onChange={(e) => setFormData({ ...formData, team: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="comment">Comment</Label>
                      <Input
                        id="comment"
                        value={formData.comment}
                        onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                      />
                    </div>

                    {!editingId && (
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="isActive"
                          checked={formData.isActive}
                          onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                        />
                        <Label htmlFor="isActive">Mark as active immediately</Label>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={submitting} className="bg-green-700 hover:bg-green-800">
                        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {editingId ? 'Update' : 'Create'} Employee
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {/* Search and Filters */}
            <div className="flex flex-col gap-4 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search by name, ID, or phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="showInactive"
                    checked={showInactive}
                    onCheckedChange={setShowInactive}
                  />
                  <Label htmlFor="showInactive">Show Inactive</Label>
                </div>
              </div>
              
              {/* Batch Operations */}
              {employees.length > 0 && (
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <Checkbox
                    checked={selectedEmployeeIds.size === employees.length && employees.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                  <span className="text-sm font-medium">{selectedEmployeeIds.size} selected</span>
                  <div className="flex gap-2 ml-4">
                    <Button
                      size="sm"
                      className="bg-green-700 hover:bg-green-800"
                      onClick={batchActivateAll}
                      disabled={batchLoading || selectedEmployeeIds.size === 0}
                    >
                      {batchLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                      Activate Selected
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={batchDeactivateAll}
                      disabled={batchLoading || selectedEmployeeIds.size === 0}
                    >
                      {batchLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <X className="w-4 h-4 mr-2" />}
                      Deactivate Selected
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Employees Table */}
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-green-700" />
              </div>
            ) : employees.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No employees found. Add your first employee to get started.
              </div>
            ) : (
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={selectedEmployeeIds.size === employees.length && employees.length > 0}
                          onCheckedChange={toggleSelectAll}
                        />
                      </TableHead>
                      <TableHead>Sequence #</TableHead>
                      <TableHead>ID Number</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Territory</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employees.map((emp) => (
                      <TableRow key={emp.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedEmployeeIds.has(emp.id)}
                            onCheckedChange={() => toggleSelectEmployee(emp.id)}
                          />
                        </TableCell>
                        <TableCell className="font-mono">{emp.sequenceNumber}</TableCell>
                        <TableCell>{emp.idNumber}</TableCell>
                        <TableCell className="font-semibold">{emp.name}</TableCell>
                        <TableCell>{emp.role}</TableCell>
                        <TableCell>{emp.territory?.name || emp.team || '-'}</TableCell>
                        <TableCell>{emp.region?.name || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={emp.isActive ? 'default' : 'secondary'}>
                            {emp.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleActive(emp)}
                              title={emp.isActive ? 'Deactivate' : 'Activate'}
                            >
                              <Shield className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleEdit(emp)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDelete(emp.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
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
