import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PARTNER_REPOSITORY } from './domain/repositories/partner-repository'
import { CreatePartnerUseCase } from './application/use-cases/create-partner.use-case'
import { PartnerController } from './interface/http/controllers/partner.controller'
import { PartnerOrmEntity } from './infrastructure/persistence/typeorm/partner.orm-entity'
import { TypeOrmPartnerRepository } from './infrastructure/persistence/typeorm/partner.repository'

@Module({
  imports: [TypeOrmModule.forFeature([PartnerOrmEntity])],
  controllers: [PartnerController],
  providers: [
    { provide: PARTNER_REPOSITORY, useClass: TypeOrmPartnerRepository },
    CreatePartnerUseCase
  ],
  exports: [PARTNER_REPOSITORY]
})
export class PartnerModule {}


