import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import { getSelectionStore } from '@sudobility/writing_ui';
import {
  AgentActSection,
  AlternatesSection,
  AssistantSection,
  CharacterInterviewBox,
  DEFAULT_SCREENWRITER_TEXTS,
  GenerateSkeletonBox,
  LoglineSynopsisSection,
  TONES,
  ToneSection,
  VoiceProfileBox,
  describeAgentOperation,
} from '../src';
import { Field } from '../src/common/Field';
import { createMemoryHost, type MemoryHost } from './memory-host';
import { renderWithHost } from './render';

// The boundary: the real flows of screenwriter_lib run against a real
// document; only the AI engine (`useAiActions`) is replaced, by one whose
// `run` hands the flow's call a stand-in API client.
const engine = vi.hoisted(() => ({
  ai: null as unknown,
  client: {} as Record<string, (...args: any[]) => unknown>,
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_lib')>()),
  useAiActions: () => engine.ai,
}));

/** The canned answer of one API method; returns the spy to read its request. */
function answers(method: string, result: unknown) {
  const spy = vi.fn(async (_request: any) => ({ result }));
  engine.client[method] = spy;
  return spy;
}

function useAi(over: Partial<AiActions> = {}) {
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
    run: vi.fn(async (call: (client: any) => Promise<any>) =>
      call(engine.client)
    ) as AiActions['run'],
    ...over,
  } satisfies AiActions as AiActions;
}

const idOf = (host: MemoryHost, role: string) =>
  String(host.model.elements().find(e => e.role === role)!.id);
const textOf = (host: MemoryHost, role: string) =>
  host.model.elements().find(e => e.role === role)!.text.plain;
const sceneIdOf = (host: MemoryHost) => String(host.model.scenes()[0].id);

const type = (testId: string, value: string) =>
  fireEvent.change(screen.getByTestId(testId), { target: { value } });

beforeEach(() => {
  engine.client = {};
  useAi();
});

