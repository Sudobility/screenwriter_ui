// The React Native branches of the `aitext` sections: what the old native
// library did where it differed from the web's. `UI_PLATFORM` is React
// Native's here; the components are still drawn with the web's stand-ins.
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  AlternatesSection,
  AssistantSection,
  LoglineSynopsisSection,
  ToneSection,
  VoiceProfileBox,
} from '../src';
import { createMemoryHost } from './memory-host';
import { renderWithHost } from './render';

vi.mock('@sudobility/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui')>()),
  UI_PLATFORM: 'ios',
}));

const engine = vi.hoisted(() => ({
  ai: null as unknown,
  client: {} as Record<string, (...args: any[]) => unknown>,
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => engine.ai,
}));

function answers(method: string, result: unknown) {
  engine.client[method] = vi.fn(async () => ({ result }));
}

beforeEach(() => {
  engine.client = {};
  engine.ai = {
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
    run: (async (call: (client: unknown) => Promise<unknown>) =>
      call(engine.client)) as AiActions['run'],
  } satisfies AiActions;
});

const pitch = {
  logline: 'A writer cannot end her script.',
  genre: ['Drama'],
  synopsis: 'Maya writes.',
  treatment: 'Act one...',
};

describe('aitext on React Native', () => {
  it('Logline: no Copy control unless the app passes onCopy', async () => {
    // A clipboard is there (the app has the module), yet nothing is offered.
    vi.stubGlobal('navigator', {
      ...navigator,
      clipboard: { writeText: vi.fn(async () => {}) },
    });
    try {
      answers('loglineSynopsis', pitch);
      const host = createMemoryHost();
      const view = renderWithHost(<LoglineSynopsisSection host={host} />);
      fireEvent.click(screen.getByTestId('ai-logline-button'));
      await screen.findByTestId('ai-logline-result');
      expect(screen.queryByTestId('ai-logline-logline-copy')).toBeNull();
      // The run button takes the section's width.
      expect(screen.getByTestId('ai-logline-button')).not.toHaveClass(
        'self-start'
      );

      const onCopy = vi.fn();
      view.rerender(<LoglineSynopsisSection host={host} onCopy={onCopy} />);
      fireEvent.click(screen.getByTestId('ai-logline-logline-copy'));
      expect(onCopy).toHaveBeenCalledWith(pitch.logline);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('Tone: chips over a full-width button', () => {
    renderWithHost(
      <ToneSection host={createMemoryHost()} onJumpTo={() => {}} />
    );
    const chips = screen.getByTestId('ai-tone-select');
    expect(chips).toHaveAttribute('role', 'group');
    expect(screen.getByTestId('ai-tone-select-darker')).toBeInTheDocument();
    const controls = screen.getByTestId('ai-tone-button').parentElement!;
    expect(controls).toHaveClass('flex-col');
    expect(controls).toContainElement(chips);
  });

  it('Alternates: a full-width run button and roomier options', async () => {
    const host = createMemoryHost();
    answers('lineAlternates', { alternates: ['Twelve tries.'] });
    renderWithHost(<AlternatesSection host={host} onJumpTo={() => {}} />);
    const line = host.model
      .elements()
      .find(e => e.text.plain.startsWith('Twelve'))!;
    getSelectionStore(host).set({
      anchor: { elementId: line.id, offset: 0 },
      head: { elementId: line.id, offset: 0 },
    } as never);
    const run = await screen.findByTestId('ai-alternates-button');
    expect(run).not.toHaveClass('self-start');
    fireEvent.click(run);
    expect(await screen.findByTestId('ai-alternates-option')).toHaveClass(
      'p-2'
    );
  });

  it('Assistant: a cited scene is named by why it is cited', async () => {
    const host = createMemoryHost();
    const sceneId = String(host.model.scenes()[0]!.id);
    answers('assistant', {
      answer: 'Maya does.',
      references: [{ sceneId, why: 'She is alone here' }],
    });
    renderWithHost(<AssistantSection host={host} onJumpTo={() => {}} />);
    fireEvent.change(screen.getByTestId('ai-assistant-input'), {
      target: { value: 'Who writes?' },
    });
    fireEvent.click(screen.getByTestId('ai-assistant-send'));
    const ref = await screen.findByTestId('ai-assistant-ref');
    expect(ref).toHaveAttribute('aria-label', 'She is alone here');
    // The transcript: a box around a scroll view, not a list that scrolls.
    expect(screen.getByTestId('ai-assistant-messages').tagName).toBe('DIV');
  });

  it('Voice profile: full-width button, selectable text', () => {
    renderWithHost(
      <VoiceProfileBox
        host={createMemoryHost()}
        name='Maya'
        aliases={[]}
        value={{ summary: 'Dry.' } as never}
        onChange={() => {}}
      />
    );
    expect(screen.getByTestId('voice-profile-generate')).not.toHaveClass(
      'self-start'
    );
    expect(screen.getByTestId('voice-profile-view')).toHaveClass('gap-1.5');
  });
});
