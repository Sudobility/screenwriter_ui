import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  AI_ACTIONS,
  AiListScreen,
  AiWizard,
  AiWizardBody,
  GROUP_LABEL,
  GROUP_ORDER,
  ReportView,
  actionById,
  useFilteredGroups,
  type AiHook,
} from '../src';
import {
  createMemoryHost,
  type MemoryHost,
  type SeedElement,
} from './memory-host';
import { renderWithHost } from './render';

// The AI engine (`useAi`), the action engine of the embedded sections
// (`useAiActions`) and the API client are screenwriter_lib's; they are
// stubbed at that boundary. The document stays real.
const lib = vi.hoisted(() => ({
  ai: null as unknown,
  actions: null as unknown,
  listSceneSummaries: null as unknown as (id: string) => Promise<unknown>,
  consent: { data: { currentVersion: 3 } as unknown },
  accept: null as unknown as (input: unknown) => Promise<unknown>,
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAi: () => lib.ai,
  useAiActions: () => lib.actions,
  useScreenwriter: () => ({
    client: {
      listSceneSummaries: (id: string) => lib.listSceneSummaries(id),
    },
  }),
}));
vi.mock('@sudobility/screenwriter_client', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_client')>()),
  useAiConsent: () => lib.consent,
  useAcceptAiConsent: () => ({
    isPending: false,
    mutateAsync: (input: unknown) => lib.accept(input),
  }),
}));
// Radix's dropdown cannot open in jsdom; a native `select` stands in for it.
vi.mock('@sudobility/ui/components', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui/components')>()),
  Select: ({ value, onValueChange, disabled, children }: any) => (
    <select
      value={value}
      disabled={disabled}
      onChange={e => onValueChange(e.target.value)}
    >
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ value, disabled, children }: any) => (
    <option value={value} disabled={disabled}>
      {children}
    </option>
  ),
}));

function fakeAi(over: Record<string, unknown> = {}): AiHook {
  return {
    status: { available: true, mode: 'live' },
    loaded: true,
    busy: false,
    deciding: false,
    error: null,
    clearError: vi.fn(),
    job: null,
    report: null,
    reportCreatedAt: null,
    reviewResult: null,
    suggestionSet: null,
    staleSuggestionIds: [],
    polishFoundNothing: false,
    startReview: vi.fn(async () => {}),
    startFocusedReview: vi.fn(async () => {}),
    startPolish: vi.fn(async () => {}),
    startTrim: vi.fn(async () => {}),
    accept: vi.fn(async () => ({ ok: true })),
    acceptAll: vi.fn(async () => ({ ok: true })),
    reject: vi.fn(async () => {}),
    cancel: vi.fn(async () => {}),
    ...over,
  } as unknown as AiHook;
}
const fakeActions = (): AiActions => ({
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
});

const SEED: SeedElement[] = [
  { style: 'st_scene_heading', text: 'INT. ARCHIVE - NIGHT' },
  { style: 'st_action', text: 'Dust.' },
  { style: 'st_scene_heading', text: 'EXT. HARBOUR - DAY' },
  { style: 'st_action', text: 'Gulls.' },
];

const hosts: MemoryHost[] = [];
function memoryHost() {
  const host = createMemoryHost({ seed: SEED });
  hosts.push(host);
  return host;
}
/** Puts the caret in the nth scene. */
function caretIn(host: MemoryHost, index: number) {
  const scene = host.model.scenes()[index]!;
  act(() => {
    const at = { elementId: String(scene.id), offset: 0 };
    getSelectionStore(host).set({ anchor: at, head: at } as never);
  });
  return String(scene.id);
}

beforeEach(() => {
  lib.ai = fakeAi();
  lib.actions = fakeActions();
  lib.listSceneSummaries = vi.fn(async () => ({ scenes: [] }));
  lib.consent = { data: { currentVersion: 3 } };
  lib.accept = vi.fn(async () => ({}));
});
afterEach(() => {
  hosts.splice(0).forEach(h => h.dispose());
});

