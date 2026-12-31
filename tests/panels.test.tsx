import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AiActions, DocumentSession } from '@sudobility/screenwriter_lib';
import type { NoteFixSuggestion } from '@sudobility/screenwriter_types';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  CommentsPanel,
  NoteFixes,
  RevisionIndicator,
  RevisionsPanel,
  SnapshotsPanel,
} from '../src';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

// The AI engine and its two flows are screenwriter_lib's; the panels' use of them is under test.
const lib = vi.hoisted(() => ({
  ai: null as unknown,
  suggest: null as unknown,
  fixAll: null as unknown,
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => lib.ai,
  runSuggestNoteFix: (...args: unknown[]) =>
    (lib.suggest as (...a: unknown[]) => unknown)(...args),
  fixAllTodosWithAi: (...args: unknown[]) =>
    (lib.fixAll as (...a: unknown[]) => unknown)(...args),
}));

function ai(over: Partial<AiActions> = {}): AiActions {
  return {
    available: true,
    loaded: true,
    mode: 'live',
    credits: null,
    busy: false,
    error: null,
    clearError: vi.fn(),
    needsConsent: false,
    acceptConsent: vi.fn(async () => {}),
    declineConsent: vi.fn(),
    run: vi.fn(async () => null),
    ...over,
  };
}
lib.ai = ai();

const hosts: MemoryHost[] = [];
function memoryHost() {
  const host = createMemoryHost();
  hosts.push(host);
  return host;
}
afterEach(() => {
  lib.ai = ai();
  hosts.splice(0).forEach(h => h.dispose());
});

/** Puts the editor's caret at the start of an element. */
const caretAt = (host: MemoryHost, elementId: string) =>
  act(() => {
    const at = { elementId, offset: 0 };
    getSelectionStore(host).set({ anchor: at, head: at });
  });

const addNote = (host: MemoryHost, body: string, extra: object = {}) => {
  const scene = host.model.scenes()[0]!;
  const r = host.execute([
    {
      id: 'note.add',
      params: {
        anchor: { kind: 'scene', elementId: scene.id },
        body,
        category: 'dialogue',
        source: 'writer',
        ...extra,
      },
    },
  ]);
  expect(r.ok).toBe(true);
  return host.model.notes().find(n => n.body.plain === body)!;
};

