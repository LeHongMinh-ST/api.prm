import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Partner } from '../../../domain/entities/partner.entity'
import { PartnerRepository } from '../../../domain/repositories/partner-repository'
import { PartnerOrmEntity } from './partner.orm-entity'

@Injectable()
export class TypeOrmPartnerRepository implements PartnerRepository {
  constructor(
    @InjectRepository(PartnerOrmEntity)
    private readonly repo: Repository<PartnerOrmEntity>
  ) {}

  async findById(id: string): Promise<Partner | null> {
    const row = await this.repo.findOne({ where: { id } })
    if (!row) return null
    return new Partner({ id: row.id, name: row.name, status: row.status as any, type: row.type as any })
  }

  async save(partner: Partner): Promise<void> {
    const row = this.repo.create({ id: partner.id, name: partner.name, status: partner.status, type: partner.type })
    await this.repo.save(row)
  }
}


