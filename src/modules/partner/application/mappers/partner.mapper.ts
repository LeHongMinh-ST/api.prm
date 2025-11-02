import type { Partner } from '../../domain/entities/partner.entity'
import { PartnerResponseDto } from '../dto/partner-response.dto'

// Map domain entity to response DTO
export const toPartnerResponseDto = (partner: Partner): PartnerResponseDto => ({
  id: partner.id,
  name: partner.name,
  status: partner.status,
  type: partner.type
})


