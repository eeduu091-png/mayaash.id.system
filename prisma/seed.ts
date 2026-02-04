import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting seed...')

  try {
    // Hash passwords
    const hashedPassword = await bcrypt.hash('Mayaash@@123', 10)

    // Create admin accounts
    const admin1 = await prisma.admin.upsert({
      where: { email: 'greencorairtime@gmail.com' },
      update: {},
      create: {
        email: 'greencorairtime@gmail.com',
        password: hashedPassword,
        name: 'Admin User 1',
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
        name: 'Admin User 2',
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
      'MERU MJINI',
      'MERU RIVERLAND',
      'MERU FLYOVER',
      'MERU BYPASS',
      'MERU CENTRAL',
      'MERU SHOP',
    ]

    for (const territoryName of territories) {
      await prisma.territory.create({
        data: {
          name: territoryName,
          code: territoryName.replace(/\s/g, '').toUpperCase(),
          regionId: mountainRegion.id,
          isActive: true,
          createdBy: admin1.id,
        },
      })
    }

    console.log('Created territories:', territories.length)

    // Create default Daraja config
    await prisma.darajaConfig.upsert({
      where: { id: 'default-config' },
      update: {},
      create: {
        id: 'default-config',
        consumerKey: '',
        consumerSecret: '',
        passkey: '',
        shortcode: '174379',
        environment: 'SANDBOX',
        tillNumber: '6604923',
        isActive: true,
        createdBy: admin1.id,
      },
    })

    console.log('Created default Daraja config')

    // Create TEST employee with sequence number that matches dev logs
    const testEmployee = await prisma.employee.create({
      data: {
        sequenceNumber: '600782820077',
        idNumber: '11111111111',
        phoneNumber: '254747047555',
        name: 'TEST EMPLOYEE',
        role: 'BRAND AMBASSADOR',
        territoryId: null,
        regionId: null,
        department: 'SAFARICOM DISTRIBUTION',
        team: 'MOUNTAIN',
        isActive: true,
        validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    })

    console.log('Created TEST employee:', testEmployee.sequenceNumber)

    console.log('Seed completed successfully!')
    process.exit(0)
  } catch (error) {
    console.error('Seed error:', error)
    process.exit(1)
  }
}