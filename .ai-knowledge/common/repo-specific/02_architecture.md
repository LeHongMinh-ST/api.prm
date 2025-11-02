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
          __tests__/        # Test files - tách biệt khỏi source code
            domain/
              entities/
                partner.entity.spec.ts
            application/
              use-cases/
                create-partner.use-case.spec.ts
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

## Testing Strategy

### Nguyên tắc Testing
- **Unit Tests cho Domain**: Test pure domain logic, không phụ thuộc infrastructure
- **Unit Tests cho Use Cases**: Test với mock repository interface, không phụ thuộc infrastructure layer
- **Integration Tests cho Infrastructure**: Test repository với database thực hoặc in-memory
- **E2E Tests**: Test toàn bộ flow từ controller đến database

### Cấu trúc Test Files

Test files được đặt trong thư mục `__tests__` trong mỗi module, tách biệt khỏi source code:

```
modules/
  partner/
    domain/
      entities/
        partner.entity.ts        # Source code
    application/
      use-cases/
        create-partner.use-case.ts  # Source code
    __tests__/                   # Test files
      domain/
        entities/
          partner.entity.spec.ts
      application/
        use-cases/
          create-partner.use-case.spec.ts
```

**Lợi ích:**
- ✅ Tách biệt source code và test code
- ✅ Dễ quản lý và tìm test files
- ✅ Source code sạch, không có test files lẫn vào
- ✅ Dễ exclude test files khỏi build/production

### Test Use Case (Isolated - Không phụ thuộc Infrastructure)

Use case test nên **hoàn toàn độc lập** với infrastructure layer bằng cách mock repository interface:

```ts
// __tests__/application/use-cases/create-partner.use-case.spec.ts
import { Test, TestingModule } from '@nestjs/testing'
import { CreatePartnerUseCase } from './create-partner.use-case'
import { PARTNER_REPOSITORY } from '../../domain/repositories/partner-repository'
import type { PartnerRepository } from '../../domain/repositories/partner-repository'
import { Partner } from '../../domain/entities/partner.entity'
import { CreatePartnerDto } from '../dto/create-partner.dto'

// ✅ QUAN TRỌNG: KHÔNG import TypeOrmPartnerRepository
// ❌ import { TypeOrmPartnerRepository } from '../../../infrastructure/...'  // SAI!

describe('CreatePartnerUseCase', () => {
  let useCase: CreatePartnerUseCase
  let mockRepository: jest.Mocked<PartnerRepository>

  beforeEach(async () => {
    // Tạo mock object implement interface, không phải real implementation
    mockRepository = {
      save: jest.fn(),
      findById: jest.fn(),
    } as jest.Mocked<PartnerRepository>

    // Test module chỉ có use-case và mock repository
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreatePartnerUseCase,
        {
          provide: PARTNER_REPOSITORY,
          useValue: mockRepository, // Mock object, không phải TypeOrmPartnerRepository
        },
      ],
    }).compile()

    useCase = module.get<CreatePartnerUseCase>(CreatePartnerUseCase)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('execute', () => {
    it('should create partner successfully', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Test',
        type: 'vendor',
      }

      const savedPartner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: dto.name,
        status: 'active',
        type: dto.type,
      })

      mockRepository.save.mockResolvedValue(savedPartner)

      // Act
      const result = await useCase.execute(dto)

      // Assert
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
      
      // Verify entity được tạo đúng business logic
      const savedCall = mockRepository.save.mock.calls[0][0]
      expect(savedCall).toBeInstanceOf(Partner)
      expect(savedCall.name).toBe(dto.name)
      expect(savedCall.status).toBe('active') // Business rule: luôn active khi tạo mới
      expect(savedCall.id).toBeDefined() // UUID được generate

      // Verify response DTO
      expect(result.id).toBe(savedPartner.id)
      expect(result.status).toBe('active')
    })

    it('should propagate repository errors', async () => {
      const dto: CreatePartnerDto = { name: 'Test', type: 'vendor' }
      const error = new Error('Database connection failed')
      mockRepository.save.mockRejectedValue(error)

      await expect(useCase.execute(dto)).rejects.toThrow('Database connection failed')
    })
  })
})
```

