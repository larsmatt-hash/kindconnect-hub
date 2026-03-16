import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import PostForm from '../components/PostForm'

// Mock Supabase
vi.mock('../supabaseClient', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn(() => Promise.resolve({ error: null }))
    }))
  }
}))

const mockSession = {
  user: { id: 'user123' }
}

describe('PostForm', () => {
  it('renders the form correctly', () => {
    render(<PostForm session={mockSession} />)
    
    expect(screen.getByText('What would you like to share?')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /type of post/i })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/helping a neighbor/i)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /category/i })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Zip Code')).toBeInTheDocument()
  })

  it('submits the form successfully', async () => {
    // Mock window.alert
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {})
    
    render(<PostForm session={mockSession} />)
    
    const contentTextarea = screen.getByPlaceholderText(/helping a neighbor/i)
    const submitButton = screen.getByRole('button', { name: /post to community/i })
    
    fireEvent.change(contentTextarea, { target: { value: 'Test post' } })
    fireEvent.click(submitButton)
    
    await waitFor(() => {
      expect(alertMock).toHaveBeenCalledWith('Kindness post is live! ✨')
    })
    
    alertMock.mockRestore()
  })
})