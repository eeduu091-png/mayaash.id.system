import { PrismaClient } from '@prisma/client'
import * as XLSX from 'xlsx'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting data population...')

  try {
    // Read Excel file
    const workbook = XLSX.readFile('/home/z/my-project/upload/MERU TERRITORRYDECEMBER  BAS PAYMENT PAYROLL.xlsx')
    const worksheet = workbook.Sheets[workbook.SheetNames[0]]
    const data = XLSX.utils.sheet_to_json(worksheet)

    console.log(`Found ${data.length} rows in Excel file`)

    // Get MOUNTAIN region
    const mountainRegion = await prisma.region.findUnique({
      where: { code: 'MOUNTAIN' },
    })

    if (!mountainRegion) {
      console.log('MOUNTAIN region not found. Please create it first.')
      return
    }

    let createdCount = 0
    let skippedCount = 0

    // Add employees
    for (const row of data) {
      // Skip header row
      if (row['Unnamed: 0'] === 1) {
        continue
      }

      const idNumber = String(row['ID NUMBER'] || '')
      const phoneNumber = String(row['PHONE NUMBER'] || '')
      const name = row['NAME'] || ''
      const team = row['TEAM'] || ''
      const territoryName = row['TERRITORY'] || team || ''
      const regionName = row['REGION'] || ''
      const comment = row['COMMENT'] || ''

      // Skip if missing required fields
      if (!idNumber || !phoneNumber || !name) {
        skippedCount++
        continue
      }

      // Check if already exists
      const existing = await prisma.employee.findFirst({
        where: {
          OR: [
            { idNumber },
            { phoneNumber },
          ],
        },
      })

      if (existing) {
        console.log(`Skipping existing employee: ${name} (${idNumber})`)
        skippedCount++
        continue
      }

      // Find or create territory
      let territoryId: string | undefined
      const existingTerritory = await prisma.territory.findFirst({
        where: {
          name: territoryName,
          regionId: mountainRegion.id,
        },
      })

      if (existingTerritory) {
        territoryId = existingTerritory.id
      } else {
        const newTerritory = await prisma.territory.create({
          data: {
            name: territoryName,
            code: territoryName.replace(/\s/g, '').toUpperCase(),
            regionId: mountainRegion.id,
            isActive: true,
            createdBy: 'system',
          },
        })
        territoryId = newTerritory.id
        console.log(`Created territory: ${territoryName}`)
      }

      // Generate sequence number
      const timestamp = Date.now().toString().slice(-8)
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
      const sequenceNumber = `${timestamp}${random}`

      // Determine role from comment
      const role = comment?.toLowerCase()?.includes('tl') ? 'TEAM LEADER' : 'BRAND AMBASSADOR'

      // Create employee
      await prisma.employee.create({
        data: {
          sequenceNumber,
          idNumber,
          phoneNumber,
          name: name.toUpperCase(),
          role,
          territoryId,
          regionId: mountainRegion.id,
          department: 'SAFARICOM DISTRIBUTION',
          team,
          comment,
          isActive: true, // Auto-activate imported employees
          validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          createdBy: 'system',
        },
      })

      createdCount++
      console.log(`Created employee: ${name} (${idNumber})`)
    }

    console.log('\nData population complete!')
    console.log(`Created: ${createdCount} employees`)
    console.log(`Skipped: ${skippedCount} employees`)
    console.log(`Total in Excel: ${data.length} rows`)

  } catch (error) {
    console.error('Error populating data:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()
