import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppLink, BackLink, ButtonLink, IconLink, LinkRow } from './links';

vi.mock('next/navigation', () => ({ usePathname: () => '/clubs/book/members' }));

describe('LinkRow in a list beside the open item', () => {
  it('marks the open item, also on its sub-pages; not one whose address only starts the same', () => {
    render(
      <>
        <LinkRow pane href="/clubs/book" title="Book" />
        <LinkRow pane href="/clubs/boo" title="Boo" />
      </>,
    );
    expect(screen.getByRole('link', { name: 'Book' })).toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Boo' })).not.toHaveAttribute('aria-current');
  });
});

describe('ButtonLink', () => {
  it('marks a file link as a download', () => {
    render(
      <ButtonLink href="/account/data.json" download>
        Download
      </ButtonLink>,
    );
    expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('download');
  });

  it('is a plain link by default', () => {
    render(<ButtonLink href="/library">Library</ButtonLink>);
    expect(screen.getByRole('link', { name: 'Library' })).not.toHaveAttribute('download');
    expect(screen.getByRole('link', { name: 'Library' })).not.toHaveAttribute('target');
  });

  it('opens in a new tab safely and says so', () => {
    render(
      <ButtonLink href="/open-studio/fiddle" newTab>
        Open Studio
      </ButtonLink>,
    );
    const link = screen.getByRole('link', { name: /^Open Studio\s?opens in new tab$/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('AppLink', () => {
  it('opens in a new tab safely and says so', () => {
    render(
      <AppLink href="https://fiddle.example.com" newTab>
        fiddle.example.com
      </AppLink>,
    );
    const link = screen.getByRole('link', { name: /^fiddle\.example\.com\s?opens in new tab$/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('IconLink', () => {
  it('is a link named by its label', () => {
    render(<IconLink href="/notifications" icon="bell" label="Notifications" />);
    expect(screen.getByRole('link', { name: 'Notifications' })).toHaveAttribute('href', '/notifications');
  });
});

describe('BackLink', () => {
  it('says where it goes back to', () => {
    render(<BackLink href="#offers">Offers</BackLink>);
    expect(screen.getByRole('link', { name: 'Back to Offers' })).toHaveAttribute('href', '#offers');
  });
});
