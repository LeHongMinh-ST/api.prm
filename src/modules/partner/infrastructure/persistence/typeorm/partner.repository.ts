import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Partner } from '../../../domain/entities/partner.entity'
import type { PartnerRepository } from '../../../domain/repositories/partner-repository'
import type { PartnerStatus, PartnerType } from '../../../domain/types/partner.types'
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
    return new Partner({
      id: row.id,
      name: row.name,
      status: row.status as PartnerStatus,
      type: row.type as PartnerType
    })
  }

  async save(partner: Partner): Promise<Partner> {
    const row = this.repo.create({
      id: partner.id,
      name: partner.name,
      status: partner.status,
      type: partner.type
    })
    await this.repo.save(row)
    // Return domain entity
    return partner
  }
}


