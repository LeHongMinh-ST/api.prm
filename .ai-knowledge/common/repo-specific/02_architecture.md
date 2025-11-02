# Thông tin kiến trúc
 
Hệ thống API sử dụng NestJS, thiết kế theo module, tuân thủ Clean Architecture và Domain-Driven Design (DDD). Kiến trúc cho phép scale theo chiều ngang, tách từng module thành microservice khi cần. Áp dụng nguyên tắc Dependency Inversion để giảm phụ thuộc giữa các layer. CSDL sử dụng PostgreSQL (PGSQL). Tất cả interface phải được bind qua provider để đảm bảo lỏng lẻo về phụ thuộc.

### Nguyên tắc cốt lõi
- Clean Architecture: phụ thuộc hướng vào trong, tách biệt domain với infrastructure.
- DDD: domain model giàu hành vi, ngôn ngữ ubiquitous, rõ ràng bounded context.
- SOLID (ưu tiên Dependency Inversion): lớp mức cao không phụ thuộc lớp mức thấp.
- Module-first: mỗi module tự chủ, có thể trích xuất thành microservice.
- Interface-driven: service phụ thuộc vào interface; concrete được bind ở provider.

### Cấu trúc thư mục (NestJS + DDD + Clean Architecture)
```
apps/
  api/
    src/
      app.module.ts
      main.ts
      config/               # cấu hình (env, db, cache)
      shared/               # dùng chung (kernel, utils, base classes)
        kernel/
          base-entity.ts
          base-value-object.ts
          result.ts
          event-bus.ts
        infra/
          pg/
            typeorm.config.ts           # hoặc prisma.config.ts
      modules/
        partner/            # Bounded Context: Partner
          domain/           # Pure domain (không import từ infra)
            entities/
            value-objects/
            services/
            repositories/   # interface repository (port)
            events/
            types/
          application/      # Use cases, command/query handlers, DTO nội bộ
            use-cases/
            dto/
            mappers/
          infrastructure/   # Adapters (framework, db, http)
            persistence/
              typeorm/
                partner.entity.ts
              repositories
                partner.repository.ts   # implements domain repo interface
              mappers/
          interface/
            http/
              controllers/
              dto/
              guards/
            messaging/
              subscribers/
          partner.module.ts  # bind providers, export interface tokens
```

### Luồng phụ thuộc
- Presentation (HTTP controllers) → Application (Use cases) → Domain (Entities/VO/Domain Services)
- Infrastructure phụ thuộc vào Application/Domain (không ngược lại).
- Các interface (ports) đặt ở `domain/repositories` hoặc `application/ports` và được implement ở `infrastructure`.

### Ví dụ: Interface repository và bind provider (PostgreSQL)
```ts
// domain/repositories/partner-repository.ts
import type { Partner } from '../entities/partner.entity'

export interface PartnerRepository {
  findById(id: string): Promise<Partner | null>
  save(partner: Partner): Promise<Partner>
}

export const PARTNER_REPOSITORY = Symbol('PartnerRepository')
```

```ts
// infrastructure/persistence/typeorm/partner.repository.ts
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
    return partner
  }
}
```

```ts
// partner.module.ts
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PARTNER_REPOSITORY } from './domain/repositories/partner-repository'
import { TypeOrmPartnerRepository } from './infrastructure/persistence/typeorm/partner.repository'
import { PartnerOrmEntity } from './infrastructure/persistence/typeorm/partner.orm-entity'
import { CreatePartnerUseCase } from './application/use-cases/create-partner.use-case'
import { PartnerController } from './interface/http/controllers/partner.controller'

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
```

```ts
// application/use-cases/create-partner.use-case.ts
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

  async execute(dto: CreatePartnerDto) {
    // Create domain entity with business logic
    const partner = new Partner({
      id: crypto.randomUUID(),
      name: dto.name,
      status: 'active',
      type: dto.type
    })
    // Repository returns domain entity
    const savedPartner = await this.partnerRepo.save(partner)
    // Map domain entity to response DTO
    return toPartnerResponseDto(savedPartner)
  }
}
```