**Lợi ích:**
- ✅ Test isolated - không phụ thuộc database
- ✅ Test nhanh - chạy trong memory
- ✅ Test business logic thuần túy
- ✅ Dễ test error cases
- ✅ Tuân thủ Clean Architecture - không import infrastructure

### Test Domain Entity (Pure Unit Test)

Domain test phải **hoàn toàn pure** - không import từ application/infrastructure/interface:

```ts
// __tests__/domain/entities/partner.entity.spec.ts
import { Partner } from '../../../domain/entities/partner.entity'

// ✅ QUAN TRỌNG: Chỉ import domain, KHÔNG import infrastructure/application
// ❌ import { PartnerRepository } from '../repositories/partner-repository'  // SAI!
// ❌ import { CreatePartnerDto } from '../../application/dto/create-partner.dto'  // SAI!

describe('Partner Entity - Domain Logic', () => {
  describe('constructor', () => {
    it('should create partner with valid data', () => {
      // Arrange & Act
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác A',
        status: 'active',
        type: 'vendor',
      })

      // Assert
      expect(partner.id).toBe('550e8400-e29b-41d4-a716-446655440000')
      expect(partner.name).toBe('Đối tác A')
      expect(partner.status).toBe('active')
      expect(partner.type).toBe('vendor')
    })

    it('should throw error when name is empty', () => {
      // Arrange & Act & Assert - Business rule validation
      expect(() => {
        new Partner({
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: '',
          status: 'active',
          type: 'vendor',
        })
      }).toThrow('Name is required')
    })

    it('should accept all valid partner types', () => {
      const types: Array<'dealer' | 'vendor' | 'distributor'> = ['dealer', 'vendor', 'distributor']

      types.forEach((type) => {
        const partner = new Partner({
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Test Partner',
          status: 'active',
          type,
        })

        expect(partner.type).toBe(type)
      })
    })

    it('should accept all valid partner statuses', () => {
      const statuses: Array<'active' | 'inactive' | 'terminated'> = ['active', 'inactive', 'terminated']

      statuses.forEach((status) => {
        const partner = new Partner({
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Test Partner',
          status,
          type: 'vendor',
        })

        expect(partner.status).toBe(status)
      })
    })
  })

  describe('deactivate - Business Logic', () => {
    it('should set status to inactive when deactivating active partner', () => {
      // Arrange
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Active',
        status: 'active',
        type: 'vendor',
      })

      // Act
      partner.deactivate()

      // Assert - Business rule: active -> inactive
      expect(partner.status).toBe('inactive')
    })

    it('should set status to inactive when deactivating inactive partner (idempotent)', () => {
      // Arrange
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Inactive',
        status: 'inactive',
        type: 'vendor',
      })

      // Act
      partner.deactivate()

      // Assert - Business rule: inactive -> inactive (no-op, idempotent)
      expect(partner.status).toBe('inactive')
    })

    it('should not change status when partner is terminated', () => {
      // Arrange
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Terminated',
        status: 'terminated',
        type: 'vendor',
      })

      const originalStatus = partner.status

      // Act
      partner.deactivate()

      // Assert - Business rule: terminated cannot be deactivated
      expect(partner.status).toBe(originalStatus)
      expect(partner.status).toBe('terminated')
    })

    it('should preserve type when deactivating', () => {
      // Arrange
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Test',
        status: 'active',
        type: 'dealer',
      })

      const originalType = partner.type

      // Act
      partner.deactivate()

      // Assert - Type should not change (immutability)
      expect(partner.type).toBe(originalType)
      expect(partner.type).toBe('dealer')
    })

    it('should preserve name and id when deactivating', () => {
      // Arrange
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Test',
        status: 'active',
        type: 'vendor',
      })

      const originalName = partner.name
      const originalId = partner.id

      // Act
      partner.deactivate()

      // Assert - Name and ID should not change
      expect(partner.name).toBe(originalName)
      expect(partner.id).toBe(originalId)
    })
  })
})
```

**Đặc điểm Domain Test:**
- ✅ **Pure** - Không import từ application/infrastructure/interface
- ✅ **Isolated** - Không phụ thuộc database, HTTP, framework
- ✅ **Fast** - Chạy trong memory, cực nhanh
- ✅ **Focus on Business Rules** - Test logic nghiệp vụ, không test implementation details
- ✅ **100% Coverage Goal** - Domain logic phải được test đầy đủ