describe('AgentActSection', () => {
  const proposal = (host: MemoryHost) => ({
    message: 'Two steps.',
    operations: [
      {
        kind: 'comment',
        sceneId: sceneIdOf(host),
        category: 'pacing',
        body: 'Slow start',
        suggestion: 'Open later',
      },
      { kind: 'rename-character', from: 'Maya', to: 'Mia' },
    ],
  });

  it('proposes operations and applies each one to the document', async () => {
    const host = createMemoryHost();
    const agentAct = answers('agentAct', proposal(host));
    const onJumpTo = vi.fn();
    renderWithHost(<AgentActSection host={host} onJumpTo={onJumpTo} />);

    expect(screen.getByText('Ask the AI to act')).toBeInTheDocument();
    expect(screen.getByTestId('ai-agent-propose')).toBeDisabled();
    type('ai-agent-input', ' Flag pacing and rename Maya ');
    fireEvent.keyDown(screen.getByTestId('ai-agent-input'), { key: 'Enter' });

    await screen.findByTestId('ai-agent-result');
    expect(agentAct.mock.calls[0][0].instruction).toBe(
      'Flag pacing and rename Maya'
    );
    expect(screen.getByTestId('ai-agent-message')).toHaveTextContent(
      'Two steps.'
    );
    const ops = screen.getAllByTestId('ai-agent-op');
    expect(ops.map(o => o.getAttribute('data-kind'))).toEqual([
      'comment',
      'rename-character',
    ]);
    expect(ops[0]).toHaveTextContent(
      'Comment (pacing): Slow start — Open later'
    );
    expect(ops[1]).toHaveTextContent(
      'Rename character “Maya” → “Mia” everywhere'
    );

    const apply = screen.getAllByTestId('ai-agent-op-apply');
    fireEvent.click(apply[0]);
    expect(screen.getByTestId('ai-agent-op-done')).toHaveTextContent(
      '✓ Comment added.'
    );
    // As the old web library: a list of items, the outcome a span on the
    // description's own line.
    expect(ops[0]!.tagName).toBe('LI');
    expect(ops[0]!.parentElement!.tagName).toBe('UL');
    expect(screen.getByTestId('ai-agent-op-done').tagName).toBe('SPAN');
    expect(ops[0]).toHaveTextContent(
      'Comment (pacing): Slow start — Open later✓ Comment added.'
    );
    expect(onJumpTo).toHaveBeenCalledWith(sceneIdOf(host));
    expect(apply[0]).toBeDisabled();

    fireEvent.click(apply[1]);
    expect(textOf(host, 'character')).toBe('MIA');
    expect(screen.getAllByTestId('ai-agent-op-done')[1]).toHaveTextContent(
      'Renamed 1 cue.'
    );
    expect(onJumpTo).toHaveBeenCalledTimes(1);
  });

  it('says so when nothing is proposed, and does not run unavailable', async () => {
    const host = createMemoryHost();
    answers('agentAct', { message: 'Nothing to do.', operations: [] });
    const view = renderWithHost(
      <AgentActSection host={host} onJumpTo={() => {}} />
    );
    type('ai-agent-input', 'x');
    fireEvent.click(screen.getByTestId('ai-agent-propose'));
    expect(await screen.findByText('No actions proposed.')).toBeInTheDocument();
    expect(screen.queryByTestId('ai-agent-op')).toBeNull();

    useAi({ available: false });
    view.rerender(<AgentActSection host={host} onJumpTo={() => {}} />);
    expect(screen.getByTestId('ai-agent-propose')).toBeDisabled();
    expect(screen.getByTestId('ai-action-unavailable')).toBeInTheDocument();
  });

  it('takes its texts from the host', () => {
    renderWithHost(
      <AgentActSection host={createMemoryHost()} onJumpTo={() => {}} />,
      { texts: { agentAct: { heading: 'Agir', propose: 'Proposer' } } }
    );
    expect(screen.getByText('Agir')).toBeInTheDocument();
    expect(screen.getByTestId('ai-agent-propose')).toHaveTextContent(
      'Proposer'
    );
    expect(
      describeAgentOperation(
        { kind: 'rename-character', from: 'A', to: 'B' },
        {
          ...DEFAULT_SCREENWRITER_TEXTS.agentAct,
          rename: '{from} devient {to}',
        }
      )
    ).toBe('A devient B');
  });
});

describe('AlternatesSection', () => {
  const caretOn = (host: MemoryHost, role: string) => {
    const at = { elementId: idOf(host, role), offset: 0 } as any;
    act(() => getSelectionStore(host).set({ anchor: at, head: at }));
  };

  it('asks for the caret first', async () => {
    const host = createMemoryHost();
    const lineAlternates = answers('lineAlternates', { alternates: ['x'] });
    renderWithHost(<AlternatesSection host={host} onJumpTo={() => {}} />);
    fireEvent.click(screen.getByTestId('ai-alternates-button'));
    expect(await screen.findByTestId('ai-alternates-msg')).toHaveTextContent(
      'Put the caret on a line first.'
    );
    expect(lineAlternates).not.toHaveBeenCalled();
  });

  it('replaces the line under the caret with the chosen alternate', async () => {
    const host = createMemoryHost();
    const lineAlternates = answers('lineAlternates', {
      alternates: ['Twelve tries.', 'A dozen drafts.'],
    });
    const onJumpTo = vi.fn();
    renderWithHost(<AlternatesSection host={host} onJumpTo={onJumpTo} />);
    caretOn(host, 'dialogue');
    fireEvent.click(screen.getByTestId('ai-alternates-button'));

    const options = await screen.findAllByTestId('ai-alternates-option');
    expect(lineAlternates.mock.calls[0][0].targetId).toBe(
      idOf(host, 'dialogue')
    );
    expect(options.map(o => o.textContent)).toEqual([
      'Twelve tries.',
      'A dozen drafts.',
    ]);
    // A list of buttons, the run button as wide as its label.
    expect(screen.getByTestId('ai-alternates-options').tagName).toBe('UL');
    expect(options[0]!.parentElement!.tagName).toBe('LI');
    expect(screen.getByTestId('ai-alternates-button')).toHaveClass(
      'self-start'
    );
    fireEvent.click(options[1]);
    expect(textOf(host, 'dialogue')).toBe('A dozen drafts.');
    expect(screen.getByTestId('ai-alternates-msg')).toHaveTextContent(
      'Line replaced.'
    );
    expect(onJumpTo).toHaveBeenCalledWith(sceneIdOf(host));
    expect(screen.queryByTestId('ai-alternates-options')).toBeNull();
  });

  it('refuses when the line changed since the AI saw it', async () => {
    const host = createMemoryHost();
    answers('lineAlternates', { alternates: ['Other.'] });
    const onJumpTo = vi.fn();
    renderWithHost(<AlternatesSection host={host} onJumpTo={onJumpTo} />, {
      texts: { alternates: { stale: 'Changed!' } },
    });
    caretOn(host, 'dialogue');
    fireEvent.click(screen.getByTestId('ai-alternates-button'));
    const option = await screen.findByTestId('ai-alternates-option');
    const id = idOf(host, 'dialogue') as any;
    act(() => {
      host.execute([
        {
          id: 'text.replaceRange',
          params: {
            range: {
              anchor: { elementId: id, offset: 0 },
              head: { elementId: id, offset: 6 },
            },
            text: 'Thirteen',
          },
        },
      ]);
    });
    fireEvent.click(option);
    expect(screen.getByTestId('ai-alternates-msg')).toHaveTextContent(
      'Changed!'
    );
    expect(textOf(host, 'dialogue')).toMatch(/^Thirteen/);
    expect(onJumpTo).not.toHaveBeenCalled();
  });
});

