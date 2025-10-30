import { Inject, Injectable } from '@nestjs/common'
import { PARTNER_REPOSITORY } from '../../domain/repositories/partner-repository'
import type { PartnerRepository } from '../../domain/repositories/partner-repository'
import { CreatePartnerDto } from '../dto/create-partner.dto'
import { Partner } from '../../domain/entities/partner.entity'
import { toPartnerResponseDto } from '../mappers/partner.mapper'

@Injectable()
export class CreatePartnerUseCase {
  constructor(
    @Inject(PARTNER_REPOSITORY) private readonly partnerRepo: PartnerRepository
  ) {}

  // Execute create partner flow with basic validation and mapping
  async execute(dto: CreatePartnerDto) {
    const partner = new Partner({
      id: crypto.randomUUID(),
      name: dto.name,
      status: 'active',
      type: dto.type
    })
    await this.partnerRepo.save(partner)
    return toPartnerResponseDto(partner)
  }
}


