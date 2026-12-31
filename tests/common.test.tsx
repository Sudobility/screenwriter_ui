import { act, createEvent, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  ChipSelect,
  CreditPaywallProvider,
  DynamicText,
  IconButton,
  KeyShortcut,
  OutlineButton,
  PanelFrame,
  Section,
  StatusLine,
  TOOLBAR_ICON,
  WordDiff,
  useAiActions,
  useCreditPaywall,
  shortcutCombos,
  useModelTick,
} from '../src';
import { Box, Pressable } from '@sudobility/ui/components';
import { createMemoryHost } from './memory-host';
import { renderWithHost } from './render';

// The engine itself is screenwriter_lib's; here only its paywall wiring is under test.
const engine = vi.hoisted(() => ({
  options: null as null | { openPaywall(): void },
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: (options: { openPaywall(): void }) => {
    engine.options = options;
    return { available: true };
  },
}));

// The React Native sides of the pairs, over stand-ins for its primitives.
vi.mock('react-native', () => {
  const host =
    (kind: string) =>
    ({ children, testID, onPress, style, className, disabled }: any) => (
      <div
        data-rn={kind}
        data-testid={testID}
        className={className}
        style={style}
        onClick={disabled ? undefined : onPress}
      >
        {children}
      </div>
    );
  return {
    View: host('View'),
    Text: host('Text'),
    Pressable: host('Pressable'),
  };
});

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

// A key press reaches the document from whatever has the focus.
const key = (init: KeyboardEventInit) => {
  const e = new KeyboardEvent('keydown', {
    cancelable: true,
    bubbles: true,
    ...init,
  });
  document.body.dispatchEvent(e);
  return e;
};