describe('AssistantSection', () => {
  it('answers with cited scenes, and sends the earlier turns along', async () => {
    const host = createMemoryHost();
    const assistant = answers('assistant', {
      answer: 'Maya does.',
      references: [{ sceneId: sceneIdOf(host), why: 'She is alone here' }],
    });
    const onJumpTo = vi.fn();
    renderWithHost(<AssistantSection host={host} onJumpTo={onJumpTo} />);
    expect(screen.queryByTestId('ai-assistant-messages')).toBeNull();
    expect(screen.getByTestId('ai-assistant-send')).toBeDisabled();

    type('ai-assistant-input', 'Who writes?');
    fireEvent.click(screen.getByTestId('ai-assistant-send'));
    await waitFor(() =>
      expect(screen.getAllByTestId('ai-assistant-message')).toHaveLength(2)
    );
    const [mine, theirs] = screen.getAllByTestId('ai-assistant-message');
    expect(mine).toHaveAttribute('data-role', 'user');
    expect(mine).toHaveTextContent('You: Who writes?');
    expect(theirs).toHaveAttribute('data-role', 'assistant');
    expect(theirs).toHaveTextContent('Maya does.');
    expect(screen.getByTestId('ai-assistant-input')).toHaveValue('');

    const ref = screen.getByTestId('ai-assistant-ref');
    expect(ref).toHaveTextContent(host.model.scenes()[0].headingText);
    // As the old web library: a button named by the heading, the reason as its tooltip.
    expect(ref.tagName).toBe('BUTTON');
    expect(ref).toHaveAttribute('title', 'She is alone here');
    expect(ref).not.toHaveAttribute('aria-label');
    // The transcript is a list that scrolls itself.
    const log = screen.getByTestId('ai-assistant-messages');
    expect(log.tagName).toBe('UL');
    expect(log).toHaveClass('max-h-64', 'overflow-y-auto');
    expect(mine.tagName).toBe('LI');
    fireEvent.click(ref);
    expect(onJumpTo).toHaveBeenCalledWith(sceneIdOf(host));

    type('ai-assistant-input', 'And then?');
    fireEvent.keyDown(screen.getByTestId('ai-assistant-input'), {
      key: 'Enter',
    });
    await waitFor(() => expect(assistant).toHaveBeenCalledTimes(2));
    expect(assistant.mock.calls[1][0].question).toBe('And then?');
    expect(assistant.mock.calls[1][0].history).toEqual([
      { role: 'user', text: 'Who writes?' },
      { role: 'assistant', text: 'Maya does.' },
    ]);
  });

  it('says there is no script to ask about', async () => {
    const assistant = answers('assistant', { answer: '', references: [] });
    renderWithHost(
      <AssistantSection
        host={createMemoryHost({ seed: [] })}
        onJumpTo={() => {}}
      />,
      { texts: { assistant: { noScript: 'Rien à lire.' } } }
    );
    type('ai-assistant-input', 'Anything?');
    fireEvent.click(screen.getByTestId('ai-assistant-send'));
    expect(await screen.findByText('Rien à lire.')).toBeInTheDocument();
    expect(assistant).not.toHaveBeenCalled();
  });
});

