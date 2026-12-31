import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DocumentSession } from '@sudobility/screenwriter_lib';
import {
  CommentsPanel,
  RevisionIndicator,
  RevisionsPanel,
  SnapshotsPanel,
} from '../src';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

// What the React Native library's panels did that the web's did not: the
// panels' own platform branches and default wording, with the platform said
// to be iOS (the contract under them stays the web side here).
vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => ({
    available: true,
    loaded: true,
    busy: false,
    error: null,
    needsConsent: false,
  }),
}));

const hosts: MemoryHost[] = [];
function memoryHost() {
  const host = createMemoryHost();
  hosts.push(host);
  return host;
}
afterEach(() => hosts.splice(0).forEach(h => h.dispose()));

describe('CommentsPanel on React Native', () => {
  it('draws every source badge in one theme colour and toggles history with a text box', () => {
    const host = memoryHost();
    const scene = host.model.scenes()[0]!;
    act(() => {
      host.execute([
        {
          id: 'note.add',
          params: {
            anchor: { kind: 'scene', elementId: scene.id },
            body: 'Trim this',
            category: 'dialogue',
            source: 'writer',
          },
        },
      ]);
    });
    renderWithHost(<CommentsPanel host={host} onJumpTo={() => {}} />);
    const badge = within(screen.getByTestId('comment')).getByText('Writer');
    expect(badge.className).toContain('text-primary');
    expect(badge.parentElement?.className).toContain('bg-primary/10');

    const toggle = screen.getByTestId('comment-show-history');
    expect(toggle.querySelector('input')).toBeNull();
    expect(toggle.textContent).toBe('☐ Show completed & rejected');
    fireEvent.click(screen.getByTestId('comment-complete'));
    expect(screen.queryByTestId('comment')).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.textContent).toBe('☑ Show completed & rejected');
    expect(screen.getByTestId('comment').getAttribute('data-status')).toBe(
      'completed'
    );
    // The drafts keep the phone's own spell checking and a taller field.
    const draft = screen.getByTestId('comment-draft');
    expect(draft.className).toContain('min-h-[44px]');
  });
});

describe('SnapshotsPanel on React Native', () => {
  function session() {
    return {
      detail: { title: 'Night Train' },
      listSnapshots: vi.fn(async () => ({
        snapshots: [
          {
            id: 's1',
            name: 'First draft',
            kind: 'manual',
            note: null,
            createdAt: '2026-01-02T03:04:05.000Z',
            parentId: null,
            autoReason: null,
          },
          {
            id: 's2',
            name: 'Before open',
            kind: 'auto',
            note: null,
            createdAt: '2026-01-02T03:04:05.000Z',
            parentId: 's1',
            autoReason: 'open',
          },
        ],
        liveParentSnapshotId: 's1',
      })),
      listVersions: vi.fn(async () => ({
        data: [
          {
            id: 'v1',
            createdAt: '2026-01-02T03:04:05.000Z',
            reason: 'interval',
            stats: { words: 120 },
          },
        ],
      })),
      createSnapshot: vi.fn(async () => ({})),
    } as unknown as DocumentSession & {
      createSnapshot: ReturnType<typeof vi.fn>;
    };
  }

  it('words its lines with dashes, and Enter in a field does not save', async () => {
    const s = session();
    renderWithHost(
      <SnapshotsPanel session={s} onForked={() => {}} rebasedTick={null} />
    );
    const rows = await screen.findAllByTestId('snapshot-row');
    expect(rows[1]!.textContent).toContain('— from First draft');
    expect(screen.getByTestId('version-list').textContent).toContain(
      '— interval — 120 words'
    );
    const name = screen.getByLabelText('Snapshot name') as HTMLInputElement;
    // The phone's own keyboard settings: no spell-check or autocorrect attribute.
    expect(name.hasAttribute('spellcheck')).toBe(false);
    expect(name.hasAttribute('autocorrect')).toBe(false);
    fireEvent.change(name, { target: { value: 'Second' } });
    fireEvent.keyDown(name, { key: 'Enter' });
    await act(async () => {});
    expect(s.createSnapshot).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save snapshot' }));
    await act(async () => {});
    expect(s.createSnapshot).toHaveBeenCalledWith('Second', undefined);
  });
});

describe('RevisionsPanel on React Native', () => {
  it('names the indicator for a screen reader and gives every set row one id', () => {
    const host = memoryHost();
    renderWithHost(
      <>
        <RevisionIndicator host={host} onClick={() => {}} />
        <RevisionsPanel host={host} layout={null} onGoToPage={() => {}} />
      </>
    );
    fireEvent.click(screen.getByTestId('rev-start'));
    expect(screen.getByTestId('rev-indicator').getAttribute('aria-label')).toBe(
      'Revision Mode is on. Open Revisions.'
    );
    expect(screen.queryByTestId('rev-set-blue')).toBeNull();
    const rows = screen.getAllByTestId('rev-set');
    expect(rows).toHaveLength(1);
    expect(rows[0]!.getAttribute('data-marked')).toBe('0');
  });
});
