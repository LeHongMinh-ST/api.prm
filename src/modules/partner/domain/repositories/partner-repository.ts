import { Partner } from '../entities/partner.entity'

export interface PartnerRepository {
  findById(id: string): Promise<Partner | null>
  save(partner: Partner): Promise<void>
}

export const PARTNER_REPOSITORY = Symbol('PartnerRepository')


