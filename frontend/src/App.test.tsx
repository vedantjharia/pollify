import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('Pollify App', () => {
  it('renders the landing page headline', () => {
    render(<App />);
    expect(screen.getByText(/Create, Share, and Analyze Polls/i)).toBeInTheDocument();
  });
});
