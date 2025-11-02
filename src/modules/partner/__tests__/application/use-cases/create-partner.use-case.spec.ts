import { Test, TestingModule } from '@nestjs/testing'
import { CreatePartnerUseCase } from '../../../application/use-cases/create-partner.use-case'
import { PARTNER_REPOSITORY } from '../../../domain/repositories/partner-repository'
import type { PartnerRepository } from '../../../domain/repositories/partner-repository'
import { Partner } from '../../../domain/entities/partner.entity'
import { CreatePartnerDto } from '../../../application/dto/create-partner.dto'

describe('CreatePartnerUseCase', () => {
  let useCase: CreatePartnerUseCase
  let mockRepository: jest.Mocked<PartnerRepository>

  beforeEach(async () => {
    // Create mock repository - Don't import TypeOrmPartnerRepository
    mockRepository = {
      save: jest.fn(),
      findById: jest.fn(),
    } as jest.Mocked<PartnerRepository>

    // Test module only has use-case and mock repository
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreatePartnerUseCase,
        {
          provide: PARTNER_REPOSITORY,
          useValue: mockRepository, // Mock object, not real implementation
        },
      ],
    }).compile()

    useCase = module.get<CreatePartnerUseCase>(CreatePartnerUseCase)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('execute', () => {
    it('should create partner successfully with vendor type', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Vendor A',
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

      // Verify repository được gọi với entity đúng
      const savedCall = mockRepository.save.mock.calls[0][0]
      expect(savedCall).toBeInstanceOf(Partner)
      expect(savedCall.name).toBe(dto.name)
      expect(savedCall.status).toBe('active')
      expect(savedCall.type).toBe(dto.type)
      expect(savedCall.id).toBeDefined() // UUID được generate

      // Verify response DTO
      expect(result.id).toBe(savedPartner.id)
      expect(result.name).toBe(dto.name)
      expect(result.status).toBe('active')
      expect(result.type).toBe(dto.type)
    })

    it('should create partner successfully with dealer type', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Dealer B',
        type: 'dealer',
      }

      const savedPartner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440001',
        name: dto.name,
        status: 'active',
        type: dto.type,
      })

      mockRepository.save.mockResolvedValue(savedPartner)

      // Act
      const result = await useCase.execute(dto)

      // Assert
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
      expect(result.type).toBe('dealer')
      expect(result.status).toBe('active')
    })

    it('should create partner successfully with distributor type', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Distributor C',
        type: 'distributor',
      }

      const savedPartner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440002',
        name: dto.name,
        status: 'active',
        type: dto.type,
      })

      mockRepository.save.mockResolvedValue(savedPartner)

      // Act
      const result = await useCase.execute(dto)

      // Assert
      expect(result.type).toBe('distributor')
      expect(result.status).toBe('active')
    })

    it('should always set status to active when creating new partner', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Test',
        type: 'vendor',
      }

      const savedPartner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440003',
        name: dto.name,
        status: 'active',
        type: dto.type,
      })

      mockRepository.save.mockResolvedValue(savedPartner)

      // Act
      const result = await useCase.execute(dto)

      // Assert
      const savedCall = mockRepository.save.mock.calls[0][0]
      expect(savedCall.status).toBe('active')
      expect(result.status).toBe('active')
    })

    it('should generate unique UUID for each partner', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Test',
        type: 'vendor',
      }

      const savedPartner1 = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440004',
        name: dto.name,
        status: 'active',
        type: dto.type,
      })

      const savedPartner2 = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440005',
        name: dto.name,
        status: 'active',
        type: dto.type,
      })

      mockRepository.save
        .mockResolvedValueOnce(savedPartner1)
        .mockResolvedValueOnce(savedPartner2)

      // Act
      const result1 = await useCase.execute(dto)
      const result2 = await useCase.execute(dto)

      // Assert
      expect(result1.id).not.toBe(result2.id)
      expect(mockRepository.save).toHaveBeenCalledTimes(2)

      // Verify UUIDs are different
      const savedCall1 = mockRepository.save.mock.calls[0][0]
      const savedCall2 = mockRepository.save.mock.calls[1][0]
      expect(savedCall1.id).not.toBe(savedCall2.id)
    })

    it('should propagate repository errors', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Test',
        type: 'vendor',
      }

      const error = new Error('Database connection failed')
      mockRepository.save.mockRejectedValue(error)

      // Act & Assert
      await expect(useCase.execute(dto)).rejects.toThrow('Database connection failed')
      expect(mockRepository.save).toHaveBeenCalledTimes(1)
    })

    it('should handle empty name (domain validation)', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: '',
        type: 'vendor',
      }

      // Act & Assert
      // Domain entity sẽ throw error khi name empty
      await expect(useCase.execute(dto)).rejects.toThrow('Name is required')
      expect(mockRepository.save).not.toHaveBeenCalled()
    })

    it('should map domain entity to response DTO correctly', async () => {
      // Arrange
      const dto: CreatePartnerDto = {
        name: 'Đối tác Test Mapping',
        type: 'vendor',
      }

      const savedPartner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440006',
        name: dto.name,
        status: 'active',
        type: dto.type,
      })

      mockRepository.save.mockResolvedValue(savedPartner)

      // Act
      const result = await useCase.execute(dto)

      // Assert - Verify mapper được gọi và map đúng
      expect(result).toEqual({
        id: savedPartner.id,
        name: savedPartner.name,
        status: savedPartner.status,
        type: savedPartner.type,
      })
    })
  })
})

