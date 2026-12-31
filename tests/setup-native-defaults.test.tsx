import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LockingSection, PageSetupPanel, resolveSampleImageUrl } from '../src';
import { DEFAULT_SETUP_TEXTS } from '../src/texts/setup';
import { createMemoryHost } from './memory-host';
import { renderWithHost } from './render';

// What the React Native library's setup panels did that the web's did not:
// the panels' own platform branches and default wording, with the platform
// said to be iOS (the contract under them stays the web side here).
vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));

describe('LockingSection on React Native', () => {
  it('asks in the panel, not in a dialog: Cancel leaves the pages, Lock pages locks', () => {
    const host = createMemoryHost();
    renderWithHost(<LockingSection host={host} />);
    expect(screen.queryByTestId('lock-pages-confirm')).toBeNull();
    fireEvent.click(screen.getByTestId('lock-pages'));
    expect(screen.queryByRole('dialog')).toBeNull();
    const ask = screen.getByTestId('lock-pages-confirm');
    expect(ask.getAttribute('role')).toBe('alert');
    expect(ask.textContent).toContain('Lock pages?');
    expect(ask.textContent).toContain(
      'The current page breaks and page numbers are frozen.'
    );
    const [cancel, lock] = Array.from(ask.querySelectorAll('button'));
    expect(cancel!.textContent).toBe('Cancel');
    expect(lock!.textContent).toBe('Lock pages');
    fireEvent.click(cancel!);
    expect(screen.queryByTestId('lock-pages-confirm')).toBeNull();
    expect(host.model.productionState().pagesLocked).toBe(false);

    fireEvent.click(screen.getByTestId('lock-pages'));
    fireEvent.click(
      screen.getByTestId('lock-pages-confirm').querySelectorAll('button')[1]!
    );
    expect(host.model.productionState().pagesLocked).toBe(true);
    expect(screen.queryByTestId('lock-pages-confirm')).toBeNull();
    host.dispose();
  });

  it('has no hint on the lock button', () => {
    const host = createMemoryHost();
    renderWithHost(<PageSetupPanel host={host} />);
    // (The web pair sets `title`; the React Native one has no such thing.)
    expect(screen.getByTestId('lock-scenes')).toHaveProperty('disabled', true);
    // Slots: no auto-correction, and no web spell-check attribute.
    const slot = screen.getByTestId('header-left');
    expect(slot.hasAttribute('spellcheck')).toBe(false);
    expect(slot.className).toContain('text-[13px]');
    host.dispose();
  });
});

describe('ProjectStyleSettings on React Native', () => {
  it('puts a sample image under the API base, and words loading with an ellipsis', () => {
    expect(
      resolveSampleImageUrl('/samples/a.png', 'https://api.example.com/v1/')
    ).toBe('https://api.example.com/v1/samples/a.png');
    expect(
      resolveSampleImageUrl('samples/a.png', 'https://api.example.com')
    ).toBe('https://api.example.com/samples/a.png');
    expect(resolveSampleImageUrl('https://cdn.x/a.png', 'https://a.b')).toBe(
      'https://cdn.x/a.png'
    );
    // The web's own resolution, for comparison.
    expect(
      resolveSampleImageUrl(
        '/samples/a.png',
        'https://api.example.com/v1/',
        'web'
      )
    ).toBe('https://api.example.com/samples/a.png');
    expect(DEFAULT_SETUP_TEXTS.projectStyle.loading).toBe('Loading styles…');
  });
});