describe('CharacterInterviewBox', () => {
  it('asks the character and shows the answer under their name', async () => {
    const host = createMemoryHost();
    const interview = answers('characterInterview', {
      answer: 'Because it never ends.',
    });
    renderWithHost(
      <CharacterInterviewBox
        host={host}
        name='Maya'
        aliases={[]}
        profile={null}
      />
    );
    expect(screen.getByText('Interview Maya')).toBeInTheDocument();
    expect(screen.getByTestId('ai-interview-input')).toHaveAttribute(
      'placeholder',
      'Ask Maya something…'
    );
    type('ai-interview-input', 'Why twelve drafts?');
    fireEvent.click(screen.getByTestId('ai-interview-send'));
    await waitFor(() =>
      expect(screen.getAllByTestId('ai-interview-message')).toHaveLength(2)
    );
    const [mine, theirs] = screen.getAllByTestId('ai-interview-message');
    expect(mine).toHaveTextContent('You: Why twelve drafts?');
    expect(theirs).toHaveAttribute('data-role', 'assistant');
    expect(theirs).toHaveTextContent('Maya: Because it never ends.');
    expect(interview.mock.calls[0][0].question).toBe('Why twelve drafts?');
    expect(interview.mock.calls[0][0].name).toBe('Maya');
  });

  it('keeps the field and button off while busy', () => {
    useAi({ busy: true });
    renderWithHost(
      <CharacterInterviewBox
        host={createMemoryHost()}
        name='Maya'
        aliases={[]}
        profile={null}
      />
    );
    expect(screen.getByTestId('ai-interview-input')).toBeDisabled();
    expect(screen.getByTestId('ai-interview-send')).toBeDisabled();
    expect(screen.getByTestId('ai-interview-send')).toHaveTextContent('…');
  });
});

describe('GenerateSkeletonBox', () => {
  it('fills only the blank fields and reports which', async () => {
    const generate = answers('generateCharacterSkeleton', {
      skeleton: { age: '61', race: 'Human', height: 'tall' },
    });
    const onApply = vi.fn();
    renderWithHost(
      <GenerateSkeletonBox existing={{ age: '47' }} onApply={onApply} />
    );
    expect(screen.queryByTestId('ai-skeleton-box')).toBeNull();
    fireEvent.click(screen.getByTestId('ai-skeleton-toggle'));
    expect(screen.getByTestId('ai-skeleton-generate')).toBeDisabled();

    // The prompt is the field's label; the field is a four-line text area.
    const prompt = screen.getByTestId('ai-skeleton-text');
    expect(prompt.tagName).toBe('TEXTAREA');
    expect(prompt).toHaveAttribute('rows', '4');
    expect(prompt.closest('label')).toHaveTextContent(
      'Describe the character in your own words'
    );
    type('ai-skeleton-text', 'A tall archivist.');
    fireEvent.click(screen.getByTestId('ai-skeleton-generate'));
    const note = await screen.findByTestId('ai-skeleton-result');
    expect(generate.mock.calls[0][0]).toEqual({ text: 'A tall archivist.' });
    expect(onApply).toHaveBeenCalledWith({
      age: '47',
      race: 'Human',
      height: 'tall',
    });
    expect(note).toHaveTextContent(
      'Filled in 2 fields: Race, Height. Fields you had already filled in were kept.'
    );
    expect(screen.getByTestId('ai-skeleton-text')).toHaveValue('');

    fireEvent.click(screen.getByText('Close'));
    expect(screen.getByTestId('ai-skeleton-toggle')).toBeInTheDocument();
  });

  it('says when there was nothing new, in the host wording', async () => {
    answers('generateCharacterSkeleton', { skeleton: { age: '30' } });
    const onApply = vi.fn();
    renderWithHost(
      <GenerateSkeletonBox existing={{ age: '47' }} onApply={onApply} />,
      { texts: { generateSkeleton: { nothing: 'Rien de neuf.' } } }
    );
    fireEvent.click(screen.getByTestId('ai-skeleton-toggle'));
    type('ai-skeleton-text', 'Thirty.');
    fireEvent.click(screen.getByTestId('ai-skeleton-generate'));
    expect(await screen.findByTestId('ai-skeleton-result')).toHaveTextContent(
      'Rien de neuf.'
    );
    expect(onApply).toHaveBeenCalledWith({ age: '47' });
  });

  it('counts one field in the singular and shows the credits', async () => {
    useAi({ credits: 7 });
    answers('generateCharacterSkeleton', { skeleton: { race: 'Human' } });
    renderWithHost(
      <GenerateSkeletonBox existing={{ age: '47' }} onApply={() => {}} />
    );
    fireEvent.click(screen.getByTestId('ai-skeleton-toggle'));
    expect(screen.getByTestId('ai-credits')).toHaveTextContent('Credits: 7');
    type('ai-skeleton-text', 'Human.');
    fireEvent.click(screen.getByTestId('ai-skeleton-generate'));
    expect(await screen.findByTestId('ai-skeleton-result')).toHaveTextContent(
      'Filled in 1 field: Race.'
    );
  });
});

