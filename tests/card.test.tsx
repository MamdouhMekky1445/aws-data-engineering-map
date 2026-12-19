import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CloudEquivalents } from '../src/components/card/CloudEquivalents';
import { FeedbackBox } from '../src/components/card/FeedbackBox';
import {
  alreadySent,
  hasContent,
  normalize,
  submitFeedback,
  COMMENT_MAX,
} from '../src/lib/feedback';

describe('Similar in other clouds', () => {
  it('links each equivalent to its official docs in a new tab', () => {
    render(
      <CloudEquivalents
        equivalents={{
          azure: {
            name: 'Azure Blob Storage',
            url: 'https://learn.microsoft.com/en-us/azure/storage/blobs/',
          },
          gcp: { name: 'Cloud Storage', url: 'https://docs.cloud.google.com/storage/docs' },
        }}
      />,
    );
    const azure = screen.getByRole('link', {
      name: /Azure Blob Storage: open the Microsoft Azure documentation/,
    });
    expect(azure).toHaveAttribute('href', 'https://learn.microsoft.com/en-us/azure/storage/blobs/');
    expect(azure).toHaveAttribute('target', '_blank');
    expect(azure).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows a dash when there is no close equivalent', () => {
    render(<CloudEquivalents equivalents={{ gcp: { name: 'BigLake' } }} />);
    expect(screen.getByLabelText('No close equivalent')).toHaveTextContent('—');
    expect(screen.getByText('BigLake')).toBeInTheDocument();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});

describe('feedback rules', () => {
  const base = {
    targetId: 's3',
    vote: null,
    love: false,
    comment: '',
    lang: 'en' as const,
    website: '',
  };
  it('needs a vote, a love or a comment', () => {
    expect(hasContent(base)).toBe(false);
    expect(hasContent({ ...base, love: true })).toBe(true);
    expect(hasContent({ ...base, comment: '   ' })).toBe(false);
  });
  it('trims and caps comments at 500 characters', () => {
    expect(normalize({ ...base, comment: `  ${'x'.repeat(600)} ` }).comment).toHaveLength(
      COMMENT_MAX,
    );
  });
  it('quietly ignores robots that fill the hidden field', async () => {
    expect(await submitFeedback({ ...base, vote: 'yes', website: 'spam.example' })).toBe('ignored');
  });
});

describe('feedback box', () => {
  it('sends, thanks the visitor and remembers it on this browser', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<FeedbackBox targetId="s3" />);
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Yes' }));
    await user.click(screen.getByRole('button', { name: 'Love it' }));
    expect(screen.getByRole('button', { name: 'Love it' })).toHaveAttribute('aria-pressed', 'true');
    await user.type(screen.getByRole('textbox', { name: 'Comment (optional)' }), 'Great summary');
    expect(screen.getByText('487 characters left')).toBeInTheDocument();
    await user.click(send);

    expect(await screen.findByRole('status')).toHaveTextContent('Thanks for your feedback!');
    expect(alreadySent('s3')).toBe(true);

    // Come back later: the buttons stay hidden for this service.
    unmount();
    render(<FeedbackBox targetId="s3" />);
    expect(screen.queryByRole('button', { name: 'Yes' })).toBeNull();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('keeps the honeypot out of reach of keyboard and screen-reader users', () => {
    render(<FeedbackBox targetId="ebs" />);
    const trap = document.querySelector('input[name="website"]')!;
    expect(trap).toHaveAttribute('tabindex', '-1');
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe('AWS docs link', () => {
  it('links the service to its official AWS documentation', async () => {
    const { RegionSection } = await import('../src/components/map/RegionSection');
    const { categories, servicesIn } = await import('../src/lib/data');
    render(<RegionSection category={categories[0]} services={servicesIn('storage')} />);
    const link = screen.getByRole('link', {
      name: 'Amazon S3: open the AWS documentation (new tab)',
    });
    expect(link).toHaveAttribute('href', 'https://docs.aws.amazon.com/s3/');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
