import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import GlobalKindnessCounter from '../components/GlobalKindnessCounter'

// Mock Supabase
vi.mock('../supabaseClient', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn((columns, options) => {
        if (options?.count === 'exact' && options?.head) {
          return Promise.resolve({ count: 42, error: null })
        }
        return { eq: vi.fn(() => ({ head: vi.fn(() => Promise.resolve({ count: 42, error: null })) })) }
      })
    })),
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
    })),
    removeChannel: vi.fn(),
  }
}))

describe('GlobalKindnessCounter', () => {
  it('renders the global kindness count', async () => {
    render(<GlobalKindnessCounter />)
    
    // Wait for the count to load
    expect(await screen.findByText('42 links and growing! ✨')).toBeInTheDocument()
  })

  it('displays the correct title', async () => {
    render(<GlobalKindnessCounter />)
    
    expect(await screen.findByText('🌍 Global Kindness Chain')).toBeInTheDocument()
  })
})