describe('VoiceProfileBox', () => {
  const profile = {
    summary: 'Dry and tired.',
    vocabulary: 'Plain.',
    rhythm: '',
    tics: 'Counts things.',
    sample: 'Twelve.',
  };

  it('generates from the character’s lines and hands the profile over', async () => {
    const host = createMemoryHost();
    const voiceProfile = answers('voiceProfile', profile);
    const onChange = vi.fn();
    renderWithHost(
      <VoiceProfileBox
        host={host}
        name='Maya'
        aliases={[]}
        value={null}
        onChange={onChange}
      />
    );
    expect(
      screen.getByText(/from their 1 line in the script/)
    ).toBeInTheDocument();
    const button = screen.getByTestId('voice-profile-generate');
    expect(button).toHaveTextContent('Generate voice profile');
    expect(screen.queryByTestId('voice-profile-view')).toBeNull();
    fireEvent.click(button);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(profile));
    expect(voiceProfile.mock.calls[0][0]).toEqual({
      name: 'Maya',
      lines: ['Twelve drafts. Not one of them knows how it ends.'],
    });
  });

  it('shows the stored profile, leaving out its empty parts', () => {
    renderWithHost(
      <VoiceProfileBox
        host={createMemoryHost()}
        name='Maya'
        aliases={[]}
        value={profile}
        onChange={() => {}}
      />,
      { texts: { voiceProfile: { tics: 'Manies' } } }
    );
    expect(screen.getByTestId('voice-profile-generate')).toHaveTextContent(
      'Regenerate'
    );
    // A description list, the test id on each description.
    expect(screen.getByTestId('voice-profile-view').tagName).toBe('DL');
    expect(screen.getByTestId('voice-profile-summary').tagName).toBe('DD');
    expect(
      screen.getByTestId('voice-profile-view').querySelectorAll('dt')
    ).toHaveLength(
      screen.getByTestId('voice-profile-view').querySelectorAll('dd').length
    );
    expect(screen.getByTestId('voice-profile-summary')).toHaveTextContent(
      'Dry and tired.'
    );
    expect(screen.getByTestId('voice-profile-sample')).toHaveTextContent(
      'Twelve.'
    );
    expect(screen.queryByTestId('voice-profile-rhythm')).toBeNull();
    expect(screen.getByText('Manies')).toBeInTheDocument();
  });

  it('cannot run for a character without dialogue', () => {
    renderWithHost(
      <VoiceProfileBox
        host={createMemoryHost()}
        name='Quinn'
        aliases={[]}
        value={null}
        onChange={() => {}}
      />
    );
    const button = screen.getByTestId('voice-profile-generate');
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('No dialogue yet');
    expect(
      screen.getByText(/from their 0 lines in the script/)
    ).toBeInTheDocument();
  });
});

