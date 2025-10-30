import { BaseEntity } from '../../../../shared/kernel/base-entity'

export type PartnerStatus = 'active' | 'inactive' | 'terminated'
export type PartnerType = 'dealer' | 'vendor' | 'distributor'

// Partner entity defines business rules for partner aggregate
export class Partner extends BaseEntity<string> {
  public name: string
  public status: PartnerStatus
  public readonly type: PartnerType

  constructor(params: { id: string; name: string; status: PartnerStatus; type: PartnerType }) {
    super(params.id)
    this.name = params.name
    this.status = params.status
    this.type = params.type
  }

  // Domain logic example: deactivate partner with validation
  deactivate(): void {
    if (this.status === 'terminated') return
    this.status = 'inactive'
  }
}


