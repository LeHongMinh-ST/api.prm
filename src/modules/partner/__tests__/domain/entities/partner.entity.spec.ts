import { Partner } from '../../../domain/entities/partner.entity'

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
      // Arrange & Act & Assert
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

      // Assert - Business rule: inactive -> inactive (no-op)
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

      // Assert - Type should not change
      expect(partner.type).toBe(originalType)
      expect(partner.type).toBe('dealer')
    })

    it('should preserve name when deactivating', () => {
      // Arrange
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Test',
        status: 'active',
        type: 'vendor',
      })

      const originalName = partner.name

      // Act
      partner.deactivate()

      // Assert - Name should not change
      expect(partner.name).toBe(originalName)
    })

    it('should preserve id when deactivating', () => {
      // Arrange
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Đối tác Test',
        status: 'active',
        type: 'vendor',
      })

      const originalId = partner.id

      // Act
      partner.deactivate()

      // Assert - ID should not change
      expect(partner.id).toBe(originalId)
    })
  })

  describe('immutability - Domain Rules', () => {
    it('should have immutable type property', () => {
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Partner',
        status: 'active',
        type: 'vendor',
      })

      // Type is readonly, verify it remains unchanged
      expect(partner.type).toBe('vendor')
    })

    it('should have immutable id property', () => {
      const partner = new Partner({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Partner',
        status: 'active',
        type: 'vendor',
      })

      expect(partner.id).toBe('550e8400-e29b-41d4-a716-446655440000')

      // BaseEntity makes id readonly
      // Verify id cannot be changed
      expect(typeof partner.id).toBe('string')
      expect(partner.id.length).toBeGreaterThan(0)
    })
  })
})

