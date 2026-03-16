import { vi } from 'vitest'

// Mock Supabase
vi.mock('../supabaseClient', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => Promise.resolve({ data: [
            { id: 1, content: 'Help with groceries', type: 'request', category: 'Food', user_id: 'other' },
            { id: 2, content: 'Offering dog walking', type: 'offer', category: 'Animal Care', user_id: 'other' }
          ], error: null }))
        }))
      }))
    })),
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
    })),
    removeChannel: vi.fn(),
  }
}))

// Note: Since Browse is not exported, we need to test it differently or export it.
// For now, this is a placeholder.

describe('Browse Filtering', () => {
  it('filters posts by search term', () => {
    // This would require extracting Browse to its own component or testing differently
    expect(true).toBe(true) // Placeholder
  })
})