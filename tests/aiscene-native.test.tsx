// The aiscene sections as React Native has them: its own wording, layout
// choices and clipboard behaviour. `UI_PLATFORM` is the only thing replaced;
// the contract stays on its web side, which jsdom can draw.
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import {
  DEFAULT_SCREENWRITER_TEXTS,
  InsertShotsSection,
  PolishSceneSection,
  ScriptBreakdownSection,
  SmartPasteSection,
} from '../src';
import { TensionChart } from '../src/aiscene/TensionChart';
import { createMemoryHost } from './memory-host';
import { renderWithHost } from './render';

vi.mock('@sudobility/ui', () => ({ UI_PLATFORM: 'ios' }));

const lib = vi.hoisted(() => ({
  ai: null as unknown,
  runScriptBreakdown: vi.fn(),
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => lib.ai,
  runScriptBreakdown: lib.runScriptBreakdown,
}));

const ai: AiActions = {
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
};

beforeEach(() => {
  vi.clearAllMocks();
  lib.ai = ai;
});

describe('aiscene on React Native', () => {
  it('keeps its own default wording', () => {
    const t = DEFAULT_SCREENWRITER_TEXTS;
    expect(t.aiScene.chooseScene).toBe('Tap in the script to choose a scene.');
    expect(t.assignBeat.noBeats).toBe(
      'No beats yet. Open the Beats page and add beats first, from a template or your own.'
    );
    expect(t.tensionCurve.blurb).toContain('Tap a point');
    expect(t.polishDialogue.noSkeleton).toContain(
      'Add details for better results.'
    );
    expect(t.smartPaste.blurb).toBe(
      'Choose what your text is. The AI reads it and you review the result before anything is written.'
    );
    expect(t.smartPaste.boxLabel).toBe('Paste or type the text here');
    expect(t.smartPaste.boxPlaceholder).toBe('');
    expect(t.smartPaste.reread).toBe('Read clipboard');
    expect(t.smartPaste.clipEmpty).toBe(
      'The clipboard has no text. Paste or type it below.'
    );
    expect(t.smartPaste.clipDenied).toBe(
      'Could not read the clipboard. Paste or type the text below.'
    );
    expect(t.smartPaste.wordsPlainOther).toBe('{count} words');
    expect(t.smartPaste.wordsStyledOther).toBe('{count} words, styled text');
    expect(t.smartPaste.tooLongWords).not.toContain('Copy a smaller part');
    expect(t.smartPaste.targetEnd).toContain('(tap in the script');
  });

  it('scope is a row of chips, none greyed out; without a scene the hint stands alone; the run button fills the width', () => {
    const host = createMemoryHost();
    renderWithHost(<InsertShotsSection host={host} scene={null} />);
    expect(screen.getByTestId('ai-insert-shots-scope-scene')).toBeEnabled();
    expect(
      screen.getByText('Tap in the script to choose a scene.')
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Scene:/)).toBeNull();
    expect(screen.getByTestId('ai-insert-shots-run')).not.toHaveClass(
      'self-start'
    );
  });

  it('PolishScene: the hint alone as the scope line', () => {
    const host = createMemoryHost();
    renderWithHost(<PolishSceneSection host={host} scene={null} />);
    expect(screen.getByTestId('ai-polish-scene-scope').textContent).toBe(
      'Tap in the script to choose a scene.'
    );
  });

  it('SmartPaste: choosing a kind does not read the clipboard; "Read clipboard" does, and an empty one keeps the typed text', async () => {
    const host = createMemoryHost();
    const readClipboard = vi.fn(async () => ({ text: '', styled: false }));
    renderWithHost(
      <SmartPasteSection
        host={host}
        scene={null}
        onInserted={vi.fn()}
        readClipboard={readClipboard}
      />
    );
    fireEvent.click(screen.getByTestId('smart-paste-select-plots'));
    expect(readClipboard).not.toHaveBeenCalled();
    // The box is there at once, to type or paste into.
    expect(screen.getByText('Paste or type the text here')).toBeInTheDocument();
    expect(screen.getByTestId('smart-paste-reread')).toHaveTextContent(
      'Read clipboard'
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId('smart-paste-reread'));
    });
    expect(readClipboard).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('smart-paste-clip-error')).toHaveTextContent(
      'The clipboard has no text. Paste or type it below.'
    );
    readClipboard.mockResolvedValueOnce({ text: 'A plot. Two.', styled: true });
    await act(async () => {
      fireEvent.click(screen.getByTestId('smart-paste-reread'));
    });
    expect(screen.queryByTestId('smart-paste-clip-error')).toBeNull();
    expect(screen.getByTestId('smart-paste-words')).toHaveTextContent(
      '3 words, styled text'
    );
    // No read-only excerpt: the text stays editable in the box.
    expect(screen.queryByTestId('smart-paste-excerpt')).toBeNull();
  });

  it('ScriptBreakdown: Copy only when the app passes onCopy', async () => {
    const host = createMemoryHost({
      seed: [
        { style: 'st_scene_heading', text: 'INT. ARCHIVE - NIGHT' },
        { style: 'st_action', text: 'Dust.' },
      ],
    });
    const id = String(host.model.scenes()[0]!.id);
    lib.runScriptBreakdown.mockResolvedValue({
      status: 'ok',
      result: {
        scenes: [
          { sceneId: id, elements: [{ category: 'props', items: ['Lamp'] }] },
        ],
      },
    });
    const view = renderWithHost(
      <ScriptBreakdownSection host={host} onJumpTo={vi.fn()} />
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId('ai-breakdown-button'));
    });
    expect(screen.getByTestId('ai-breakdown-result')).toBeInTheDocument();
    expect(screen.queryByTestId('ai-breakdown-copy')).toBeNull();
    const onCopy = vi.fn();
    view.rerender(
      <ScriptBreakdownSection host={host} onJumpTo={vi.fn()} onCopy={onCopy} />
    );
    fireEvent.click(screen.getByTestId('ai-breakdown-copy'));
    expect(onCopy).toHaveBeenCalledWith('INT. ARCHIVE - NIGHT\n  Props: Lamp');
  });

  it('SmartPaste: what is typed in the box is the text, never styled, and a paste is left to the field', async () => {
    renderWithHost(
      <SmartPasteSection
        host={createMemoryHost()}
        scene={null}
        onInserted={vi.fn()}
        readClipboard={vi.fn(async () => ({ text: 'So far', styled: true }))}
      />
    );
    fireEvent.click(screen.getByTestId('smart-paste-select-plots'));
    await act(async () => {
      fireEvent.click(screen.getByTestId('smart-paste-reread'));
    });
    const box = screen.getByTestId('smart-paste-box');
    expect(box).toHaveValue('So far');
    expect(box).toHaveAttribute('aria-label', 'Paste or type the text here');
    fireEvent.change(box, { target: { value: 'So far, so good' } });
    expect(box).toHaveValue('So far, so good');
    expect(screen.getByTestId('smart-paste-words')).toHaveTextContent(
      '4 words'
    );
    // Emptied: not a failed paste.
    fireEvent.change(box, { target: { value: '' } });
    expect(screen.queryByTestId('smart-paste-clip-error')).toBeNull();
  });

  it('TensionChart: the same drawing in the theme colours as text colours, bigger dots', () => {
    const onSelect = vi.fn();
    renderWithHost(
      <TensionChart
        label='Tension curve'
        onSelect={onSelect}
        points={[
          {
            sceneId: 's1',
            intensity: 4,
            x: 8,
            y: 35.5,
            title: 'One',
            low: false,
          },
          {
            sceneId: 's2',
            intensity: 2,
            x: 312,
            y: 86.5,
            title: 'Two',
            low: true,
          },
        ]}
      />
    );
    const chart = screen.getByTestId('ai-tension-chart');
    expect(chart).toHaveAttribute('aria-label', 'Tension curve');
    expect(chart).toHaveAttribute('viewBox', '0 0 320 120');
    expect(chart).toHaveAttribute('height', '120');
    const dots = screen.getAllByTestId('ai-tension-point');
    expect(dots).toHaveLength(2);
    // React Native shapes have no fill classes: `currentColor` of a text colour.
    expect(dots[0]).toHaveClass('text-primary');
    expect(dots[1]).toHaveClass('text-destructive');
    expect(dots[1]).toHaveAttribute('fill', 'currentColor');
    expect(dots[1]).toHaveAttribute('r', '5');
    // What a point says (React Native's accessible name; an SVG title here).
    expect(dots[1]!.querySelector('title')).toHaveTextContent('Two');
    // Five grid lines and one curve through both points.
    expect(chart.querySelectorAll('line.text-border')).toHaveLength(5);
    expect(chart.querySelector('polyline')).toHaveAttribute(
      'points',
      '8,35.5 312,86.5'
    );
    fireEvent.click(dots[1]!);
    expect(onSelect).toHaveBeenCalledWith('s2');
  });
});