function renderWizard(
  host: MemoryHost,
  over: Partial<React.ComponentProps<typeof AiWizard>> = {},
  uiHost: Parameters<typeof renderWithHost>[1] = {}
) {
  const props = {
    documentId: 'doc1',
    host,
    onJumpTo: vi.fn(),
    onViewStoryboard: vi.fn(),
    onClose: vi.fn(),
    ...over,
  };
  return { props, ...renderWithHost(<AiWizard {...props} />, uiHost) };
}

const suggestion = (id: string, status: string) => ({
  id,
  elementId: `el-${id}`,
  before: 'I know nothing.',
  after: 'I know NOTHING.',
  rationale: 'Punchier.',
  status,
});
const suggestionSet = (statuses: string[]) => ({
  id: 'set1',
  status: 'open',
  suggestions: statuses.map((s, i) => suggestion(`s${i + 1}`, s)),
  counts: {
    accepted: statuses.filter(s => s === 'accepted').length,
    rejected: statuses.filter(s => s === 'rejected').length,
    pending: statuses.filter(s => s === 'pending').length,
    stale: statuses.filter(s => s === 'stale').length,
  },
});

const note = (id: string, title: string) => ({
  id,
  title,
  body: `${title} body`,
  severity: 'moderate',
  category: 'pacing',
  anchors: [],
});

describe('the action registry', () => {
  it('keeps the static constants in English with their old shape', () => {
    expect(AI_ACTIONS).toHaveLength(18);
    expect(GROUP_ORDER).toEqual([
      'generate',
      'review',
      'polish',
      'analyze',
      'assistant',
    ]);
    expect(GROUP_LABEL.review).toBe('Review');
    const shots = actionById('insert-shots')!;
    expect(shots.title).toBe('Break scene into shots');
    expect(shots.group).toBe('generate');
    expect(shots.keywords).toContain('camera');
    expect(typeof shots.Options).toBe('function');
    expect(actionById('nope')).toBeUndefined();
    expect(AiWizardBody).toBe(AiWizard);
  });

  it('filters by title, blurb, keyword and group', () => {
    const ids = (q: string) =>
      renderHook(() => useFilteredGroups(q)).result.current.flatMap(g =>
        g.actions.map(a => a.id)
      );
    expect(ids('')).toHaveLength(18);
    expect(ids('storyboard')).toEqual(['storyboard']);
    expect(ids('treatment')).toEqual(['logline']); // blurb + keyword
    expect(ids('clipboard')).toEqual(['smart-paste']); // keyword only
    expect(ids('assistant')).toEqual(['assistant', 'agent']); // group
    expect(ids('zzz')).toEqual([]);
  });
});

describe('AiListScreen', () => {
  it('lists the groups, searches, and opens an action', () => {
    const onOpen = vi.fn();
    renderWithHost(<AiListScreen onOpen={onOpen} />);
    expect(screen.getByTestId('ai-action-list')).toBeTruthy();
    expect(screen.getByText('Generate')).toBeTruthy();
    expect(screen.getByTestId('ai-action-tone')).toBeTruthy();

    const search = screen.getByTestId('ai-action-search');
    expect(search.getAttribute('aria-label')).toBe('Search AI actions');
    expect(search).toHaveAttribute('type', 'search');
    expect(search).toHaveAttribute('placeholder', 'Search actions…');
    // Groups are sections of a heading over a list of buttons.
    const row = screen.getByTestId('ai-action-tone');
    expect(row.tagName).toBe('BUTTON');
    expect(row.closest('li')!.closest('ul')!.closest('section')).toBeTruthy();
    expect(screen.getByText('Generate').tagName).toBe('H3');
    expect(row.textContent).toContain('›');
    fireEvent.change(search, { target: { value: 'trim' } });
    expect(screen.queryByTestId('ai-action-tone')).toBeNull();
    fireEvent.click(screen.getByTestId('ai-action-trim'));
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'trim', title: 'Trim for length' })
    );

    fireEvent.change(search, { target: { value: 'qqq' } });
    expect(screen.getByText('No actions match “qqq”.')).toBeTruthy();
  });

  it("shows and searches the host's texts", () => {
    const onOpen = vi.fn();
    renderWithHost(<AiListScreen onOpen={onOpen} />, {
      texts: {
        aiGroups: { polish: 'Polieren' },
        aiActions: {
          trimTitle: 'Kürzen',
          trimBlurb: 'Kürzere Zeilen.',
          trimKeywords: ['seiten'],
        },
        aiWizard: { searchPlaceholder: 'Suchen…' },
      },
    });
    expect(screen.getByText('Polieren')).toBeTruthy();
    expect(screen.getByText('Kürzen')).toBeTruthy();
    expect(screen.queryByText('Trim for length')).toBeNull();
    const search = screen.getByTestId('ai-action-search');
    expect(search.getAttribute('placeholder')).toBe('Suchen…');
    fireEvent.change(search, { target: { value: 'seiten' } });
    fireEvent.click(screen.getByTestId('ai-action-trim'));
    expect(onOpen.mock.calls[0]![0].title).toBe('Kürzen');
    // The English keyword no longer matches.
    fireEvent.change(search, { target: { value: 'shorten' } });
    expect(screen.queryByTestId('ai-action-trim')).toBeNull();
  });
});