describe('ToneSection', () => {
  it('previews the edits, then applies them to the document', async () => {
    const host = createMemoryHost();
    const action = idOf(host, 'action');
    const dialogue = idOf(host, 'dialogue');
    const tonePass = answers('tonePass', {
      summary: 'Bleaker.',
      edits: [
        { id: dialogue, text: 'Twelve drafts. All of them dead.' },
        { id: action, text: null },
        { id: 'not-in-the-scene', text: 'ignored' },
      ],
    });
    const onJumpTo = vi.fn();
    renderWithHost(
      <ToneSection host={host} sceneId={sceneIdOf(host)} onJumpTo={onJumpTo} />
    );
    expect(screen.getByTestId('ai-tone-select')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('ai-tone-button'));

    const result = await screen.findByTestId('ai-tone-result');
    expect(tonePass.mock.calls[0][0].tone).toBe(TONES[0]);
    expect(result).toHaveTextContent('Bleaker.');
    const edits = screen.getAllByTestId('ai-tone-edit');
    expect(edits).toHaveLength(2);
    // In the scene's order, whatever order the AI answered in.
    expect(edits[0]).toHaveTextContent('(cut)');
    expect(edits[1]).toHaveTextContent(
      'Twelve drafts. Not one of them knows how it ends.→Twelve drafts. All of them dead.'
    );
    // A list item of three runs of text: before (struck), arrow, after.
    expect(edits[1]!.tagName).toBe('LI');
    expect(edits[1]!.parentElement!.tagName).toBe('UL');
    expect(edits[1]!.querySelectorAll('span')).toHaveLength(3);
    expect(edits[1]!.querySelector('span')).toHaveClass('line-through');

    fireEvent.click(screen.getByTestId('ai-tone-apply'));
    expect(textOf(host, 'dialogue')).toBe('Twelve drafts. All of them dead.');
    expect(screen.getByTestId('ai-tone-applied')).toHaveTextContent(
      /^Applied \d+ edits?\.$/
    );
    expect(onJumpTo).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('ai-tone-result')).toBeNull();
  });

  it('offers nothing to apply when the AI suggests no change', async () => {
    const host = createMemoryHost();
    answers('tonePass', { summary: 'Fine as is.', edits: [] });
    renderWithHost(
      <ToneSection host={host} sceneId={sceneIdOf(host)} onJumpTo={() => {}} />
    );
    fireEvent.click(screen.getByTestId('ai-tone-button'));
    expect(
      await screen.findByText('No changes suggested for this scene.')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('ai-tone-apply')).toBeNull();
  });

  it('asks for a scene first, in the host wording', async () => {
    const tonePass = answers('tonePass', { summary: '', edits: [] });
    renderWithHost(
      <ToneSection host={createMemoryHost()} onJumpTo={() => {}} />,
      { texts: { tone: { noScene: 'Choisissez une scène.', run: 'Changer' } } }
    );
    const button = screen.getByTestId('ai-tone-button');
    expect(button).toHaveTextContent('Changer');
    fireEvent.click(button);
    expect(await screen.findByTestId('ai-tone-applied')).toHaveTextContent(
      'Choisissez une scène.'
    );
    expect(tonePass).not.toHaveBeenCalled();
  });

  it('has one tone name per tone', () => {
    expect(DEFAULT_SCREENWRITER_TEXTS.tone.tones).toHaveLength(TONES.length);
  });
});

