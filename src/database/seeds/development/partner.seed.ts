import { DataSource } from 'typeorm'
import { PartnerOrmEntity } from '../../../modules/partner/infrastructure/persistence/typeorm/partner.orm-entity'

export async function seedPartners(dataSource: DataSource): Promise<void> {
  const repo = dataSource.getRepository(PartnerOrmEntity)

  const partners = [
    {
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Đối tác A',
      status: 'active',
      type: 'vendor'
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440001',
      name: 'Đối tác B',
      status: 'active',
      type: 'dealer'
    }
  ]

  await repo.save(partners)
  console.log('✅ Seeded partners')
}

