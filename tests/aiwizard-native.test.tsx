// The React Native branches of the AI wizard and the common controls: what
// the old native library did where it differed from the web's. `UI_PLATFORM`
// is React Native's here, the panel's scroller is its `.native` side over
// stand-ins for React Native's primitives, and the rest is drawn with the
// web's stand-ins.
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  AiRunButton,
  AiWizard,
  ChipSelect,
  IconButton,
  PanelFrame,
  WordDiff,
  type AiHook,
} from '../src';
import {
  createMemoryHost,
  type MemoryHost,
  type SeedElement,
} from './memory-host';
import { renderWithHost } from './render';

vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));
vi.mock('react-native', () => {
  const host =
    (kind: string) =>
    ({
      children,
      testID,
      onPress,
      className,
      contentContainerClassName,
      accessibilityLabel,
      accessibilityRole,
      disabled,
    }: any) => (
      <div
        data-rn={kind}
        data-testid={testID}
        className={className}
        data-content-class={contentContainerClassName}
        aria-label={accessibilityLabel}
        role={accessibilityRole}
        onClick={disabled ? undefined : onPress}
      >
        {children}
      </div>
    );
  return {
    View: host('View'),
    Text: host('Text'),
    Pressable: host('Pressable'),
    ScrollView: host('ScrollView'),
  };
});
vi.mock('../src/common/MenuSelect', () => import('./menu-select-stub'));

const lib = vi.hoisted(() => ({
  ai: null as unknown,
  actions: null as unknown,
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAi: () => lib.ai,
  useAiActions: () => lib.actions,
  useScreenwriter: () => ({
    client: { listSceneSummaries: async () => ({ scenes: [] }) },
  }),
}));
vi.mock('@sudobility/screenwriter_client', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_client')>()),
  useAiConsent: () => ({ data: { currentVersion: 3 } }),
  useAcceptAiConsent: () => ({
    isPending: false,
    mutateAsync: async () => ({}),
  }),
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
    jobKind: null,
    review: null,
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
];
const hosts: MemoryHost[] = [];
function memoryHost() {
  const host = createMemoryHost({ seed: SEED });
  hosts.push(host);
  return host;
}
function renderWizard(host: MemoryHost) {
  const props = {
    onJumpTo: vi.fn(),
    onViewStoryboard: vi.fn(),
    onClose: vi.fn(),
  };
  renderWithHost(<AiWizard documentId='doc-1' host={host} {...props} />);
  return props;
}
function suggestion(id: string, status: string) {
  return {
    id,
    elementId: `el-${id}`,
    status,
    before: 'the quick fox',
    after: 'the slow fox',
    rationale: 'Tighter.',
  };
}

beforeEach(() => {
  lib.ai = fakeAi();
  lib.actions = fakeActions();
});
afterEach(() => {
  hosts.splice(0).forEach(h => h.dispose());
});