describe('AiWizard', () => {
  it('says so while AI is being checked and when it is not configured', () => {
    lib.ai = fakeAi({ loaded: false, status: null });
    const host = memoryHost();
    const { rerender, props } = renderWizard(host);
    expect(screen.getByTestId('ai-panel').getAttribute('aria-label')).toBe(
      'AI'
    );
    expect(
      screen.getByText('Checking whether AI is available...')
    ).toBeTruthy();
    expect(screen.queryByTestId('ai-action-list')).toBeNull();

    lib.ai = fakeAi({ status: { available: false, mode: 'off' } });
    rerender(<AiWizard {...props} />);
    expect(screen.getByTestId('ai-unavailable').textContent).toContain(
      'AI is not configured on this server.'
    );
    expect(screen.queryByTestId('ai-action-list')).toBeNull();
    expect(screen.queryByTestId('ai-test-banner')).toBeNull();
  });

  it('opens an action, goes back keeping the search, and closes', () => {
    const host = memoryHost();
    const { props } = renderWizard(host);
    expect(screen.queryByTestId('ai-back')).toBeNull();
    fireEvent.change(screen.getByTestId('ai-action-search'), {
      target: { value: 'polish' },
    });
    fireEvent.click(screen.getByTestId('ai-action-polish'));
    expect(screen.getByTestId('ai-polish-section')).toBeTruthy();
    // The action's screen slides over the list, which stays mounted under it.
    expect(screen.getByTestId('ai-action-list')).toBeTruthy();
    // The bar shows the action's title, and Back is named for the e2e suite.
    expect(screen.getAllByText('Polish dialogue').length).toBeGreaterThan(0);
    const panel = screen.getByTestId('ai-panel');
    expect(panel).toHaveAttribute('aria-label', 'AI');
    fireEvent.click(within(panel).getByRole('button', { name: 'Back' }));
    expect(screen.getByTestId('ai-action-list')).toBeTruthy();
    // Back again at the list: the action can be opened once more.
    fireEvent.click(screen.getByTestId('ai-action-polish'));
    expect(screen.getAllByTestId('ai-polish-section').length).toBeGreaterThan(
      0
    );
    fireEvent.click(within(panel).getAllByRole('button', { name: 'Back' })[0]!);
    expect(
      (screen.getByTestId('ai-action-search') as HTMLInputElement).value
    ).toBe('polish');

    // Each mounted screen has its own bar, as before the merge.
    fireEvent.click(screen.getAllByTestId('ai-close')[0]!);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('slides the action in over the list and out again', async () => {
    renderWizard(memoryHost());
    fireEvent.click(screen.getByTestId('ai-action-polish'));
    const layer = () =>
      screen
        .getByTestId('ai-polish-section')
        .closest<HTMLElement>('.absolute')!;
    // Placed off to the right, then moved in with a transition, then at rest.
    expect(layer()).toHaveClass('translate-x-full');
    expect(layer()).not.toHaveClass('transition-transform');
    await waitFor(() => expect(layer()).toHaveClass('translate-x-0'));
    expect(layer()).toHaveClass('transition-transform', 'duration-300');
    // With reduced motion it neither moves nor animates.
    expect(layer()).toHaveClass(
      'motion-reduce:translate-x-0',
      'motion-reduce:transition-none'
    );
    await waitFor(() => expect(layer().className).toBe('absolute inset-0'));
    // The list is still mounted underneath, under its own bar.
    expect(screen.getByTestId('ai-action-list')).toBeTruthy();
    expect(screen.getAllByTestId('ai-close')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    // The screen that was closed slides away, then is dropped.
    await waitFor(() => expect(layer()).toHaveClass('translate-x-full'));
    // With reduced motion a screen that is leaving is not drawn.
    expect(layer()).toHaveClass('motion-reduce:hidden');
    await waitFor(() =>
      expect(screen.queryByTestId('ai-polish-section')).toBeNull()
    );
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  });

  it('shows the test banner and a dismissable error', () => {
    const clearError = vi.fn();
    lib.ai = fakeAi({
      status: { available: true, mode: 'fixture' },
      error: { code: 'AI_FAILED', message: 'It broke.' },
      clearError,
    });
    renderWizard(memoryHost());
    expect(screen.getByTestId('ai-test-banner').textContent).toBe(
      'Test mode — these results are canned samples, not real AI output'
    );
    const error = screen.getByTestId('ai-error');
    expect(error.getAttribute('data-code')).toBe('AI_FAILED');
    expect(error.textContent).toContain('It broke.');
    expect(screen.queryByTestId('ai-panel-consent')).toBeNull();
    fireEvent.click(screen.getByText('Dismiss'));
    expect(clearError).toHaveBeenCalled();
  });

  it('asks for consent, accepts the current version and clears the error', async () => {
    const clearError = vi.fn();
    lib.ai = fakeAi({
      error: { code: 'AI_CONSENT_REQUIRED', message: 'consent' },
      clearError,
    });
    renderWizard(memoryHost());
    expect(screen.getByTestId('ai-panel-consent').textContent).toContain(
      'Use AI on your writing?'
    );
    expect(screen.queryByTestId('ai-error')).toBeNull();
    fireEvent.click(screen.getByTestId('ai-panel-consent-accept'));
    await waitFor(() => expect(clearError).toHaveBeenCalled());
    expect(lib.accept).toHaveBeenCalledWith({ version: 3 });
  });

  it('opens a section of another area with the wizard context', () => {
    const host = memoryHost();
    renderWizard(host);
    fireEvent.click(screen.getByTestId('ai-action-assign-beat'));
    expect(screen.getByTestId('ai-assign-beat-section')).toBeTruthy();
  });
});

describe('coverage review', () => {
  it('reviews the script, and one scene once the scenes before it have summaries', async () => {
    const ai = fakeAi();
    lib.ai = ai;
    const host = memoryHost();
    const [first, second] = host.model.scenes().map(s => String(s.id));
    lib.listSceneSummaries = vi.fn(async () => ({
      scenes: [{ sceneId: first, hasSummary: true, outdated: false }],
    }));
    renderWizard(host);
    fireEvent.click(screen.getByTestId('ai-action-review'));
    const noteEl = screen.getByTestId('ai-review-scope-note');
    expect(noteEl.textContent).toBe(
      'To review one scene, click in it in the script first.'
    );
    expect(noteEl.getAttribute('data-scene-allowed')).toBe('false');
    expect(noteEl.tagName).toBe('P');
    // "Current scene" cannot be chosen until a scene can be reviewed.
    expect(screen.getByTestId('ai-review-scope-scene')).toBeDisabled();

    fireEvent.click(screen.getByTestId('ai-review-button'));
    expect(ai.startReview).toHaveBeenCalledWith();

    caretIn(host, 0);
    await waitFor(() =>
      expect(noteEl.getAttribute('data-scene-allowed')).toBe('true')
    );
    expect(noteEl.textContent).toBe(
      'Current scene: INT. ARCHIVE - NIGHT can also be reviewed on its own.'
    );
    const select = screen.getByTestId('ai-review-scope');
    expect(screen.getByTestId('ai-review-scope-scene')).not.toBeDisabled();
    fireEvent.change(select, { target: { value: 'scene' } });
    expect(noteEl.textContent).toBe(
      'Reviews INT. ARCHIVE - NIGHT in full (it is the first scene). Costs far fewer credits than the complete script.'
    );
    expect(screen.getByTestId('ai-review-button').textContent).toBe(
      'Review this scene'
    );
    fireEvent.click(screen.getByTestId('ai-review-button'));
    expect(ai.startReview).toHaveBeenLastCalledWith(undefined, {
      sceneIds: [first],
      storySoFar: true,
    });
    expect(second).toBeTruthy();
  });

  it('shows progress with Cancel, and the report whose notes jump to their scene', () => {
    const cancel = vi.fn(async () => {});
    lib.ai = fakeAi({
      busy: true,
      cancel,
      job: {
        task: 'coverage',
        status: 'running',
        progress: { stage: 'Reading', done: 1, total: 4 },
      },
      reportCreatedAt: '2026-01-02T03:04:05Z',
      report: {
        scope: { kind: 'scene', heading: '' },
        logline: 'A logline.',
        verdict: 'consider',
        genre: ['Drama'],
        verdictRationale: 'Nearly.',
        summary: 'The summary.',
        strengths: [note('n1', 'Voice')],
        weaknesses: [],
        notesByScene: [
          { sceneId: 'sc1', heading: '', notes: [note('n2', 'Slow')] },
        ],
      },
    });
    const host = memoryHost();
    const { props } = renderWizard(
      host,
      {},
      {
        texts: { aiReport: { verdictConsider: 'Vielleicht' } },
      }
    );
    fireEvent.click(screen.getByTestId('ai-action-review'));
    expect(screen.getByTestId('ai-progress').textContent).toContain(
      'Reading (1/4)'
    );
    expect(
      (screen.getByTestId('ai-review-button') as HTMLButtonElement).disabled
    ).toBe(true);
    fireEvent.click(screen.getByTestId('ai-cancel'));
    expect(cancel).toHaveBeenCalled();

    expect(screen.getByTestId('ai-report-scope').textContent).toBe(
      'Review of one scene: (untitled scene)'
    );
    expect(
      screen.getByTestId('ai-report-scope').getAttribute('data-scope')
    ).toBe('scene');
    expect(screen.getByTestId('ai-verdict').textContent).toBe('Vielleicht');
    expect(screen.getByTestId('ai-report-summary').textContent).toBe(
      'The summary.'
    );
    expect(screen.getByTestId('ai-strengths').textContent).toContain('Voice');
    expect(screen.queryByTestId('ai-weaknesses')).toBeNull();
    expect(screen.getByTestId('ai-scene-heading').textContent).toBe('Scene');
    // The note is a button that carries its scene and a native tooltip.
    const sceneNote = screen.getByTestId('ai-scene-note');
    expect(sceneNote.tagName).toBe('BUTTON');
    expect(sceneNote.getAttribute('data-scene-id')).toBe('sc1');
    expect(sceneNote.getAttribute('title')).toBe('Jump to this scene');
    expect(sceneNote.closest('li')).not.toBeNull();
    expect(screen.getByTestId('ai-strengths').tagName).toBe('SECTION');
    expect(screen.getByTestId('ai-strengths').querySelector('h4')).toBeTruthy();
    fireEvent.click(sceneNote);
    expect(props.onJumpTo).toHaveBeenCalledWith('sc1');
  });

  it('renders a script-wide report on its own', () => {
    const onJumpTo = vi.fn();
    renderWithHost(
      <ReportView
        host={memoryHost()}
        createdAt={null}
        onJumpTo={onJumpTo}
        report={
          {
            verdict: 'pass',
            genre: [],
            summary: 'S',
            strengths: [],
            weaknesses: [note('w1', 'Flat')],
            notesByScene: [],
          } as never
        }
      />
    );
    expect(screen.getByTestId('ai-report-scope').textContent).toBe(
      'Review of the complete script'
    );
    expect(screen.getByTestId('ai-verdict').textContent).toBe('Pass');
    expect(screen.getByTestId('ai-weakness').textContent).toContain('Flat');
  });
});

describe('focused review', () => {
  it('runs the chosen kind, on the current scene when ticked, and shows the result', () => {
    const ai = fakeAi({
      reviewResult: {
        count: 2,
        reviewKind: 'loose-end',
        summary: 'Two threads.',
        verdict: 'consider',
        verdictRationale: 'close',
      },
    });
    lib.ai = ai;
    const host = memoryHost();
    renderWizard(host);
    const sceneId = caretIn(host, 1);
    fireEvent.click(screen.getByTestId('ai-action-focused-review'));
    const button = screen.getByTestId('ai-focused-review-button');
    expect(button.textContent).toBe('Run character review');
    // Each kind is an option the e2e suite picks by its test id.
    for (const kind of ['character', 'pacing', 'loose-end'])
      expect(screen.getByTestId(`ai-review-kind-${kind}`)).toBeTruthy();
    fireEvent.change(screen.getByTestId('ai-review-kind'), {
      target: { value: 'loose-end' },
    });
    expect(button.textContent).toBe('Run loose end review');
    fireEvent.click(button);
    expect(ai.startFocusedReview).toHaveBeenLastCalledWith(
      'loose-end',
      undefined
    );
    const only = screen.getByLabelText('Only the current scene');
    expect(only).toHaveAttribute('type', 'checkbox');
    expect(only).not.toBeChecked();
    fireEvent.click(only);
    expect(only).toBeChecked();
    fireEvent.click(button);
    expect(ai.startFocusedReview).toHaveBeenLastCalledWith('loose-end', {
      sceneIds: [sceneId],
    });
    const result = screen.getByTestId('ai-focused-review-result').textContent;
    expect(result).toContain(
      'Added 2 comments (loose-end). Open the Comments panel to triage them.'
    );
    expect(result).toContain('Verdict: consider — close');
  });
});

describe('polish and trim', () => {
  it('polishes the current scene only', () => {
    const ai = fakeAi();
    lib.ai = ai;
    const host = memoryHost();
    renderWizard(host);
    fireEvent.click(screen.getByTestId('ai-action-polish'));
    expect(screen.getByTestId('ai-polish-scope').textContent).toBe(
      'Scope: Current scene (click in the script to choose a scene)'
    );
    const button = screen.getByTestId('ai-polish-button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    const sceneId = caretIn(host, 1);
    expect(screen.getByTestId('ai-polish-scope').textContent).toBe(
      'Scope: Current scene: EXT. HARBOUR - DAY'
    );
    fireEvent.click(button);
    expect(ai.startPolish).toHaveBeenCalledWith({ sceneIds: [sceneId] });
    expect(screen.queryByTestId('ai-suggestions')).toBeNull();
  });

  it('trims the script without a scene, the scene with one', () => {
    const ai = fakeAi();
    lib.ai = ai;
    const host = memoryHost();
    renderWizard(host);
    fireEvent.click(screen.getByTestId('ai-action-trim'));
    const button = screen.getByTestId('ai-trim-button');
    expect(button.textContent).toBe('Trim the script');
    fireEvent.click(button);
    expect(ai.startTrim).toHaveBeenLastCalledWith(undefined);
    const sceneId = caretIn(host, 0);
    expect(button.textContent).toBe('Trim the current scene');
    fireEvent.click(button);
    expect(ai.startTrim).toHaveBeenLastCalledWith({ sceneIds: [sceneId] });
  });

  it('accepts the ticked suggestions, accepts all, rejects', async () => {
    const ai = fakeAi({
      suggestionSet: suggestionSet(['pending', 'pending', 'accepted']),
    });
    lib.ai = ai;
    const host = memoryHost();
    renderWizard(host);
    fireEvent.click(screen.getByTestId('ai-action-trim'));

    const set = screen.getByTestId('ai-suggestions');
    expect(set.getAttribute('data-set-status')).toBe('open');
    const open = screen.getByTestId('ai-open-suggestions');
    const cards = open.querySelectorAll('[data-testid="ai-suggestion"]');
    expect(cards).toHaveLength(2);
    expect(cards[0]!.getAttribute('data-status')).toBe('pending');
    expect(cards[0]!.getAttribute('data-element-id')).toBe('el-s1');
    expect(cards[0]!.getAttribute('data-suggestion-id')).toBe('s1');
    expect(screen.getByTestId('ai-set-counts').textContent).toBe(
      '1 accepted, 0 rejected, 2 pending'
    );

    // Untick the first: only the second is accepted.
    expect(screen.getByTestId('ai-accept-selected').textContent).toBe('2');
    // Real check boxes, as the e2e suite checks and unchecks them.
    const boxes = within(open).getAllByLabelText('Select suggestion');
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toHaveAttribute('type', 'checkbox');
    expect(boxes[0]).toBeChecked();
    expect(boxes[0]!.closest('label')!.textContent).toBe('Selected');
    fireEvent.click(boxes[0]!);
    expect(boxes[0]).not.toBeChecked();
    expect(open.textContent).toContain('Not selected');
    expect(screen.getByTestId('ai-accept-selected').textContent).toBe('1');
    fireEvent.click(screen.getByTestId('ai-accept-selected'));
    expect(ai.accept).toHaveBeenCalledWith(['s2']);

    fireEvent.click(screen.getByTestId('ai-accept-all'));
    expect(ai.acceptAll).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('ai-reject'));
    expect(ai.reject).toHaveBeenCalled();

    // The decided ones are folded away until asked for.
    const decided = screen.getByTestId('ai-decided');
    expect(decided.textContent).toContain(
      'Already decided (1): 1 accepted, 0 rejected'
    );
    // A `details` the e2e suite opens by its `summary`.
    expect(decided.tagName).toBe('DETAILS');
    expect((decided as HTMLDetailsElement).open).toBe(false);
    expect(decided.querySelector('summary')!.textContent).toBe(
      'Already decided (1): 1 accepted, 0 rejected'
    );
    const folded = decided.querySelector('[data-testid="ai-suggestion"]')!;
    expect(folded.tagName).toBe('LI');
    expect(folded.getAttribute('data-status')).toBe('accepted');
    expect(folded.querySelector('input')).toBeNull();
    expect(open.tagName).toBe('UL');
    expect(screen.getByTestId('ai-suggestion-state').textContent).toBe(
      'Accepted: already in your script'
    );
    await act(async () => {});
  });

  it('marks stale suggestions and offers to run again', async () => {
    const ai = fakeAi({
      suggestionSet: suggestionSet(['pending', 'rejected']),
      staleSuggestionIds: ['s1'],
    });
    lib.ai = ai;
    const host = memoryHost();
    renderWizard(host);
    caretIn(host, 0);
    fireEvent.click(screen.getByTestId('ai-action-polish'));
    expect(screen.getByTestId('ai-stale-message').textContent).toContain(
      'The script changed since these suggestions were made'
    );
    const open = screen.getByTestId('ai-open-suggestions');
    const card = within(open).getByTestId('ai-suggestion');
    expect(card.getAttribute('data-status')).toBe('stale');
    expect(within(card).getByTestId('ai-suggestion-state').textContent).toBe(
      'Out of date: this line changed'
    );
    // Nothing left to accept: the action row is hidden (still in the page).
    expect(
      screen.getByTestId('ai-accept-selected').closest('.hidden')
    ).not.toBeNull();
    fireEvent.click(screen.getByText('Run again'));
    expect(ai.startPolish).toHaveBeenCalledTimes(1);
  });

  it('says when every suggestion is decided, and when a stale accept comes back', async () => {
    const accept = vi.fn(async () => ({ ok: false, reason: 'stale' }));
    lib.ai = fakeAi({ suggestionSet: suggestionSet(['pending']), accept });
    const host = memoryHost();
    const { rerender, props } = renderWizard(host);
    fireEvent.click(screen.getByTestId('ai-action-trim'));
    expect(screen.queryByTestId('ai-stale-message')).toBeNull();
    fireEvent.click(screen.getByTestId('ai-accept-selected'));
    await waitFor(() =>
      expect(screen.getByTestId('ai-stale-message')).toBeTruthy()
    );

    lib.ai = fakeAi({ suggestionSet: suggestionSet(['rejected']) });
    rerender(<AiWizard {...props} />);
    expect(screen.getByTestId('ai-all-decided').textContent).toBe(
      'Every suggestion has been decided. Run it again for new ones.'
    );
  });
});
vi.mock('../src/common/MenuSelect', () => import('./menu-select-stub'));