### Cấu hình PostgreSQL
```ts
// src/config/typeorm.config.ts
import { TypeOrmModuleOptions } from '@nestjs/typeorm'

const baseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER,
  database: process.env.DB_NAME,
  autoLoadEntities: true,
  synchronize: false // không bật ở production
}

// Only set password when provided and always coerce to string
if (process.env.DB_PASS !== undefined) {
  ;(baseConfig as any).password = String(process.env.DB_PASS)
}

export const typeOrmConfig: TypeOrmModuleOptions = baseConfig
```

```ts
// src/app.module.ts
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { typeOrmConfig } from './config/typeorm.config'
import { PartnerModule } from './modules/partner/partner.module'

@Module({
  imports: [
    TypeOrmModule.forRoot(typeOrmConfig),
    PartnerModule
  ]
})
export class AppModule {}
```

### Microservice-ready
- Mỗi module có boundary rõ ràng, chỉ expose port (interface tokens) và DTO contracts.
- Giao tiếp nội bộ qua event bus/CQRS (Nest CQRS) để giảm kết nối cứng.
- Khi scale, trích `partner` thành microservice: giữ domain/application như cũ, thay adapter `infrastructure` bằng transport (RMQ/Kafka/Redis) và HTTP gateway.

### Quy ước & best practices
- Không import ngược: `domain` không import từ `application`/`infrastructure`/`interface`.
- Tất cả phụ thuộc cụ thể (db/http/cache) nằm ở `infrastructure` và bind qua provider token.
- DTO vào/ra tách biệt với entity domain, mapping rõ ràng.
- **Repository trả về domain entity trực tiếp**, không dùng domain DTO riêng.
- **Mapper nhận domain entity và map sang response DTO** (application layer có thể phụ thuộc domain layer).
- **Controller nằm trong `interface/http/controllers`**, không nằm trong `infrastructure`.
- Types được tách riêng trong `domain/types/` để tái sử dụng.
- Sử dụng `import type` cho các type/interface trong constructor DI để tránh lỗi `isolatedModules`.
- Transaction, idempotency, và outbox pattern cho use case ghi nhiều aggregate.
- Kiểm thử: unit cho domain, integration cho repository và controller.

---

## Ví dụ chi tiết các file trong cấu trúc module

### 1. Domain Layer

#### a) Types (domain/types/partner.types.ts)
```ts
// Domain types - shared type definitions
export type PartnerStatus = 'active' | 'inactive' | 'terminated'
export type PartnerType = 'dealer' | 'vendor' | 'distributor'
```

#### b) Entity (entities/partner.entity.ts)
```ts
import { BaseEntity } from '../../../../shared/kernel/base-entity'
import type { PartnerStatus, PartnerType } from '../types/partner.types'

// Partner entity định nghĩa quy tắc nghiệp vụ của đối tác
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

  // Domain logic: update trạng thái
  deactivate(): void {
    if (this.status === 'terminated') return
    this.status = 'inactive'
  }
}
```

#### c) Value Object (value-objects/bank-account.vo.ts)
```ts
// Đảm bảo nguyên tắc bất biến cho tài khoản ngân hàng
export class BankAccount {
  constructor(
    public readonly accountNumber: string,
    public readonly bankName: string
  ) {}
}
```

### 2. Application Layer

#### a) DTO (application/dto/create-partner.dto.ts)
```ts
// Chỉ chứa dữ liệu nhận từ client, không có logic
export class CreatePartnerDto {
  name: string;
  type: 'dealer' | 'vendor' | 'distributor';
}
```

#### b) Mapper (application/mappers/partner.mapper.ts)
```ts
import type { Partner } from '../../domain/entities/partner.entity'
import { PartnerResponseDto } from '../dto/partner-response.dto'

// Map domain entity to response DTO
export const toPartnerResponseDto = (partner: Partner): PartnerResponseDto => ({
  id: partner.id,
  name: partner.name,
  status: partner.status,
  type: partner.type
})
```

