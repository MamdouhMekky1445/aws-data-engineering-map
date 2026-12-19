import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegionSection } from '../src/components/map/RegionSection';
import { categories, servicesIn } from '../src/lib/data';

// Vitest runs in dev mode, so S3 and EBS come from the dev fixtures as published.
const storage = categories.find((c) => c.id === 'storage')!;

function setup() {
  render(<RegionSection category={storage} services={servicesIn('storage')} />);
  return userEvent.setup();
}

describe('Storage region', () => {
  it('shows progress computed from the data', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Storage' })).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar')[0]).toHaveAttribute('aria-valuenow', '2');
  });

  it('opens the first published service card by default and switches on click', async () => {
    const user = setup();
    expect(screen.getByRole('heading', { name: 'Amazon S3' })).toBeInTheDocument();
    const [ebsPin] = screen.getAllByRole('button', { name: 'Amazon EBS, Open card' });
    await user.click(ebsPin);
    expect(screen.getByRole('heading', { name: 'Amazon EBS' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Read the full post on LinkedIn/ })).toHaveAttribute(
      'target',
      '_blank',
    );
  });

  it('does not open a card for a locked service', async () => {
    const user = setup();
    const [locked] = screen.getAllByRole('button', { name: 'S3 Tables, Coming soon' });
    expect(locked).toHaveAttribute('aria-disabled', 'true');
    await user.click(locked);
    expect(screen.getByRole('heading', { name: 'Amazon S3' })).toBeInTheDocument();
  });

  it('lets keyboard users walk the trail with arrow keys', async () => {
    const user = setup();
    const group = screen.getByRole('group', { name: 'Storage map' });
    const pins = Array.from(group.querySelectorAll('button'));
    expect(pins.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    // The one pin in the Tab order is the map's entry point.
    pins.find((b) => b.tabIndex === 0)!.focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).not.toBe(pins[0]);
    expect(group.contains(document.activeElement)).toBe(true);
  });
});
