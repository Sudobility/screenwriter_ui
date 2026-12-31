import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  LockingSection,
  PageSetupPanel,
  TITLE_PAGE_FIELDS,
  TitlePagePanel,
} from '../src';
import { createMemoryHost } from './memory-host';
import { renderWithHost } from './render';

const field = (id: string) => screen.getByTestId(id) as HTMLInputElement;
const titleText = (host: ReturnType<typeof createMemoryHost>, f: string) =>
  (host.model.titlePage().fields as Record<string, { text?: string }>)[f]
    ?.text ?? '';
const enableSceneNumbers = (host: ReturnType<typeof createMemoryHost>) =>
  act(() => {
    host.execute([
      { id: 'template.setSceneNumbering', params: { mode: 'both' } },
    ]);
  });

describe('TitlePagePanel', () => {
  it('renders every field with its label, placeholder and web test id', () => {
    const host = createMemoryHost();
    renderWithHost(<TitlePagePanel host={host} />);
    expect(screen.getByTestId('title-page-panel')).toBeTruthy();
    for (const { field: f } of TITLE_PAGE_FIELDS)
      expect(screen.getByTestId(`title-${f}`)).toBeTruthy();
    expect(screen.getByText('Written by')).toBeTruthy();
    expect(field('title-author').placeholder).toBe('Author name(s)');
    expect(field('title-contact').tagName).toBe('TEXTAREA');
    expect(field('title-notes').tagName).toBe('TEXTAREA');
    expect(field('title-title').tagName).toBe('INPUT');
    // As the web library drew them: each field in its label, three rows for an area.
    const label = field('title-title').closest('label')!;
    expect(label.textContent).toBe('Title');
    expect(field('title-title').className).toContain('w-full');
    expect(field('title-title').className).toContain('text-sm');
    expect((field('title-notes') as unknown as HTMLTextAreaElement).rows).toBe(
      3
    );
    expect(field('title-title').getAttribute('autocorrect')).toBe('off');
    // Names and dates are not spell-checked; the rest is.
    expect(field('title-author').getAttribute('spellcheck')).toBe('false');
    expect(field('title-title').getAttribute('spellcheck')).toBe('true');
  });

  it('writes each edit to the document with title.setField', () => {
    const host = createMemoryHost();
    renderWithHost(<TitlePagePanel host={host} />);
    fireEvent.change(field('title-title'), {
      target: { value: 'The Night Train' },
    });
    fireEvent.change(field('title-contact'), {
      target: { value: 'jane@example.com\n555-0100' },
    });
    expect(titleText(host, 'title')).toBe('The Night Train');
    expect(titleText(host, 'contact')).toBe('jane@example.com\n555-0100');
    expect(field('title-title').value).toBe('The Night Train');
  });

  it('shows a remote change, except in the field being typed in', () => {
    const host = createMemoryHost();
    renderWithHost(<TitlePagePanel host={host} />);
    const set = (f: string, text: string) =>
      act(() => {
        host.execute([{ id: 'title.setField', params: { field: f, text } }]);
      });
    set('author', 'Jane Writer');
    expect(field('title-author').value).toBe('Jane Writer');

    fireEvent.focus(field('title-author'));
    set('author', 'Someone Else');
    set('copyright', '(c) 2026');
    expect(field('title-author').value).toBe('Jane Writer');
    expect(field('title-copyright').value).toBe('(c) 2026');

    fireEvent.blur(field('title-author'));
    set('notes', 'x');
    expect(field('title-author').value).toBe('Someone Else');
  });

  it('takes its texts from the host', () => {
    renderWithHost(<TitlePagePanel host={createMemoryHost()} />, {
      texts: { titlePage: { author: 'Écrit par', authorHint: 'Auteur' } },
    });
    expect(screen.getByText('Écrit par')).toBeTruthy();
    expect(field('title-author').placeholder).toBe('Auteur');
    expect(field('title-author').getAttribute('aria-label')).toBe('Écrit par');
  });
});

