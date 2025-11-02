import { DataSource } from 'typeorm'
import { config } from 'dotenv'
import { join } from 'path'
import { seedPartners } from './development/partner.seed'

config()

async function runSeeds() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    entities: [join(__dirname, '../../**/*.orm-entity{.ts,.js}')],
    synchronize: false,
    logging: false
  })

  await dataSource.initialize()

  try {
    console.log('🌱 Starting database seeding...')

    if (process.env.NODE_ENV === 'development') {
      await seedPartners(dataSource)
      // Add other dev seeds here...
    }

    // Add production seeds if needed...
    // if (process.env.NODE_ENV === 'production') {
    //   await seedAdminUser(dataSource)
    // }

    console.log('✅ Database seeding completed successfully!')
  } catch (error) {
    console.error('❌ Seed failed:', error)
    process.exit(1)
  } finally {
    await dataSource.destroy()
  }
}

runSeeds()