describe('the AI wizard on React Native', () => {
  it('shows one screen at a time under one bar, with Back and Close', () => {
    const props = renderWizard(memoryHost());
    const panel = screen.getByTestId('ai-panel');
    expect(panel).toHaveAttribute('aria-label', 'AI');
    expect(screen.queryByTestId('ai-back')).toBeNull();
    // The body scrolls, padded, a gap between its parts.
    // (The contract's `ScrollArea` around a box with the content's classes.)
    const content = panel.querySelector('.overflow-y-auto > div')!;
    expect(content.className).toBe('gap-3 p-3');
    expect(content.parentElement).toHaveClass('min-h-0', 'flex-1');

    const row = screen.getByTestId('ai-action-polish');
    // A row is named by its title, and ends in a chevron icon.
    expect(row).toHaveAccessibleName('Polish dialogue');
    expect(row.textContent).not.toContain('›');
    fireEvent.click(row);
    expect(screen.getByTestId('ai-polish-section')).toBeTruthy();
    expect(screen.queryByTestId('ai-action-list')).toBeNull();
    expect(screen.getAllByTestId('ai-close')).toHaveLength(1);

    const back = screen.getByTestId('ai-back');
    expect(back).toHaveAccessibleName('Back');
    expect(back).toHaveClass('h-8', 'w-8', 'rounded-md');
    fireEvent.click(back);
    expect(screen.getByTestId('ai-action-list')).toBeTruthy();
    expect(screen.queryByTestId('ai-polish-section')).toBeNull();

    fireEvent.click(screen.getByTestId('ai-close'));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('says "tap", and lets "Current scene" be chosen before a scene is', () => {
    renderWizard(memoryHost());
    fireEvent.click(screen.getByTestId('ai-action-review'));
    expect(screen.getByTestId('ai-review-scope-note').textContent).toBe(
      'To review one scene, tap in it in the script first.'
    );
    // Chips, none greyed out.
    expect(screen.getByTestId('ai-review-scope')).toHaveAttribute(
      'role',
      'group'
    );
    expect(screen.getByTestId('ai-review-scope-scene')).not.toBeDisabled();

    fireEvent.click(screen.getByTestId('ai-back'));
    fireEvent.click(screen.getByTestId('ai-action-polish'));
    expect(screen.getByTestId('ai-polish-scope').textContent).toBe(
      'Scope: Current scene (tap in the script to choose a scene)'
    );
  });

  it('lists the decided suggestions open, and offers full-size secondary buttons', () => {
    const host = memoryHost();
    lib.ai = fakeAi({
      suggestionSet: {
        id: 'set-1',
        status: 'open',
        counts: { accepted: 1, rejected: 0, pending: 1, stale: 1 },
        suggestions: [
          suggestion('s1', 'pending'),
          suggestion('s2', 'accepted'),
        ],
      },
      staleSuggestionIds: ['s1'],
    });
    renderWizard(host);
    act(() => {
      const at = { elementId: String(host.model.scenes()[0]!.id), offset: 0 };
      getSelectionStore(host).set({ anchor: at, head: at } as never);
    });
    fireEvent.click(screen.getByTestId('ai-action-polish'));

    const decided = screen.getByTestId('ai-decided');
    expect(decided.tagName).not.toBe('DETAILS');
    expect(decided.textContent).toContain(
      'Already decided (1): 1 accepted, 0 rejected'
    );
    expect(
      within(decided).getByTestId('ai-suggestion').getAttribute('data-status')
    ).toBe('accepted');
    // Nothing pending: the action row is not drawn at all.
    expect(screen.queryByTestId('ai-accept-selected')).toBeNull();
    // "Run again" is the outlined twin of the run button.
    expect(screen.getByText('Run again').closest('button')).toHaveClass(
      'px-3',
      'py-1.5'
    );
  });
});

describe('the common controls on React Native', () => {
  it('IconButton: no border, a larger radius, dimmed when disabled', () => {
    renderWithHost(
      <IconButton
        icon='xMark'
        label='Close'
        testId='x'
        disabled
        onClick={() => {}}
      />
    );
    const button = screen.getByTestId('x');
    expect(button).toHaveClass('h-9', 'w-9', 'rounded-md', 'opacity-40');
    expect(button).not.toHaveClass('border');
  });

  it('AiRunButton: a taller touch target, the secondary as wide as the primary', () => {
    renderWithHost(
      <>
        <AiRunButton label='Run' testID='run' onClick={() => {}} />
        <AiRunButton
          label='Not now'
          testID='later'
          variant='secondary'
          onClick={() => {}}
        />
      </>
    );
    expect(screen.getByTestId('run')).toHaveClass('px-3', 'py-1.5');
    expect(screen.getByTestId('later')).toHaveClass('px-3', 'py-1.5');
  });

  it('ChipSelect: chips are buttons that say which is selected', () => {
    const onChange = vi.fn();
    renderWithHost(
      <ChipSelect
        testID='tone'
        label='Tone'
        value='a'
        onChange={onChange}
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
      />
    );
    expect(screen.getByTestId('tone-a')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByTestId('tone-b')).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByTestId('tone-b')).toHaveClass('rounded-full', 'px-3');
    fireEvent.click(screen.getByTestId('tone-b'));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('WordDiff: tinted runs', () => {
    renderWithHost(
      <WordDiff before='the quick fox' after='the slow fox' side='before' />
    );
    const diff = screen.getByTestId('ai-diff-before');
    expect(diff).toHaveClass('text-[13px]');
    expect(diff.querySelector('.text-destructive')).toHaveTextContent('quick');
  });

  it('PanelFrame: its own bar over a scroll view', () => {
    const onClose = vi.fn();
    renderWithHost(
      <PanelFrame
        title='Comments'
        subtitle='3 open'
        testId='p'
        onClose={onClose}
      >
        <span data-testid='inside' />
      </PanelFrame>
    );
    const panel = screen.getByTestId('p');
    expect(panel).toHaveAttribute('aria-label', 'Comments');
    expect(panel).toHaveTextContent('Comments3 open');
    const content = screen.getByTestId('inside').parentElement!;
    expect(content.className).toBe('gap-4 p-3');
    expect(content.parentElement).toHaveClass('overflow-y-auto', 'flex-1');
    const close = screen.getByTestId('panel-close');
    expect(close).toHaveAccessibleName('Close');
    expect(close).toHaveClass('h-8', 'w-8');
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