describe('PageSetupPanel', () => {
  it('renders the sections and keeps every web test id', () => {
    renderWithHost(<PageSetupPanel host={createMemoryHost()} />);
    for (const id of [
      'page-setup-panel',
      'page-number-position',
      'header-first-page',
      'header-left',
      'header-center',
      'header-right',
      'footer-left',
      'footer-center',
      'footer-right',
      'footer-first-page',
      'token-help',
      'scene-number-mode',
      'locking-section',
      'continueds-more',
      'continueds-scene-bottom',
      'continueds-scene-top',
      'continueds-scene-numbered',
    ])
      expect(screen.getByTestId(id)).toBeTruthy();
    // As the web library drew them: a slot in its label, not spell-checked.
    const slot = field('header-left');
    expect(slot.closest('label')?.textContent).toBe('Left');
    expect(slot.getAttribute('spellcheck')).toBe('false');
    expect(slot.getAttribute('autocorrect')).toBe('off');
    expect(field('header-first-page').type).toBe('checkbox');
    for (const heading of [
      'Page numbers',
      'Header text',
      'Footer text',
      'Scene numbers',
      'Locking',
      'Continueds',
    ])
      expect(screen.getByText(heading)).toBeTruthy();
  });

  it('edits a footer slot through template.setHeaderFooter and enables the footer', () => {
    const host = createMemoryHost();
    renderWithHost(<PageSetupPanel host={host} />);
    fireEvent.change(field('footer-center'), {
      target: { value: '{title} - {page}' },
    });
    expect(host.model.template().footer.center).toBe('{title} - {page}');
    expect(host.model.template().footer.enabled).toBe(true);
    expect(field('footer-center').value).toBe('{title} - {page}');
    fireEvent.change(field('footer-center'), { target: { value: '' } });
    expect(host.model.template().footer.enabled).toBe(false);
  });

  it('toggles the first-page check boxes (the header one is inverted)', () => {
    const host = createMemoryHost();
    renderWithHost(<PageSetupPanel host={host} />);
    const header = field('header-first-page');
    const before = host.model.template().header.showOnFirstPage;
    expect(header.checked).toBe(!before);
    fireEvent.click(header);
    expect(host.model.template().header.showOnFirstPage).toBe(!before);
    expect(field('header-first-page').checked).toBe(before);

    const footer = field('footer-first-page');
    const footerBefore = host.model.template().footer.showOnFirstPage;
    fireEvent.click(footer);
    expect(host.model.template().footer.showOnFirstPage).toBe(!footerBefore);
  });

  it('sets the continueds, and numbering them needs the top one', () => {
    const host = createMemoryHost();
    renderWithHost(<PageSetupPanel host={host} />);
    const pg = () => host.model.template().pagination;
    const more = pg().dialogue.moreAtBottom && pg().dialogue.contAtTop;
    fireEvent.click(field('continueds-more'));
    expect(pg().dialogue.moreAtBottom).toBe(!more);
    expect(pg().dialogue.contAtTop).toBe(!more);

    if (pg().sceneContinueds.top)
      fireEvent.click(field('continueds-scene-top'));
    expect(pg().sceneContinueds.top).toBe(false);
    expect(field('continueds-scene-numbered').disabled).toBe(true);
    fireEvent.click(field('continueds-scene-top'));
    expect(pg().sceneContinueds.top).toBe(true);
    expect(field('continueds-scene-numbered').disabled).toBe(false);
    const numbered = pg().sceneContinueds.numbered;
    fireEvent.click(field('continueds-scene-numbered'));
    expect(pg().sceneContinueds.numbered).toBe(!numbered);

    const bottom = pg().sceneContinueds.bottom;
    fireEvent.click(field('continueds-scene-bottom'));
    expect(pg().sceneContinueds.bottom).toBe(!bottom);
  });

  it('keeps the token list mounted and opens it on a press', () => {
    renderWithHost(<PageSetupPanel host={createMemoryHost()} />);
    // The browser's own disclosure: the list is in the page while folded.
    const list = screen.getByTestId('token-help');
    expect(list.tagName).toBe('UL');
    const details = list.closest('details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    // The contract's `Disclosure`: the test id is on the text in the summary.
    const summary = screen.getByTestId('token-help-toggle').closest('summary')!;
    expect(details.firstElementChild).toBe(summary);
    expect(summary.className).toContain('cursor-pointer');
    expect(summary.textContent).toBe(
      'Tokens you can use in header and footer text'
    );
    const token = within(list).getByText('{scene.heading}');
    expect(token.tagName).toBe('CODE');
    expect(token.closest('li')?.textContent).toBe(
      '{scene.heading}current scene'
    );
    expect(list.querySelectorAll('li')).toHaveLength(7);
  });

  it('picks with chips where the platform has no menu', async () => {
    // `ChipSelect` draws chips on React Native; force them here to press one.
    vi.resetModules();
    vi.doMock('@sudobility/ui', async importOriginal => ({
      ...(await importOriginal<typeof import('@sudobility/ui')>()),
      UI_PLATFORM: 'ios',
    }));
    const { PageSetupPanel: Panel, ScreenwriterUiProvider } =
      await import('../src');
    const { render } = await import('@testing-library/react');
    const host = createMemoryHost();
    render(
      <ScreenwriterUiProvider>
        <Panel host={host} />
      </ScreenwriterUiProvider>
    );
    fireEvent.click(screen.getByTestId('page-number-position-center'));
    expect(host.model.template().header.center).toContain('{page}');
    expect(host.model.template().header.right).not.toContain('{page}');
    fireEvent.click(screen.getByTestId('page-number-position-none'));
    const h = host.model.template().header;
    expect([h.left, h.center, h.right].join('')).not.toContain('{page}');

    expect(screen.getByTestId('lock-scenes')).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByTestId('scene-number-mode-both'));
    expect(screen.getByTestId('lock-scenes')).toHaveProperty('disabled', false);
    vi.doUnmock('@sudobility/ui');
    vi.resetModules();
  });
});