describe('LoglineSynopsisSection', () => {
  const pitch = {
    logline: 'A writer cannot end her script.',
    genre: ['Drama', 'Comedy'],
    synopsis: 'Maya writes.\nMaya rewrites.',
    treatment: 'Act one...',
  };

  it('shows the pitch material and copies a field', async () => {
    const host = createMemoryHost();
    const loglineSynopsis = answers('loglineSynopsis', pitch);
    const onCopy = vi.fn();
    renderWithHost(<LoglineSynopsisSection host={host} onCopy={onCopy} />);
    const button = screen.getByTestId('ai-logline-button');
    expect(button).toHaveTextContent('Generate logline & synopsis');
    fireEvent.click(button);

    const result = await screen.findByTestId('ai-logline-result');
    expect(loglineSynopsis.mock.calls[0][0].script).toContain('Twelve drafts');
    expect(screen.getByTestId('ai-logline-logline')).toHaveTextContent(
      pitch.logline
    );
    expect(screen.getByTestId('ai-logline-synopsis')).toHaveTextContent(
      'Maya writes.'
    );
    expect(screen.getByTestId('ai-logline-treatment')).toHaveTextContent(
      'Act one...'
    );
    expect(result).toHaveTextContent('Genre: Drama, Comedy');
    expect(button).toHaveTextContent('Regenerate');

    // The button is named "Copy", as in the old libraries.
    expect(screen.getByTestId('ai-logline-synopsis-copy')).toHaveAccessibleName(
      'Copy'
    );
    fireEvent.click(screen.getByTestId('ai-logline-synopsis-copy'));
    expect(onCopy).toHaveBeenCalledWith(pitch.synopsis);
  });

  it('copies to the clipboard by default, where there is one', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    try {
      answers('loglineSynopsis', { ...pitch, genre: [] });
      renderWithHost(<LoglineSynopsisSection host={createMemoryHost()} />);
      fireEvent.click(screen.getByTestId('ai-logline-button'));
      const result = await screen.findByTestId('ai-logline-result');
      expect(result).not.toHaveTextContent('Genre:');
      fireEvent.click(screen.getByTestId('ai-logline-logline-copy'));
      expect(writeText).toHaveBeenCalledWith(pitch.logline);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('asks for some script first, and names its busy state', async () => {
    const loglineSynopsis = answers('loglineSynopsis', pitch);
    const host = createMemoryHost({ seed: [] });
    const view = renderWithHost(<LoglineSynopsisSection host={host} />, {
      texts: { loglineSynopsis: { empty: 'Écrivez d’abord.' } },
    });
    fireEvent.click(screen.getByTestId('ai-logline-button'));
    expect(await screen.findByTestId('ai-logline-empty')).toHaveTextContent(
      'Écrivez d’abord.'
    );
    expect(loglineSynopsis).not.toHaveBeenCalled();
    expect(screen.queryByTestId('ai-logline-result')).toBeNull();

    useAi({ busy: true });
    view.rerender(<LoglineSynopsisSection host={host} />);
    expect(screen.getByTestId('ai-logline-button')).toBeDisabled();
    expect(screen.getByTestId('ai-logline-button')).toHaveTextContent(
      'Writing…'
    );
  });
});

describe('Field', () => {
  it('a one-line field reports its text and submits', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    renderWithHost(
      <Field
        testID='field'
        value='abc'
        placeholder='Ask'
        onChange={onChange}
        onSubmit={onSubmit}
      />
    );
    const field = screen.getByTestId('field');
    expect(field).toHaveValue('abc');
    expect(field).toHaveAttribute('placeholder', 'Ask');
    fireEvent.change(field, { target: { value: 'abcd' } });
    expect(onChange).toHaveBeenCalledWith('abcd');
    fireEvent.keyDown(field, { key: 'a' });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('a multiline field never submits, and can be disabled', () => {
    const onSubmit = vi.fn();
    renderWithHost(
      <Field
        multiline
        disabled
        testID='field'
        value=''
        onChange={() => {}}
        onSubmit={onSubmit}
      />
    );
    const field = screen.getByTestId('field');
    expect(field).toBeDisabled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('several lines are a textarea, one line an input', () => {
    renderWithHost(
      <>
        <Field multiline rows={4} testID='many' value='' onChange={() => {}} />
        <Field testID='one' value='' onChange={() => {}} />
      </>
    );
    expect(screen.getByTestId('many').tagName).toBe('TEXTAREA');
    expect(screen.getByTestId('many')).toHaveAttribute('rows', '4');
    expect(screen.getByTestId('one').tagName).toBe('INPUT');
  });
});
