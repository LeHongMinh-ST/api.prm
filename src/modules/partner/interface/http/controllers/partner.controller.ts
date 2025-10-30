import { Body, Controller, Post } from '@nestjs/common'
import { CreatePartnerUseCase } from '../../../application/use-cases/create-partner.use-case'
import { CreatePartnerDto } from '../../../application/dto/create-partner.dto'
import { PartnerResponseDto } from '../../../application/dto/partner-response.dto'

@Controller('partners')
export class PartnerController {
  constructor(private readonly createPartnerUseCase: CreatePartnerUseCase) {}

  @Post()
  async create(@Body() dto: CreatePartnerDto): Promise<PartnerResponseDto> {
    return this.createPartnerUseCase.execute(dto)
  }
}