describe('LockingSection', () => {
  it('starts unlocked: lock needs scene numbers, unlocks are disabled', () => {
    const host = createMemoryHost();
    renderWithHost(<LockingSection host={host} />);
    expect(screen.getByTestId('scene-lock-status').textContent).toBe(
      'Scene numbers are not locked'
    );
    expect(screen.getByTestId('page-lock-status').textContent).toBe(
      'Pages are not locked'
    );
    const lockScenes = screen.getByTestId('lock-scenes');
    expect(lockScenes).toHaveProperty('disabled', true);
    // The hint is the button's own title, as the web e2e suite and a mouse find it.
    expect(lockScenes.tagName).toBe('BUTTON');
    expect(lockScenes.getAttribute('title')).toBe(
      'Turn scene numbers on first'
    );
    expect(screen.getByTestId('scene-lock-status').tagName).toBe('P');
    expect(screen.getByTestId('page-lock-status').tagName).toBe('P');
    expect(screen.getByTestId('unlock-scenes')).toHaveProperty(
      'disabled',
      true
    );
    expect(screen.getByTestId('unlock-pages')).toHaveProperty('disabled', true);
    expect(screen.getByTestId('lock-pages')).toHaveProperty('disabled', false);
  });

  it('locks and unlocks scene numbers', () => {
    const host = createMemoryHost();
    renderWithHost(<LockingSection host={host} />);
    enableSceneNumbers(host);
    const lock = screen.getByTestId('lock-scenes');
    expect(lock).toHaveProperty('disabled', false);
    expect(lock.textContent).toBe('Lock scene numbers');
    expect(lock.getAttribute('title')).toBe(
      'Freeze the current scene numbers; new scenes become 12A, 12B'
    );
    fireEvent.click(lock);
    expect(host.model.productionState().scenesLocked).toBe(true);
    expect(screen.getByTestId('scene-lock-status').textContent).toContain(
      'Scene numbers locked at'
    );
    expect(screen.getByTestId('lock-scenes').textContent).toBe(
      'Relock scene numbers'
    );
    fireEvent.click(screen.getByTestId('unlock-scenes'));
    expect(host.model.productionState().scenesLocked).toBe(false);
    expect(screen.getByTestId('scene-lock-status').textContent).toContain(
      'not locked'
    );
  });

  it('asks before locking pages: Cancel leaves them, Lock pages locks', () => {
    const host = createMemoryHost();
    renderWithHost(<LockingSection host={host} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByTestId('lock-pages'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Lock pages?')).toBeTruthy();
    // The dialog's close (x) control is named Cancel too: press the footer button.
    fireEvent.click(
      within(dialog)
        .getAllByRole('button', { name: 'Cancel' })
        .find(b => b.textContent === 'Cancel')!
    );
    expect(host.model.productionState().pagesLocked).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByTestId('lock-pages'));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Lock pages',
      })
    );
    expect(host.model.productionState().pagesLocked).toBe(true);
    expect(screen.getByTestId('page-lock-status').textContent).toContain(
      'Pages locked at'
    );
    expect(screen.getByTestId('lock-pages').textContent).toBe('Lock A pages');

    fireEvent.click(screen.getByTestId('unlock-pages'));
    expect(host.model.productionState().pagesLocked).toBe(false);
  });

  it('reports a command that fails, in the host’s words', () => {
    const host = createMemoryHost();
    const failing = Object.create(host, {
      execute: { value: () => ({ ok: false }) },
    });
    renderWithHost(<LockingSection host={failing} />, {
      texts: { locking: { errorRun: 'Échec de {id}' } },
    });
    act(() => {
      fireEvent.click(screen.getByTestId('lock-pages'));
    });
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Lock pages',
      })
    );
    expect(screen.getByTestId('locking-error').textContent).toBe(
      'Échec de page.lock'
    );
  });
});
