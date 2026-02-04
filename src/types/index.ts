export interface Admin {
  id: string
  email: string
  name?: string
  isActive: boolean
  createdAt: string
}

export interface Employee {
  id: string
  sequenceNumber: string
  idNumber: string
  phoneNumber: string
  name: string
  role: string
  territoryId?: string
  territory?: {
    id: string
    name: string
  }
  regionId?: string
  region?: {
    id: string
    name: string
  }
  department: string
  team?: string
  comment?: string
  isActive: boolean
  passportPhoto?: string
  validUntil?: string
  createdAt: string
  updatedAt: string
}

export interface Region {
  id: string
  name: string
  code: string
  isActive: boolean
  territories: Territory[]
  _count: {
    employees: number
  }
}

export interface Territory {
  id: string
  name: string
  code: string
  regionId: string
  region?: Region
  isActive: boolean
  _count: {
    employees: number
  }
}

export interface DownloadCode {
  id: string
  code: string
  maxUses: number
  usageCount: number
  isActive: boolean
  expiresAt?: string
  createdAt: string
  admin: {
    id: string
    email: string
    name?: string
  }
}

export interface UserRegistration {
  id: string
  idNumber: string
  phoneNumber: string
  name: string
  email?: string
  territory?: string
  region?: string
  team?: string
  role: string
  isActive: boolean
  sequenceNumber?: string
  passportPhoto?: string
  createdAt: string
  updatedAt: string
}