#### c) Use-case (application/use-cases/create-partner.use-case.ts)
```ts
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

  async execute(dto: CreatePartnerDto) {
    // Create domain entity with business logic
    const partner = new Partner({
      id: crypto.randomUUID(),
      name: dto.name,
      status: 'active',
      type: dto.type
    })
    // Repository returns domain entity
    const savedPartner = await this.partnerRepo.save(partner)
    // Map domain entity to response DTO
    return toPartnerResponseDto(savedPartner)
  }
}
```

### 3. Interface Layer (Presentation)

#### a) Controller (interface/http/controllers/partner.controller.ts)
```ts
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
```

### 4. Infrastructure Layer (Adapters)

#### a) ORM Entity (infrastructure/persistence/typeorm/partner.orm-entity.ts)
```ts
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
```

#### b) Response chuẩn hóa (application/dto/partner-response.dto.ts)
```ts
export class PartnerResponseDto {
  id!: string
  name!: string
  status!: string
  type!: string
}
```

### 5. Sự kiện & giao tiếp inter-module

#### a) Service sync call (infrastructure/service-token/service-provider.ts)
```ts
// inject service/module khác qua interface hoặc Nest provider token để giảm phụ thuộc cứng
// Ví dụ: partner gọi service hoa hồng để update trạng thái
@Injectable()
export class CommissionServiceCaller {
  constructor(
    @Inject('COMMISSION_SERVICE') private readonly commissionService: CommissionServiceInterface
  ) {}
}
```
#### b) Event nội bộ async (interface/messaging/subscribers/partner-created.handler.ts)
```ts
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';

export class PartnerCreatedEvent {
  constructor(public readonly partnerId: string) {}
}

@EventsHandler(PartnerCreatedEvent)
export class PartnerCreatedHandler implements IEventHandler<PartnerCreatedEvent> {
  async handle(event: PartnerCreatedEvent) {
    // Xử lý sau khi partner tạo mới: gửi thông báo, tích điểm hoa hồng...
  }
}
```

#### c) Đăng ký event qua EventBus (in app.module.ts)
```ts
import { CqrsModule } from '@nestjs/cqrs';
@Module({
  imports: [CqrsModule],
  // ...
})
```

---
## Chuẩn response trả ra và best practice
- Response chuẩn hóa qua DTO output. Không trả raw entity hoặc instance TypeORM.
- **Repository trả về domain entity**, UseCase nhận entity và map sang response DTO qua mapper.
- Luôn mapping output từ domain entity sang response DTO trong use-case.
- Xử lý exception và trả mã lỗi HTTP logic trong controller hoặc ExceptionFilter custom.
- Các module giao tiếp sync qua injection interface, async qua EventBus/EventPublisher.
- **Data flow**: Controller → UseCase (tạo entity) → Repository (trả entity) → UseCase → Mapper (entity → DTO) → Controller → Response

**Ví dụ response chuẩn:**
```json
{
  "id": "abc123",
  "name": "Đối tác A",
  "status": "active",
  "type": "vendor"
}
```

---

## Giao tiếp giữa các module
- Cùng process: inject service/interface (ví dụ PartnerService gọi tới CommissionService qua interface token)
- Qua EventBus (Nest CQRS): subscribe handler (event nội bộ, decoupling tốt hơn)
- Khi chuyển thành microservice: giao tiếp thông qua message broker (RabbitMQ, Kafka, Redis, ...)
- Đảm bảo không import chéo layer (presentation <-> domain <-> infra)

**Ví dụ mô tả flow tổng quát:**
1. Controller nhận request từ client
2. Gọi use-case thực thi nghiệp vụ, mapping entity sang DTO chuẩn
3. Use-case emit event, các handler module khác xử lý async hoặc sync
4. Kết quả và lỗi logic được trả về dạng JSON chuẩn hóa DTO

---

Bạn có thể copy-paste từng đoạn này vào các file thực tế, mỗi phần đều có chú thích chuẩn Clean Architecture và DDD.