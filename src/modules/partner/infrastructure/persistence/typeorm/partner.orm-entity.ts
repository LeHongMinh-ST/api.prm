import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity('partners')
export class PartnerOrmEntity {
  @PrimaryColumn('uuid')
  id!: string

  @Column({ type: 'varchar', length: 255 })
  name!: string

  @Column({ type: 'varchar', length: 32 })
  status!: string

  @Column({ type: 'varchar', length: 32 })
  type!: string
}