describe('IconButton', () => {
  it('draws a named icon with its label and presses', () => {
    const onClick = vi.fn();
    renderWithHost(
      <IconButton
        icon='eyeSlash'
        label='Omit scene'
        testId='omit-toggle'
        onClick={onClick}
      />
    );
    const button = screen.getByTestId('omit-toggle');
    expect(button).toHaveAccessibleName('Omit scene');
    expect(button).not.toHaveAttribute('aria-pressed');
    expect(button.querySelector('svg')).not.toBeNull();
    for (const c of TOOLBAR_ICON.split(' ')) expect(button).toHaveClass(c);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('takes the host icon for a name, or a component', () => {
    const Mine = ({ className }: { className?: string }) => (
      <i data-testid='mine' className={className} />
    );
    renderWithHost(
      <IconButton icon='eyeSlash' label='A' onClick={() => {}} />,
      {
        icons: { eyeSlash: Mine },
      }
    );
    expect(screen.getByTestId('mine')).toHaveClass(
      'h-5',
      'w-5',
      'text-foreground'
    );
    renderWithHost(
      <IconButton icon={Mine} label='B' testId='b' onClick={() => {}} />
    );
    expect(screen.getByTestId('b').querySelector('i')).not.toBeNull();
  });

  it('shows the active state, the active classes and a badge', () => {
    const Mine = ({ className }: { className?: string }) => (
      <i data-testid='mine' className={className} />
    );
    renderWithHost(
      <IconButton
        icon={Mine}
        label='Dual'
        testId='dual-toggle'
        active
        activeClassName='bg-accent'
        badge={<b data-testid='badge'>3</b>}
        onClick={() => {}}
      />
    );
    const button = screen.getByTestId('dual-toggle');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveClass('bg-accent');
    expect(screen.getByTestId('mine')).toHaveClass('text-primary-foreground');
    expect(screen.getByTestId('badge')).toHaveTextContent('3');
  });

  it('does not press when disabled', () => {
    const onClick = vi.fn();
    renderWithHost(
      <IconButton
        icon='plus'
        label='Add'
        testId='add'
        disabled
        onClick={onClick}
      />
    );
    expect(screen.getByTestId('add')).toBeDisabled();
    fireEvent.click(screen.getByTestId('add'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keepFocus keeps the focus where it is, and a plain button moves it', () => {
    renderWithHost(
      <>
        <IconButton
          icon='plus'
          label='Keep'
          testId='keep'
          keepFocus
          onClick={() => {}}
        />
        <IconButton
          icon='plus'
          label='Plain'
          testId='plain'
          onClick={() => {}}
        />
      </>
    );
    // fireEvent returns false when the default was prevented.
    expect(fireEvent.mouseDown(screen.getByTestId('keep'))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByTestId('plain'))).toBe(true);
  });
});

describe('PanelFrame', () => {
  it('draws the title bar and the body, and closes', () => {
    const onClose = vi.fn();
    renderWithHost(
      <PanelFrame
        title='Comments'
        subtitle='3 open'
        testId='comments-panel'
        onClose={onClose}
      >
        <Box testID='inside'>{null}</Box>
      </PanelFrame>
    );
    const panel = screen.getByTestId('comments-panel');
    expect(panel).toHaveAttribute('aria-label', 'Comments');
    expect(panel).toHaveTextContent('Comments');
    expect(panel).toHaveTextContent('3 open');
    expect(panel).toContainElement(screen.getByTestId('inside'));
    const close = screen.getByTestId('panel-close');
    expect(close).toHaveAccessibleName('Close');
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
    // The body scrolls inside the panel, under the bar.
    const scroller = screen.getByTestId('inside').parentElement!.parentElement!;
    expect(scroller).toHaveClass('min-h-0', 'flex-1', 'overflow-auto');
    expect(panel).toHaveClass('overflow-hidden', 'print:hidden');
    expect(screen.getByTestId('inside').parentElement).toHaveClass(
      'gap-4',
      'p-3'
    );
  });

  it('takes the close text from the host, a prop over it, and an aria label', () => {
    const { unmount } = renderWithHost(
      <PanelFrame title='T' onClose={() => {}}>
        x
      </PanelFrame>,
      {
        texts: { panelFrame: { close: 'Fermer' } },
      }
    );
    expect(screen.getByTestId('panel-close')).toHaveAccessibleName('Fermer');
    unmount();
    renderWithHost(
      <PanelFrame
        title='T'
        testId='p'
        ariaLabel='Title page'
        closeLabel='Done'
        bodyClassName='p-0'
        onClose={() => {}}
      >
        x
      </PanelFrame>,
      { texts: { panelFrame: { close: 'Fermer' } } }
    );
    expect(screen.getByTestId('panel-close')).toHaveAccessibleName('Done');
    expect(screen.getByTestId('p')).toHaveAttribute('aria-label', 'Title page');
  });
});

describe('WordDiff', () => {
  it('marks deletions on the before side and additions on the after side', () => {
    renderWithHost(
      <>
        <WordDiff before='the quick fox' after='the slow fox' side='before' />
        <WordDiff before='the quick fox' after='the slow fox' side='after' />
      </>
    );
    const before = screen.getByTestId('ai-diff-before');
    const after = screen.getByTestId('ai-diff-after');
    expect(before).toHaveTextContent('the quick fox');
    expect(after).toHaveTextContent('the slow fox');
    // The e2e suite looks for the elements themselves.
    expect(before.tagName).toBe('P');
    expect(before.querySelector('del')).toHaveTextContent('quick');
    expect(before.querySelector('ins')).toBeNull();
    expect(after.querySelector('ins')).toHaveTextContent('slow');
    expect(after.querySelector('ins')).toHaveClass('no-underline');
    expect(after.querySelector('del')).toBeNull();
  });
});

describe('AiNotices', () => {
  it('shows nothing but its container when all is well', () => {
    renderWithHost(<AiNotices ai={ai()} showCredits />);
    expect(screen.getByTestId('ai-notices')).toBeEmptyDOMElement();
  });

  it('shows the test banner unless told not to', () => {
    const { rerender } = renderWithHost(
      <AiNotices ai={ai({ mode: 'fixture' })} />
    );
    expect(screen.getByTestId('ai-action-test-banner')).toHaveTextContent(
      /^Test mode/
    );
    expect(screen.getByTestId('ai-action-test-banner')).toHaveAttribute(
      'role',
      'note'
    );
    rerender(<AiNotices ai={ai({ mode: 'fixture' })} showTestBanner={false} />);
    expect(screen.queryByTestId('ai-action-test-banner')).toBeNull();
  });

  it('says when AI is not configured, only once loaded', () => {
    const { rerender } = renderWithHost(
      <AiNotices ai={ai({ available: false, loaded: false })} />
    );
    expect(screen.queryByTestId('ai-action-unavailable')).toBeNull();
    rerender(<AiNotices ai={ai({ available: false })} />);
    expect(screen.getByTestId('ai-action-unavailable')).toHaveTextContent(
      'AI is not configured'
    );
  });

  it('asks for consent and passes the answer on', () => {
    const state = ai({ needsConsent: true });
    renderWithHost(<AiNotices ai={state} />, {
      texts: { aiNotices: { consentAccept: "D'accord" } },
    });
    const consent = screen.getByTestId('ai-consent');
    expect(consent).toHaveAttribute('role', 'alertdialog');
    expect(consent).toHaveAttribute('aria-label', 'AI consent');
    expect(consent).toHaveTextContent('Use AI on your writing?');
    expect(screen.getByTestId('ai-consent-accept')).toHaveTextContent(
      "D'accord"
    );
    fireEvent.click(screen.getByTestId('ai-consent-accept'));
    expect(state.acceptConsent).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('ai-consent-decline'));
    expect(state.declineConsent).toHaveBeenCalledTimes(1);
  });

  it('shows the error with its code and dismisses it', () => {
    const state = ai({
      error: { code: 'RATE_LIMITED', message: 'Slow down.' },
    });
    renderWithHost(<AiNotices ai={state} />);
    const error = screen.getByTestId('ai-action-error');
    expect(error).toHaveAttribute('role', 'alert');
    expect(error).toHaveAttribute('data-code', 'RATE_LIMITED');
    expect(error).toHaveTextContent('Slow down.');
    fireEvent.click(screen.getByText('Dismiss'));
    expect(state.clearError).toHaveBeenCalledTimes(1);
  });

  it('shows the credit balance when asked', () => {
    const { rerender } = renderWithHost(<AiNotices ai={ai({ credits: 42 })} />);
    expect(screen.queryByTestId('ai-credits')).toBeNull();
    rerender(<AiNotices ai={ai({ credits: 42 })} showCredits />);
    expect(screen.getByTestId('ai-credits')).toHaveTextContent('Credits: 42');
  });
});

describe('AiRunButton and OutlineButton', () => {
  it('runs, and is busy or disabled', () => {
    const onClick = vi.fn();
    const { rerender } = renderWithHost(
      <AiRunButton
        label='Shift tone'
        testID='ai-tone-button'
        onClick={onClick}
      />
    );
    const button = screen.getByTestId('ai-tone-button');
    expect(button).toHaveTextContent('Shift tone');
    expect(button).toHaveClass('bg-primary');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <AiRunButton
        label='Shift tone'
        testID='ai-tone-button'
        busy
        onClick={onClick}
      />
    );
    expect(button).toHaveTextContent('…');
    expect(button).toBeDisabled();
    // The web button's name is what it shows, as the old web buttons' was.
    expect(button).toHaveAccessibleName('…');
    expect(button).not.toHaveAttribute('aria-label');

    rerender(
      <AiRunButton
        label='Shift tone'
        testID='ai-tone-button'
        busy
        busyLabel='Working'
        onClick={onClick}
      />
    );
    expect(button).toHaveTextContent('Working');

    rerender(
      <AiRunButton
        label='Shift tone'
        testID='ai-tone-button'
        disabled
        variant='secondary'
        onClick={onClick}
      />
    );
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Shift tone');
    expect(button).not.toHaveClass('bg-primary');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('takes the busy text from the host', () => {
    renderWithHost(
      <AiRunButton label='Go' testID='go' busy onClick={() => {}} />,
      {
        texts: { aiRun: { busy: 'Wait' } },
      }
    );
    expect(screen.getByTestId('go')).toHaveTextContent('Wait');
  });

  it('draws an outline button', () => {
    const onClick = vi.fn();
    const { rerender } = renderWithHost(
      <OutlineButton label='Undo' testID='undo' onClick={onClick} />
    );
    fireEvent.click(screen.getByTestId('undo'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('undo')).toHaveClass('border-border');
    rerender(
      <OutlineButton label='Undo' testID='undo' disabled onClick={onClick} />
    );
    fireEvent.click(screen.getByTestId('undo'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('ChipSelect', () => {
  const options = ['darker', { value: 'tense', label: 'more tense' }];

  it('as chips: one press per choice', () => {
    const onChange = vi.fn();
    const { rerender } = renderWithHost(
      <ChipSelect
        as='chips'
        options={options}
        value='darker'
        label='Tone'
        testID='ai-tone-select'
        onChange={onChange}
      />
    );
    const group = screen.getByTestId('ai-tone-select');
    expect(group).toHaveAttribute('aria-label', 'Tone');
    expect(group).toHaveTextContent('more tense');
    expect(screen.getByTestId('ai-tone-select-darker')).toHaveClass(
      'bg-primary'
    );
    expect(screen.getByTestId('ai-tone-select-tense')).not.toHaveClass(
      'bg-primary'
    );
    fireEvent.click(screen.getByTestId('ai-tone-select-tense'));
    expect(onChange).toHaveBeenCalledWith('tense');

    rerender(
      <ChipSelect
        as='chips'
        options={options}
        value='tense'
        disabled
        testID='ai-tone-select'
        onChange={onChange}
      />
    );
    expect(screen.getByTestId('ai-tone-select-tense')).toHaveClass(
      'bg-primary'
    );
    fireEvent.click(screen.getByTestId('ai-tone-select-darker'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('on the web: a menu showing the chosen option, under the test id', () => {
    renderWithHost(
      <ChipSelect
        options={options}
        value='tense'
        label='Tone'
        testID='ai-tone-select'
        onChange={() => {}}
      />
    );
    const control = screen.getByTestId('ai-tone-select');
    expect(control.tagName).toBe('BUTTON');
    expect(control).toHaveAttribute('aria-label', 'Tone');
    expect(control).toHaveTextContent('more tense');
    expect(screen.queryByTestId('ai-tone-select-tense')).toBeNull();
  });
});

describe('Section and StatusLine', () => {
  it('draws a titled section with its children', () => {
    renderWithHost(
      <Section
        testID='ai-tone-section'
        title='Tonal pass'
        description='Rewrite the scene.'
      >
        <StatusLine testID='ai-tone-applied'>Applied 2 edits.</StatusLine>
        <StatusLine
          testID='failed'
          tone='error'
          data={{ code: 'X', skip: undefined }}
        >
          No.
        </StatusLine>
      </Section>
    );
    const section = screen.getByTestId('ai-tone-section');
    expect(section).toHaveTextContent('Tonal pass');
    expect(section).toHaveTextContent('Rewrite the scene.');
    expect(screen.getByTestId('ai-tone-applied')).toHaveTextContent(
      'Applied 2 edits.'
    );
    expect(screen.getByTestId('ai-tone-applied')).toHaveAttribute(
      'role',
      'status'
    );
    expect(screen.getByTestId('failed')).toHaveAttribute('role', 'alert');
    expect(screen.getByTestId('failed')).toHaveAttribute('data-code', 'X');
    expect(screen.getByTestId('failed')).not.toHaveAttribute('data-skip');
  });
});

describe('useModelTick', () => {
  it('re-renders when the document changes', () => {
    const host = createMemoryHost();
    function Count() {
      useModelTick(host);
      return (
        <StatusLine testID='count'>{host.model.elements().length}</StatusLine>
      );
    }
    renderWithHost(<Count />);
    const before = Number(screen.getByTestId('count').textContent);
    act(() => {
      host.execute([
        { id: 'element.insert', params: { style: 'st_action', text: 'More.' } },
      ]);
    });
    expect(Number(screen.getByTestId('count').textContent)).toBe(before + 1);
    host.dispose();
  });
});

describe('credit paywall', () => {
  function Opener() {
    const { openPaywall, closePaywall } = useCreditPaywall();
    return (
      <>
        <OutlineButton label='open' testID='open' onClick={openPaywall} />
        <OutlineButton label='close' testID='close' onClick={closePaywall} />
      </>
    );
  }

  it('is a no-op without a provider and calls the app with one', () => {
    const { unmount } = renderWithHost(<Opener />);
    fireEvent.click(screen.getByTestId('open'));
    fireEvent.click(screen.getByTestId('close'));
    unmount();
    const value = { openPaywall: vi.fn(), closePaywall: vi.fn() };
    renderWithHost(
      <CreditPaywallProvider value={value}>
        <Opener />
      </CreditPaywallProvider>
    );
    fireEvent.click(screen.getByTestId('open'));
    fireEvent.click(screen.getByTestId('close'));
    expect(value.openPaywall).toHaveBeenCalledTimes(1);
    expect(value.closePaywall).toHaveBeenCalledTimes(1);
  });

  it('gives useAiActions the paywall opener', () => {
    const value = { openPaywall: vi.fn(), closePaywall: vi.fn() };
    function Probe() {
      const actions = useAiActions();
      return (
        <StatusLine testID='probe'>{String(actions.available)}</StatusLine>
      );
    }
    renderWithHost(
      <CreditPaywallProvider value={value}>
        <Probe />
      </CreditPaywallProvider>
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('true');
    engine.options!.openPaywall();
    expect(value.openPaywall).toHaveBeenCalledTimes(1);
  });
});

describe('KeyShortcut (web)', () => {
  it('matches Ctrl/Cmd+Alt on the physical key', () => {
    const onTrigger = vi.fn();
    const { container } = renderWithHost(
      <KeyShortcut keyName='o' mod alt onTrigger={onTrigger} />
    );
    expect(container).toBeEmptyDOMElement();
    // Alt+O types "ø" on macOS: the code still matches.
    expect(
      key({ code: 'KeyO', key: 'ø', metaKey: true, altKey: true })
        .defaultPrevented
    ).toBe(true);
    expect(
      key({
        code: 'KeyO',
        key: 'o',
        ctrlKey: true,
        altKey: true,
        shiftKey: true,
      }).defaultPrevented
    ).toBe(true);
    expect(onTrigger).toHaveBeenCalledTimes(2);
    expect(
      key({ code: 'KeyO', key: 'o', ctrlKey: true }).defaultPrevented
    ).toBe(false);
    expect(key({ code: 'KeyO', key: 'o', altKey: true }).defaultPrevented).toBe(
      false
    );
    expect(
      key({ code: 'KeyD', key: 'd', ctrlKey: true, altKey: true })
        .defaultPrevented
    ).toBe(false);
    expect(onTrigger).toHaveBeenCalledTimes(2);
  });

  it('matches Ctrl/Cmd+F by name, not with Alt or Shift when excluded', () => {
    const onTrigger = vi.fn();
    renderWithHost(
      <KeyShortcut
        keyName='f'
        mod
        alt={false}
        shift={false}
        onTrigger={onTrigger}
      />
    );
    key({ key: 'F', code: 'KeyF', metaKey: true });
    key({ key: 'f', code: 'KeyF', ctrlKey: true });
    expect(onTrigger).toHaveBeenCalledTimes(2);
    key({ key: 'f', ctrlKey: true, altKey: true });
    key({ key: 'f', ctrlKey: true, shiftKey: true });
    key({ key: 'f' });
    expect(onTrigger).toHaveBeenCalledTimes(2);
  });

  it('reports Shift, and matches a plain key whatever is held', () => {
    const step = vi.fn();
    const close = vi.fn();
    renderWithHost(
      <>
        <KeyShortcut keyName='g' mod alt={false} onTrigger={step} />
        <KeyShortcut keyName='F3' onTrigger={step} />
        <KeyShortcut keyName='Escape' onTrigger={close} />
      </>
    );
    key({ key: 'g', metaKey: true });
    key({ key: 'G', metaKey: true, shiftKey: true });
    key({ key: 'F3' });
    key({ key: 'F3', shiftKey: true });
    expect(step.mock.calls.map(c => c[0].shiftKey)).toEqual([
      false,
      true,
      false,
      true,
    ]);
    expect(key({ key: 'Escape' }).defaultPrevented).toBe(true);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('calls the latest handler, stops when disabled and when unmounted', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderWithHost(
      <KeyShortcut keyName='Escape' onTrigger={first} />
    );
    rerender(<KeyShortcut keyName='Escape' onTrigger={second} />);
    key({ key: 'Escape' });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    rerender(<KeyShortcut keyName='Escape' disabled onTrigger={second} />);
    expect(key({ key: 'Escape' }).defaultPrevented).toBe(false);
    rerender(<KeyShortcut keyName='Escape' onTrigger={second} />);
    key({ key: 'Escape' });
    expect(second).toHaveBeenCalledTimes(2);
    unmount();
    key({ key: 'Escape' });
    expect(second).toHaveBeenCalledTimes(2);
  });
});

describe('the contract leaves the panels are written with (web)', () => {
  it('a Box carries a style that is data, a test id, a role and data attributes', () => {
    renderWithHost(
      <Box
        testID='node'
        role='group'
        aria-label='Beat'
        className='absolute flex flex-col'
        dynamicStyle={{
          backgroundColor: 'rgb(1, 2, 3)',
          left: 10,
          top: 20,
          width: 160,
          minHeight: 64,
          opacity: 0.5,
        }}
        data={{ marked: 3, on: true, off: false, none: undefined }}
      >
        <DynamicText testID='name' color='rgb(4, 5, 6)' className='font-medium'>
          Blue
        </DynamicText>
      </Box>
    );
    const node = screen.getByTestId('node');
    expect(node).toHaveStyle({
      backgroundColor: 'rgb(1, 2, 3)',
      left: '10px',
      top: '20px',
      width: '160px',
      minHeight: '64px',
      opacity: '0.5',
    });
    expect(node).toHaveClass('absolute');
    expect(node).toHaveAttribute('role', 'group');
    expect(node).toHaveAttribute('aria-label', 'Beat');
    expect(node).toHaveAttribute('data-marked', '3');
    expect(node).toHaveAttribute('data-on', 'true');
    // A false flag is written out (the Playwright suite reads it).
    expect(node).toHaveAttribute('data-off', 'false');
    expect(node).not.toHaveAttribute('data-none');
    // The text is an element with exactly its own classes and the colour.
    const name = screen.getByTestId('name');
    expect(name.tagName).toBe('SPAN');
    expect(name.className).toBe('font-medium');
    expect(name).toHaveStyle({ color: 'rgb(4, 5, 6)' });
    expect(name).toHaveTextContent('Blue');
  });

  it('a Pressable keeps the focus on mouse down when asked, and presses', () => {
    const onClick = vi.fn();
    const { rerender } = renderWithHost(
      <Pressable
        testID='fix'
        label='Fix formatting'
        aria-pressed={false}
        keepFocus
        onClick={onClick}
      >
        x
      </Pressable>
    );
    const button = screen.getByTestId('fix');
    const down = createEvent.mouseDown(button);
    fireEvent(button, down);
    expect(down.defaultPrevented).toBe(true);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAccessibleName('Fix formatting');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(
      <Pressable testID='fix' disabled onClick={onClick}>
        x
      </Pressable>
    );
    expect(fireEvent.mouseDown(button)).toBe(true);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('the shared leaves on React Native', () => {
  it('DynamicText is the contract Text, and a run inside inherits from the one around it', async () => {
    vi.resetModules();
    vi.doMock('@sudobility/ui', async importOriginal => ({
      ...(await importOriginal<typeof import('@sudobility/ui')>()),
      UI_PLATFORM: 'ios',
    }));
    const native = await import('../src/common/DynamicText');
    renderWithHost(
      <native.DynamicText
        testID='outer'
        className='mt-2 text-xs font-semibold text-muted-foreground'
        color='rgb(4, 5, 6)'
      >
        <native.DynamicText testID='inner' className='underline'>
          Blue
        </native.DynamicText>
      </native.DynamicText>
    );
    vi.doUnmock('@sudobility/ui');
    expect(screen.getByTestId('outer')).toHaveStyle({ color: 'rgb(4, 5, 6)' });
    // A run of its own is a contract `Text` under its classes.
    expect(screen.getByTestId('outer')).toHaveClass(
      'font-sans',
      'text-xs',
      'font-semibold'
    );
    // A run inside is a bare `Text`: exactly its classes, so it takes the
    // size, weight and colour around it (React Native's text inheritance).
    const inner = screen.getByTestId('inner');
    expect(inner.className).toBe('underline');
    expect(screen.getByTestId('outer')).toContainElement(inner);
  });

  it('shortcutCombos spells out "either" and "Ctrl or Cmd" for the contract hook', () => {
    expect(
      shortcutCombos({ keyName: 'f', mod: true, alt: false, shift: false })
    ).toEqual(['ctrl+f', 'meta+f']);
    expect(shortcutCombos({ keyName: 'o', mod: true, alt: true })).toEqual([
      'ctrl+alt+o',
      'ctrl+alt+shift+o',
      'meta+alt+o',
      'meta+alt+shift+o',
    ]);
    expect(shortcutCombos({ keyName: 'F3' })).toHaveLength(12);
  });
});
