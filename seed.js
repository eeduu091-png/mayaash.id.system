import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting seed...')

  // Hash passwords
  const bcrypt = await import('bcryptjs')

  const hashedPassword = await bcrypt.hash('Mayaash@@123', 10)

  try {
    // Create initial admin
    const admin1 = await prisma.admin.upsert({
      where: { email: 'greencorairtime@gmail.com' },
      update: {},
      create: {
        email: 'greencorairtime@gmail.com',
        password: hashedPassword,
        name: 'Admin 1',
        isActive: true,
        securityCode: '123',
      },
    })

    const admin2 = await prisma.admin.upsert({
      where: { email: 'gatutunewton1@gmail.com' },
      update: {},
      create: {
        email: 'gatutunewton1@gmail.com',
        password: hashedPassword,
        name: 'Admin 2',
        isActive: true,
        securityCode: '123',
      },
    })

    console.log('Created admin accounts:', admin1.email, admin2.email)

    // Create initial region
    const mountainRegion = await prisma.region.upsert({
      where: { code: 'MOUNTAIN' },
      update: {},
      create: {
        name: 'MOUNTAIN',
        code: 'MOUNTAIN',
        isActive: true,
        createdBy: admin1.id,
      },
    })

    console.log('Created region:', mountainRegion.name)

    // Create some initial territories
    const territories = [
      { name: 'MERU MJINI', code: 'MERU MJIN', regionId: mountainRegion.id },
      { name: 'MERU RIVERLAND', code: 'MERU RIVER', regionId: mountainRegion.id },
      { name: 'MERU FLYOVER', code: 'MERU FLYOVER', regionId: mountainRegion.id },
      { name: 'MERU BYPASS', code: 'MERU BYPASS', regionId: mountainRegion.id },
      { name: 'MERU CENTRAL', code: 'MERU CENTRAL', regionId: mountainRegion.id },
      { name: 'MERU SHOP', code: 'MERU SHOP', regionId: mountainRegion.id },
    ]

    for (const territory of territories) {
      await prisma.territory.create({
        data: {
          name: territory.name,
          code: territory.code,
          regionId: mountainRegion.id,
          isActive: true,
          createdBy: admin1.id,
        },
      })
    }

    console.log('Created territories:', territories.length)

    // Create TEST employee
    const testEmployee = await prisma.employee.create({
      data: {
        sequenceNumber: '600782820077',
        idNumber: '11111111',
        phoneNumber: '2547470555',
        name: 'TEST EMPLOYEE',
        role: 'BRAND AMBASSADOR',
        territoryId: null,
        regionId: null,
        department: 'SAFARICOM DISTRIBUTION',
        isActive: true,
        validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    })

    console.log('Created TEST employee:', testEmployee.sequenceNumber)

    console.log('Seed completed successfully!')
  } catch (error) {
    console.error('Seed error:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()