**Test các loại Business Rules:**
1. **Validation Rules**: Constructor validation (name required)
2. **State Transition Rules**: deactivate() logic (active → inactive, terminated không đổi)
3. **Immutability Rules**: Type, ID không thay đổi
4. **Idempotency**: Gọi deactivate() nhiều lần có cùng kết quả

### Test Infrastructure Repository (Integration Test)

```ts
// infrastructure/persistence/typeorm/partner.repository.spec.ts
import { Test, TestingModule } from '@nestjs/testing'
import { TypeOrmModule } from '@nestjs/typeorm'
import { DataSource } from 'typeorm'
import { TypeOrmPartnerRepository } from './partner.repository'
import { PartnerOrmEntity } from './partner.orm-entity'
import { Partner } from '../../../domain/entities/partner.entity'

describe('TypeOrmPartnerRepository', () => {
  let repository: TypeOrmPartnerRepository
  let dataSource: DataSource
  let module: TestingModule

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.TEST_DB_HOST || 'localhost',
          port: Number(process.env.TEST_DB_PORT ?? 5432),
          username: process.env.TEST_DB_USER || 'postgres',
          password: process.env.TEST_DB_PASS || 'postgres',
          database: process.env.TEST_DB_NAME || 'prm_test',
          entities: [PartnerOrmEntity],
          synchronize: true, // Chỉ dùng trong test
          dropSchema: true,
        }),
        TypeOrmModule.forFeature([PartnerOrmEntity]),
      ],
      providers: [TypeOrmPartnerRepository],
    }).compile()

    repository = module.get<TypeOrmPartnerRepository>(TypeOrmPartnerRepository)
    dataSource = module.get<DataSource>(DataSource)
  })

  afterEach(async () => {
    await dataSource.query('TRUNCATE TABLE partners CASCADE')
  })

  afterAll(async () => {
    await dataSource.destroy()
    await module.close()
  })

  describe('save', () => {
    it('should save partner to database', async () => {
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Test',
        status: 'active',
        type: 'vendor'
      })

      const saved = await repository.save(partner)

      expect(saved.id).toBe(partner.id)
      
      // Verify in database
      const found = await dataSource
        .getRepository(PartnerOrmEntity)
        .findOne({ where: { id: partner.id } })
      
      expect(found).toBeDefined()
      expect(found?.name).toBe('Đối tác Test')
    })
  })
})
```

### Test Pyramid

```
        /\
       /  \  E2E Tests (few) - Test toàn bộ hệ thống
      /----\
     /      \  Integration Tests (some) - Test với database
    /--------\
   /          \  Unit Tests (many) - Test domain & use-case với mock
  /------------\
```

**Coverage Goals:**
- Domain Layer: 100% coverage
- Application Layer (Use Cases): 80%+ coverage
- Infrastructure Layer: 80%+ coverage

### Best Practices

1. **Test Isolation**: Mỗi test độc lập, không phụ thuộc test khác
2. **Domain Test = Pure Unit Test**: Domain test KHÔNG import từ application/infrastructure/interface
3. **Use Case Test với Mock Interface**: Mock repository interface, không mock concrete implementation
4. **Arrange-Act-Assert Pattern**: Tổ chức test code rõ ràng
5. **Test Business Logic, không test Code**: Focus vào test business rules, không test implementation details
6. **Test Error Cases**: Test cả success và error scenarios
7. **Fast Unit Tests**: Unit tests phải chạy nhanh (< 1s cho toàn bộ)
8. **100% Domain Coverage**: Domain logic phải được test đầy đủ (100% coverage goal)

**Quy tắc Import trong Test:**

| Layer | Được phép import | KHÔNG được import |
|-------|------------------|-------------------|
| **Domain Test** | Chỉ domain layer (entities, types, value-objects) | Application, Infrastructure, Interface |
| **Use Case Test** | Domain + Application + Mock interfaces | Concrete infrastructure implementations |
| **Infrastructure Test** | Tất cả layers (integration test) | - |

---

Bạn có thể copy-paste từng đoạn này vào các file thực tế, mỗi phần đều có chú thích chuẩn Clean Architecture và DDD.