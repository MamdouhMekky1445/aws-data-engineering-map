import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Home } from '../src/pages/Home';

describe('Home page with all regions', () => {
  it('renders a section for each of the 12 regions, in order', () => {
    render(<Home />);
    const titles = screen
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent)
      .filter((t) => t !== 'More regions');
    expect(titles).toHaveLength(12);
    expect(titles[0]).toBe('Storage');
    expect(titles[11]).toBe('Cost & Other');
  });

  it('shows the 86-service total in the top bar', () => {
    render(<Home />);
    const bar = screen.getByRole('banner');
    expect(within(bar).getByRole('progressbar')).toHaveAttribute('aria-valuemax', '86');
  });

  it('links each "More regions" card to its region map', () => {
    render(<Home />);
    const more = screen.getByRole('heading', { name: 'More regions' }).closest('section')!;
    const links = within(more).getAllByRole('link');
    expect(links).toHaveLength(10);
    expect(links[0]).toHaveAttribute('href', '#migration');
    expect(links[0]).toHaveAccessibleName(/0 of 8 services unlocked/);
  });

  it('shows the "first post coming soon" panel for a region with nothing published', () => {
    render(<Home />);
    const analytics = document.getElementById('analytics')!;
    expect(
      within(analytics).getByRole('heading', { name: 'First post coming soon' }),
    ).toBeInTheDocument();
    expect(within(analytics).getByText(/13 services to explore/)).toBeInTheDocument();
    expect(
      within(analytics).getByRole('link', { name: 'Explore Storage instead →' }),
    ).toHaveAttribute('href', '#storage');
  });

  it('does not suggest a region to itself', () => {
    render(<Home />);
    const storage = document.getElementById('storage')!;
    expect(within(storage).queryByText(/instead →/)).toBeNull();
  });
});