describe('CommentsPanel', () => {
  it('asks for a cursor, then adds a comment on the scene under it', () => {
    const host = memoryHost();
    renderWithHost(<CommentsPanel host={host} onJumpTo={() => {}} />);
    expect(screen.getByTestId('comments-count').textContent).toBe('0 open');
    expect(
      screen.getByText(
        'Place your cursor in the script, or select text, to comment.'
      )
    ).toBeTruthy();
    expect(screen.getByText('No comments to review yet.')).toBeTruthy();
    const draft = screen.getByTestId('comment-draft') as HTMLTextAreaElement;
    expect(draft.tagName).toBe('TEXTAREA');
    // As the web library drew it: two rows, small text, the browser's own spell checking.
    expect(draft.rows).toBe(2);
    expect(draft.className).toContain('w-full');
    expect(draft.className).toContain('p-2');
    expect(draft.className).toContain('text-xs');
    expect(draft.hasAttribute('spellcheck')).toBe(false);
    expect(screen.getByTestId('comments-count').tagName).toBe('P');
    expect(draft.disabled).toBe(true);
    expect(
      (screen.getByTestId('comment-add') as HTMLButtonElement).disabled
    ).toBe(true);

    const scene = host.model.scenes()[0]!;
    caretAt(host, scene.id);
    expect(
      screen.getByText(`On: Scene — ${scene.headingText}`, { exact: false })
    ).toBeTruthy();
    fireEvent.change(draft, { target: { value: '  Why here?  ' } });
    fireEvent.change(screen.getByTestId('comment-suggestion'), {
      target: { value: 'Move it later' },
    });
    fireEvent.click(screen.getByTestId('comment-add'));

    const [note] = host.model.notes();
    expect(note?.body.plain).toBe('Why here?');
    expect(note?.suggestion?.plain).toBe('Move it later');
    expect(note?.source).toBe('writer');
    expect(note?.category).toBe('other');
    expect(note?.anchor).toMatchObject({ kind: 'scene', elementId: scene.id });
    expect(draft.value).toBe('');

    const card = screen.getByTestId('comment');
    expect(card.getAttribute('data-status')).toBe('pending');
    expect(card.getAttribute('data-source')).toBe('writer');
    expect(card.getAttribute('data-note-id')).toBe(note?.id);
    // A list item of its scene's list, in the scene's section.
    expect(card.tagName).toBe('LI');
    expect(card.parentElement?.tagName).toBe('UL');
    expect(card.parentElement?.parentElement?.tagName).toBe('SECTION');
    // The writer's badge in its own sky blue.
    const badge = within(card).getByText('Writer');
    expect(badge.className).toContain('text-info');
    expect(badge.parentElement?.className).toContain('bg-info/10');
    expect(card.textContent).toContain('Why here?');
    expect(card.textContent).toContain('Suggestion: Move it later');
    expect(screen.getByTestId('comments-count').textContent).toBe('1 open');
  });

  it('a member adds as a reviewer and cannot triage', () => {
    const host = memoryHost();
    addNote(host, 'Existing');
    renderWithHost(
      <CommentsPanel
        host={host}
        onJumpTo={() => {}}
        canTriage={false}
        authorName={uid => `Name of ${uid}`}
      />
    );
    expect(screen.queryByTestId('comment-confirm')).toBeNull();
    expect(screen.queryByTestId('comment-complete')).toBeNull();
    expect(screen.queryByTestId('comment-ai')).toBeNull();
    expect(screen.getByText('Name of local', { exact: false })).toBeTruthy();

    caretAt(host, host.model.scenes()[0]!.elementIds[1]!);
    fireEvent.change(screen.getByTestId('comment-draft'), {
      target: { value: 'From a member' },
    });
    fireEvent.click(screen.getByTestId('comment-add'));
    const added = host.model
      .notes()
      .find(n => n.body.plain === 'From a member');
    expect(added?.source).toBe('member');
    expect(added?.anchor.kind).toBe('element');
  });

  it('triages: confirm, complete, show history, reopen; jumps and replies', () => {
    const host = memoryHost();
    const note = addNote(host, 'Trim this');
    const onJumpTo = vi.fn();
    renderWithHost(<CommentsPanel host={host} onJumpTo={onJumpTo} />);
    const status = () => host.model.notes().find(n => n.id === note.id)?.status;

    fireEvent.click(screen.getByTestId('comment-confirm'));
    expect(status()).toBe('todo');
    expect(screen.getByTestId('comments-count').textContent).toBe(
      '1 open, 1 TODO'
    );
    expect(screen.queryByTestId('comment-confirm')).toBeNull();
    expect(screen.getByTestId('comment-fix-all-todos').textContent).toBe(
      'Fix all 1 TODO with AI'
    );

    fireEvent.click(screen.getByText('Jump'));
    expect(onJumpTo).toHaveBeenCalledWith(host.model.scenes()[0]!.id);

    fireEvent.click(screen.getByText('Reply'));
    const reply = screen.getByPlaceholderText('Reply…') as HTMLInputElement;
    expect(reply.tagName).toBe('INPUT');
    expect(reply.className).toContain('flex-1');
    expect(reply.className).toContain('text-xs');
    fireEvent.change(reply, { target: { value: 'Agreed' } });
    fireEvent.keyDown(reply, { key: 'Enter' });
    expect(
      host.model.notes().find(n => n.id === note.id)?.replies[0]?.body.plain
    ).toBe('Agreed');
    expect(screen.queryByPlaceholderText('Reply…')).toBeNull();
    // The replies are a list under the comment.
    const replyItem = screen.getByText('Agreed').closest('li')!;
    expect(replyItem.parentElement?.tagName).toBe('UL');
    expect(replyItem.parentElement?.className).toContain('border-l-2');

    fireEvent.click(screen.getByTestId('comment-complete'));
    expect(status()).toBe('completed');
    expect(screen.queryByTestId('comment')).toBeNull();

    // A real check box in its label.
    const history = screen.getByTestId(
      'comment-show-history'
    ) as HTMLInputElement;
    expect(history.tagName).toBe('INPUT');
    expect(history.type).toBe('checkbox');
    expect(history.closest('label')?.textContent).toBe(
      'Show completed & rejected'
    );
    fireEvent.click(screen.getByText('Show completed & rejected'));
    expect(history.checked).toBe(true);
    expect(screen.getByTestId('comment').getAttribute('data-status')).toBe(
      'completed'
    );
    fireEvent.click(screen.getByTestId('comment-reopen'));
    expect(status()).toBe('pending');
  });

  it('fixes every TODO with AI and reports the result', async () => {
    const host = memoryHost();
    const note = addNote(host, 'Trim this');
    host.execute([
      { id: 'note.setStatus', params: { noteId: note.id, status: 'todo' } },
    ]);
    lib.fixAll = vi.fn(async () => ({
      fixed: 2,
      skipped: 1,
      interrupted: false,
    }));
    renderWithHost(<CommentsPanel host={host} onJumpTo={() => {}} />);
    fireEvent.click(screen.getByTestId('comment-fix-all-todos'));
    await waitFor(() =>
      expect(screen.getByTestId('comment-fix-all-result').textContent).toBe(
        'Fixed 2 TODOs with AI, left 1 that need a manual change. Undo from the editor if needed.'
      )
    );
    expect(lib.fixAll).toHaveBeenCalledWith(lib.ai, host);
  });

  it('disables the batch fix while AI is unavailable, and takes host texts', () => {
    const host = memoryHost();
    const note = addNote(host, 'Trim this');
    host.execute([
      { id: 'note.setStatus', params: { noteId: note.id, status: 'todo' } },
    ]);
    lib.ai = ai({ available: false });
    renderWithHost(<CommentsPanel host={host} onJumpTo={() => {}} />, {
      texts: { comments: { add: 'Kommentieren', statusTodo: 'Offen' } },
    });
    expect(
      (screen.getByTestId('comment-fix-all-todos') as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(screen.getByTestId('comment-add').textContent).toBe('Kommentieren');
    expect(screen.getByTestId('comment').textContent).toContain('Offen');
  });

  it('opens the AI fixes of a comment and completes it when one is applied', async () => {
    const host = memoryHost();
    const note = addNote(host, 'Too long');
    const scene = host.model.scenes()[0]!;
    const lineId = scene.elementIds[1]!;
    const fix: NoteFixSuggestion = {
      summary: 'Shorter action.',
      edits: [{ id: lineId, text: 'A lamp burns.' }],
    } as unknown as NoteFixSuggestion;
    lib.suggest = vi.fn(async () => ({ status: 'ok', result: [fix] }));
    const onJumpTo = vi.fn();
    renderWithHost(<CommentsPanel host={host} onJumpTo={onJumpTo} />);

    fireEvent.click(screen.getByTestId('comment-ai'));
    expect(screen.getByTestId('comment-ai').textContent).toBe('Hide AI');
    expect(screen.getByTestId('note-fixes').getAttribute('data-note-id')).toBe(
      note.id
    );
    fireEvent.click(screen.getByTestId('note-suggest-fixes'));
    const item = await screen.findByTestId('note-fix');
    expect(item.tagName).toBe('LI');
    expect(item.parentElement?.tagName).toBe('OL');
    expect(item.textContent).toContain('Fix 1: Shorter action.');
    const edit = within(item).getByTestId('note-fix-edit');
    expect(edit.getAttribute('data-element-id')).toBe(lineId);
    expect(edit.getAttribute('data-kind')).toBe('replace');
    expect(within(edit).getByTestId('ai-diff-after').textContent).toContain(
      'A lamp burns.'
    );
    fireEvent.click(within(item).getByTestId('note-fix-show'));
    expect(onJumpTo).toHaveBeenLastCalledWith(lineId);
    fireEvent.click(within(item).getByTestId('note-fix-accept'));
    expect(host.model.elements().find(e => e.id === lineId)?.text.plain).toBe(
      'A lamp burns.'
    );
    expect(host.model.notes().find(n => n.id === note.id)?.status).toBe(
      'completed'
    );
    expect(onJumpTo).toHaveBeenLastCalledWith(lineId);
    // Completed: the comment leaves the open list, with its fixes.
    expect(screen.queryByTestId('note-fixes')).toBeNull();
  });
});

describe('NoteFixes', () => {
  const note = (over: object = {}) =>
    ({
      id: 'n1',
      title: 'Pacing',
      body: 'Slow.',
      category: 'pacing',
      severity: 'moderate',
      suggestion: null,
      anchors: [],
      ...over,
    }) as never;

  it('shows nothing for praise, and no AI button without a scene', () => {
    const host = memoryHost();
    const view = renderWithHost(
      <NoteFixes
        host={host}
        note={note({ severity: 'praise' })}
        onJumpTo={() => {}}
      />
    );
    expect(screen.queryByTestId('note-fixes')).toBeNull();
    view.rerender(<NoteFixes host={host} note={note()} onJumpTo={() => {}} />);
    expect(screen.queryByTestId('note-suggest-fixes')).toBeNull();
    expect(
      screen.getByText(
        'About the script as a whole: no single scene to change.'
      )
    ).toBeTruthy();
  });

  it('offers the formatting fix on a format note', () => {
    const host = memoryHost();
    renderWithHost(
      <NoteFixes
        host={host}
        note={note({ category: 'format' })}
        onJumpTo={() => {}}
      />
    );
    expect(screen.getByTestId('fix-formatting')).toBeTruthy();
  });

  it('says so when the AI finds no fix, and when the scene is gone', async () => {
    const host = memoryHost();
    lib.suggest = vi.fn(async () => ({ status: 'ok', result: [] }));
    const view = renderWithHost(
      <NoteFixes
        host={host}
        note={note()}
        sceneId={host.model.scenes()[0]!.id}
        onJumpTo={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId('note-suggest-fixes'));
    await waitFor(() =>
      expect(screen.getByTestId('note-fix-message').textContent).toContain(
        'The AI found no way to fix this'
      )
    );
    expect(screen.getByTestId('note-suggest-fixes').textContent).toBe(
      'Suggest other fixes'
    );

    view.rerender(
      <NoteFixes host={host} note={note()} sceneId='gone' onJumpTo={() => {}} />
    );
    fireEvent.click(screen.getByTestId('note-suggest-fixes'));
    expect(screen.getByTestId('note-fix-message').textContent).toBe(
      'That scene is no longer in the script, or has no lines to change.'
    );
  });

  it('is busy and disabled as the engine says', () => {
    const host = memoryHost();
    lib.ai = ai({ busy: true });
    renderWithHost(
      <NoteFixes
        host={host}
        note={note()}
        sceneId={host.model.scenes()[0]!.id}
        onJumpTo={() => {}}
      />
    );
    const button = screen.getByTestId(
      'note-suggest-fixes'
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe('Thinking of fixes...');
  });
});

describe('SnapshotsPanel', () => {
  const snapshot = (over: object) => ({
    id: 's1',
    name: 'First draft',
    kind: 'manual',
    note: 'before the rewrite',
    createdAt: '2026-01-02T03:04:05.000Z',
    parentId: null,
    autoReason: null,
    ...over,
  });

  function session(over: Partial<Record<keyof DocumentSession, unknown>> = {}) {
    const snapshots = [
      snapshot({}),
      snapshot({
        id: 's2',
        name: 'Before open',
        kind: 'auto',
        autoReason: 'open',
        note: null,
        parentId: 's1',
      }),
    ];
    return {
      detail: { title: 'Night Train' },
      listSnapshots: vi.fn(async () => ({
        snapshots,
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
          { marker: 'rebase', id: 'm1' },
        ],
      })),
      createSnapshot: vi.fn(async () => ({})),
      openSnapshot: vi.fn(async () => ({})),
      forkSnapshot: vi.fn(async () => ({ id: 'doc_new' })),
      ...over,
    } as unknown as DocumentSession & {
      listSnapshots: ReturnType<typeof vi.fn>;
      createSnapshot: ReturnType<typeof vi.fn>;
      openSnapshot: ReturnType<typeof vi.fn>;
      forkSnapshot: ReturnType<typeof vi.fn>;
    };
  }

  it('lists manual and automatic snapshots and version points', async () => {
    const s = session();
    renderWithHost(
      <SnapshotsPanel session={s} onForked={() => {}} rebasedTick={null} />
    );
    const rows = await screen.findAllByTestId('snapshot-row');
    expect(rows.map(r => r.getAttribute('data-snapshot-name'))).toEqual([
      'First draft',
      'Before open',
    ]);
    // List items of a list, in a section under its heading.
    expect(rows[0]!.tagName).toBe('LI');
    expect(rows[0]!.parentElement?.tagName).toBe('UL');
    expect(rows[0]!.parentElement?.parentElement?.tagName).toBe('SECTION');
    expect(rows[0]!.textContent).toContain('before the rewrite');
    expect(rows[0]!.textContent).toContain('manual');
    expect(rows[0]!.textContent).toContain('current base');
    expect(rows[1]!.textContent).toContain('auto: open');
    expect(rows[1]!.textContent).toContain('- from First draft');
    const versions = screen.getByTestId('version-list');
    expect(versions.tagName).toBe('UL');
    expect(versions.children).toHaveLength(1);
    expect(versions.children[0]!.tagName).toBe('LI');
    expect(versions.textContent).toContain('- interval - 120 words');
    expect(s.listSnapshots).toHaveBeenCalledWith({ includeAutomatic: true });
  });

  it('saves a snapshot, with the button or Enter, and reloads', async () => {
    const s = session();
    renderWithHost(
      <SnapshotsPanel session={s} onForked={() => {}} rebasedTick={null} />
    );
    await screen.findAllByTestId('snapshot-row');
    const save = screen.getByRole('button', {
      name: 'Save snapshot',
    }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    const name = screen.getByLabelText('Snapshot name') as HTMLInputElement;
    // A form, with the web library's fields: spell-checked, no autocorrect.
    expect(name.closest('form')).toBeTruthy();
    expect(name.closest('form')?.contains(save)).toBe(true);
    expect(name.getAttribute('spellcheck')).toBe('true');
    expect(name.getAttribute('autocorrect')).toBe('off');
    expect(name.className).toContain('w-full');
    expect(name.className).toContain('text-sm');
    fireEvent.change(name, { target: { value: ' Second ' } });
    fireEvent.change(screen.getByLabelText('Snapshot note'), {
      target: { value: 'why' },
    });
    fireEvent.click(save);
    await waitFor(() => expect(name.value).toBe(''));
    expect(s.createSnapshot).toHaveBeenCalledWith('Second', 'why');
    expect(s.listSnapshots).toHaveBeenCalledTimes(2);

    // The old web form: a `required` name and a submit button, so Enter in
    // a field submits through the browser (no key handler of its own).
    expect(name.required).toBe(true);
    expect(save.type).toBe('submit');
    fireEvent.change(name, { target: { value: 'Third' } });
    fireEvent.keyDown(name, { key: 'Enter' });
    expect(s.createSnapshot).toHaveBeenCalledTimes(1);
    fireEvent.submit(name.closest('form')!);
    await waitFor(() =>
      expect(s.createSnapshot).toHaveBeenLastCalledWith('Third', undefined)
    );
    expect(s.createSnapshot).toHaveBeenCalledTimes(2);
  });

  it('opens a snapshot only after the confirmation', async () => {
    const s = session();
    renderWithHost(
      <SnapshotsPanel session={s} onForked={() => {}} rebasedTick={null} />
    );
    const [row] = await screen.findAllByTestId('snapshot-row');
    fireEvent.click(within(row!).getByRole('button', { name: 'Open' }));
    expect(s.openSnapshot).not.toHaveBeenCalled();
    fireEvent.click(within(row!).getByRole('button', { name: 'Cancel' }));
    fireEvent.click(within(row!).getByRole('button', { name: 'Open' }));
    fireEvent.click(
      within(row!).getByRole('button', { name: 'Replace content' })
    );
    await waitFor(() => expect(s.openSnapshot).toHaveBeenCalledWith('s1'));
    await waitFor(() =>
      expect(within(row!).queryByText('Replace content')).toBeNull()
    );
  });

  it('forks a snapshot under a proposed title', async () => {
    const s = session();
    const onForked = vi.fn();
    renderWithHost(
      <SnapshotsPanel session={s} onForked={onForked} rebasedTick={null} />
    );
    const [row] = await screen.findAllByTestId('snapshot-row');
    fireEvent.click(within(row!).getByRole('button', { name: 'Fork' }));
    const title = screen.getByLabelText('Fork title') as HTMLInputElement;
    expect(title.value).toBe('Night Train - First draft');
    expect(title.closest('form')).toBeTruthy();
    expect(title.getAttribute('autocorrect')).toBe('off');
    expect(title.className).toContain('py-0.5');
    expect(title.className).toContain('text-xs');
    // As the old web form: the title is `required` (the browser refuses an
    // empty one), and the submit button is disabled only while busy.
    const create = screen.getByRole('button', {
      name: 'Create fork',
    }) as HTMLButtonElement;
    expect(title.required).toBe(true);
    expect(create.type).toBe('submit');
    fireEvent.change(title, { target: { value: '' } });
    expect(create.disabled).toBe(false);
    expect(title.validity.valueMissing).toBe(true);
    expect(
      (
        within(row!).getByRole('button', {
          name: 'Cancel',
        }) as HTMLButtonElement
      ).type
    ).toBe('button');
    fireEvent.change(title, { target: { value: ' Alt ending ' } });
    fireEvent.click(create);
    await waitFor(() => expect(onForked).toHaveBeenCalledWith('doc_new'));
    expect(s.forkSnapshot).toHaveBeenCalledWith('s1', 'Alt ending');
  });

  it('shows a failure, and reloads when the document was replaced', async () => {
    const s = session({
      createSnapshot: vi.fn(async () => {
        throw new Error('quota reached');
      }),
    });
    const view = renderWithHost(
      <SnapshotsPanel session={s} onForked={() => {}} rebasedTick={null} />,
      { texts: { snapshots: { save: 'Sichern' } } }
    );
    await screen.findAllByTestId('snapshot-row');
    fireEvent.change(screen.getByLabelText('Snapshot name'), {
      target: { value: 'X' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sichern' }));
    expect((await screen.findByRole('alert')).textContent).toBe(
      'quota reached'
    );
    view.rerender(
      <SnapshotsPanel
        session={s}
        onForked={() => {}}
        rebasedTick={{} as never}
      />
    );
    await waitFor(() => expect(s.listSnapshots).toHaveBeenCalledTimes(2));
  });

  it('says when there is nothing yet', async () => {
    const s = session({
      listSnapshots: vi.fn(async () => ({
        snapshots: [],
        liveParentSnapshotId: null,
      })),
      listVersions: vi.fn(async () => ({ data: [] })),
    });
    renderWithHost(
      <SnapshotsPanel session={s} onForked={() => {}} rebasedTick={null} />
    );
    expect(await screen.findByText('None yet.')).toBeTruthy();
    expect(screen.queryByText('Automatic snapshots')).toBeNull();
    expect(screen.queryByTestId('version-list')).toBeNull();
  });
});

describe('RevisionsPanel and RevisionIndicator', () => {
  function setup(onGoToPage = vi.fn(), layout: unknown = null) {
    const host = memoryHost();
    const onOpen = vi.fn();
    renderWithHost(
      <>
        <RevisionIndicator host={host} onClick={onOpen} />
        <RevisionsPanel
          host={host}
          layout={layout as never}
          onGoToPage={onGoToPage}
        />
      </>
    );
    return { host, onOpen };
  }

  it('starts a revision: mode on, the indicator in the set colour', () => {
    const { host, onOpen } = setup();
    const toggle = screen.getByTestId('rev-mode-toggle') as HTMLButtonElement;
    expect(screen.queryByTestId('rev-indicator')).toBeNull();
    expect(toggle.disabled).toBe(true);
    expect(toggle.getAttribute('title')).toBe('Start a revision first');
    expect(toggle.textContent).toBe('Off');
    expect(screen.getByTestId('rev-set-select').textContent).toContain('Blue');
    expect(screen.getByText('No revisions yet.')).toBeTruthy();
    expect(screen.getByTestId('rev-pages').textContent).toContain(
      'No revised pages.'
    );
    const date = screen.getByTestId('rev-date') as HTMLInputElement;
    expect(date.type).toBe('date');
    expect(date.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    fireEvent.change(date, { target: { value: '2026-03-04' } });

    fireEvent.click(screen.getByTestId('rev-start'));
    const rs = host.model.revisionState();
    const blue = rs.sets.find(s => s.id === rs.activeSetId)!;
    expect(rs.mode).toBe(true);
    expect(blue.colorKey).toBe('blue');
    expect(blue.date).toBe(Date.UTC(2026, 2, 4));

    const indicator = screen.getByTestId('rev-indicator');
    expect(indicator.textContent).toBe('REV: Blue');
    // The button itself says which set, and why it is there.
    expect(indicator.tagName).toBe('BUTTON');
    expect(indicator.getAttribute('data-set')).toBe('blue');
    expect(indicator.getAttribute('title')).toBe(
      'Revision Mode is on: edits are marked. Click to open Revisions.'
    );
    const chip = indicator.firstElementChild as HTMLElement;
    expect(chip.style.backgroundColor).not.toBe('');
    fireEvent.click(indicator);
    expect(onOpen).toHaveBeenCalledTimes(1);

    expect(toggle.disabled).toBe(false);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.textContent).toBe('On: Blue');
    expect(toggle.getAttribute('title')).toBe(
      'Mark every edit with the current revision'
    );
    expect(
      (toggle.firstElementChild as HTMLElement).style.backgroundColor
    ).not.toBe('');
    const row = screen.getByTestId('rev-set-blue');
    expect(row.getAttribute('data-marked')).toBe('0');
    expect(within(row).getByTestId('rev-set-count').textContent).toBe(
      '0 marked'
    );
    expect(
      (within(row).getByTestId('rev-clear-set') as HTMLButtonElement).disabled
    ).toBe(true);
    // The next colour is proposed for the following revision.
    expect(screen.getByTestId('rev-start').textContent).toBe(
      'Start revision: Pink'
    );

    fireEvent.click(toggle);
    expect(host.model.revisionState().mode).toBe(false);
    expect(screen.queryByTestId('rev-indicator')).toBeNull();
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });

  it('toggles the display of revision marks', () => {
    const { host } = setup();
    const box = screen.getByTestId('rev-display-toggle') as HTMLInputElement;
    const before = host.model.revisionState().display !== 'none';
    expect(box.checked).toBe(before);
    fireEvent.click(box);
    expect(host.model.revisionState().display !== 'none').toBe(!before);
    expect(box.checked).toBe(!before);
    expect(screen.getByText('Show revision marks')).toBeTruthy();
  });

  it('counts marked elements, lists revised pages and clears marks', () => {
    const onGoToPage = vi.fn();
    const host = memoryHost();
    const ids = host.model.elements().map(e => e.id);
    const view = renderWithHost(
      <RevisionsPanel host={host} layout={null} onGoToPage={onGoToPage} />
    );
    fireEvent.click(screen.getByTestId('rev-start'));
    // An edit made in Revision Mode is marked with the active set.
    act(() => {
      host.execute([
        {
          id: 'text.insert',
          params: { at: { elementId: ids[1], offset: 0 }, text: 'Now ' },
        },
      ]);
    });
    const row = screen.getByTestId('rev-set-blue');
    expect(row.getAttribute('data-marked')).toBe('1');
    expect(within(row).getByTestId('rev-set-count').textContent).toBe(
      '1 marked'
    );
    expect(screen.queryByTestId('rev-pages-set')).toBeNull();

    // The layout engine names the sets each page carries marks of.
    const blue = host.model.revisionState().activeSetId;
    const layout = {
      pages: [
        { index: 0, label: '1', revisedSetIds: [] },
        { index: 1, label: '2', revisedSetIds: [blue] },
        { index: 2, label: '2A', revisedSetIds: [blue] },
      ],
    };
    view.rerender(
      <RevisionsPanel
        host={host}
        layout={layout as never}
        onGoToPage={onGoToPage}
      />
    );
    // The form the web e2e suite reads.
    expect(
      screen.getByTestId('rev-pages-set').textContent?.replace(/\s+/g, ' ')
    ).toBe('Blue: 2, 2A');
    const links = screen.getAllByTestId('rev-page-link');
    expect(links.map(l => l.tagName)).toEqual(['BUTTON', 'BUTTON']);
    expect(links.map(l => l.getAttribute('data-page-index'))).toEqual([
      '1',
      '2',
    ]);
    fireEvent.click(links[1]!);
    expect(onGoToPage).toHaveBeenCalledWith(2);

    fireEvent.click(within(row).getByTestId('rev-clear-set'));
    expect(row.getAttribute('data-marked')).toBe('0');
    expect(
      (screen.getByTestId('rev-clear-all') as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it('takes host texts', () => {
    const host = memoryHost();
    renderWithHost(
      <RevisionsPanel host={host} layout={null} onGoToPage={() => {}} />,
      { texts: { revisions: { off: 'Aus', sets: 'Fassungen' } } }
    );
    expect(screen.getByTestId('rev-mode-toggle').textContent).toBe('Aus');
    expect(screen.getByTestId('rev-sets').textContent).toContain('Fassungen');
  });
});
