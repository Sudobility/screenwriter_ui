import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiActions } from '@sudobility/screenwriter_lib';
import {
  AssignBeatSection,
  GenerateScriptSection,
  InsertShotsSection,
  PolishDialogueSection,
  PolishSceneSection,
  RevisionSummarySection,
  ScriptBreakdownSection,
  SmartPasteSection,
  TensionCurveSection,
} from '../src';
import { createMemoryHost, type SeedElement } from './memory-host';
import { renderWithHost } from './render';

// The AI calls are screenwriter_lib's flows; they are stubbed here, at that
// boundary. Everything that reads or writes the document stays real.
const lib = vi.hoisted(() => ({
  ai: null as unknown,
  client: { getSnapshotContent: () => {} },
  snapshots: { data: undefined as unknown },
  assignBeatToScene: vi.fn(),
  insertShotsIntoScene: vi.fn(),
  runRevisionDiff: vi.fn(),
  runScriptBreakdown: vi.fn(),
  runTensionCurve: vi.fn(),
  runGenerateScript: vi.fn(),
  runPolishDialogue: vi.fn(),
  runPolishScene: vi.fn(),
  runSmartPasteCharacters: vi.fn(),
  runSmartPastePlots: vi.fn(),
  runSmartPasteScript: vi.fn(),
  readClipboard: vi.fn(),
}));
vi.mock('@sudobility/screenwriter_lib', async importOriginal => {
  const real =
    await importOriginal<typeof import('@sudobility/screenwriter_lib')>();
  const stub =
    (name: keyof typeof lib) =>
    (...args: unknown[]) =>
      (lib[name] as (...a: unknown[]) => unknown)(...args);
  return {
    ...real,
    useAiActions: () => lib.ai,
    useScreenwriter: () => ({ client: lib.client }),
    assignBeatToScene: stub('assignBeatToScene'),
    insertShotsIntoScene: stub('insertShotsIntoScene'),
    runRevisionDiff: stub('runRevisionDiff'),
    runScriptBreakdown: stub('runScriptBreakdown'),
    runTensionCurve: stub('runTensionCurve'),
    runGenerateScript: stub('runGenerateScript'),
    runPolishDialogue: stub('runPolishDialogue'),
    runPolishScene: stub('runPolishScene'),
    runSmartPasteCharacters: stub('runSmartPasteCharacters'),
    runSmartPastePlots: stub('runSmartPastePlots'),
    runSmartPasteScript: stub('runSmartPasteScript'),
    readClipboard: stub('readClipboard'),
  };
});
vi.mock('@sudobility/screenwriter_client', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/screenwriter_client')>()),
  useSnapshots: () => lib.snapshots,
}));

vi.mock('../src/common/MenuSelect', () => import('./menu-select-stub'));

// The dropdown is Radix's, which jsdom cannot open; a native `select` stands
// in for it. The trigger (and its placeholder) is left out.
vi.mock('@sudobility/ui/components', async importOriginal => ({
  ...(await importOriginal<typeof import('@sudobility/ui/components')>()),
  Select: ({ value, onValueChange, disabled, children }: any) => (
    <select
      value={value}
      disabled={disabled}
      onChange={e => onValueChange(e.target.value)}
    >
      <option value='' />
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ value, children }: any) => (
    <option value={value}>{children}</option>
  ),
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

const THREE_SCENES: SeedElement[] = [
  { style: 'st_scene_heading', text: 'INT. ARCHIVE - NIGHT' },
  { style: 'st_action', text: 'Dust.' },
  { style: 'st_scene_heading', text: 'EXT. HARBOUR - DAY' },
  { style: 'st_action', text: 'Gulls.' },
  { style: 'st_scene_heading', text: 'INT. LIGHTHOUSE - NIGHT' },
  { style: 'st_action', text: 'The lamp turns.' },
];

const sceneOf = (host: ReturnType<typeof createMemoryHost>, index = 0) => {
  const s = host.model.scenes()[index]!;
  return { id: String(s.id), heading: s.headingText };
};
const texts = (host: ReturnType<typeof createMemoryHost>) =>
  host.model.elements().map(e => e.text.plain);
const choose = (testID: string, value: string) =>
  fireEvent.change(screen.getByTestId(testID), {
    target: { value },
  });
const click = async (testID: string) => {
  await act(async () => {
    fireEvent.click(screen.getByTestId(testID));
  });
};

beforeEach(() => {
  vi.resetAllMocks();
  lib.ai = ai();
  lib.snapshots = { data: undefined };
});

describe('AssignBeatSection', () => {
  it('asks for beats first when there are none', () => {
    const host = createMemoryHost();
    renderWithHost(<AssignBeatSection host={host} scene={sceneOf(host)} />, {
      texts: { assignBeat: { noBeats: 'Keine Beats.' } },
    });
    expect(screen.getByTestId('ai-assign-beat-section')).toHaveTextContent(
      'Assign scenes to beats'
    );
    expect(screen.getByTestId('ai-assign-beat-no-beats')).toHaveTextContent(
      'Keine Beats.'
    );
    expect(screen.queryByTestId('ai-assign-beat-run')).toBeNull();
  });

  it('assigns the current scene and names the beat it went to', async () => {
    const real = await vi.importActual<
      typeof import('@sudobility/screenwriter_lib')
    >('@sudobility/screenwriter_lib');
    const host = createMemoryHost();
    real.createBeat(host, { title: 'Catalyst' });
    const beat = real.beatsList(host)[0]!;
    const scene = sceneOf(host);
    lib.assignBeatToScene.mockImplementation(async (_ai, h, sceneId) => {
      real.setSceneBeat(h, sceneId, beat.id);
      return true;
    });
    renderWithHost(<AssignBeatSection host={host} scene={scene} />);
    expect(screen.getByText('1 beat available.')).toBeInTheDocument();
    expect(screen.getByTestId('ai-assign-beat-run')).toHaveTextContent(
      'Assign this scene'
    );
    await click('ai-assign-beat-run');
    expect(lib.assignBeatToScene).toHaveBeenCalledWith(lib.ai, host, scene.id);
    expect(screen.getByTestId('ai-assign-beat-result')).toHaveTextContent(
      'Assigned to “Catalyst”.'
    );
  });

  it('assigns every scene of the script and counts them', async () => {
    const real = await vi.importActual<
      typeof import('@sudobility/screenwriter_lib')
    >('@sudobility/screenwriter_lib');
    const host = createMemoryHost({ seed: THREE_SCENES });
    real.createBeat(host, { title: 'Setup' });
    lib.assignBeatToScene
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    renderWithHost(<AssignBeatSection host={host} scene={null} />);
    // No scene under the caret: the current-scene scope cannot run.
    expect(screen.getByTestId('ai-assign-beat-run')).toBeDisabled();
    expect(
      screen.getByText('(click in the script to choose a scene)')
    ).toBeInTheDocument();
    choose('ai-assign-beat-scope', 'script');
    expect(screen.getByTestId('ai-assign-beat-run')).toHaveTextContent(
      'Assign all scenes'
    );
    await click('ai-assign-beat-run');
    expect(lib.assignBeatToScene).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId('ai-assign-beat-result')).toHaveTextContent(
      'Assigned 2 of 3 scenes to beats.'
    );
    expect(screen.queryByTestId('ai-assign-beat-progress')).toBeNull();
  });
});

describe('InsertShotsSection', () => {
  it('breaks the current scene into shots and jumps to it', async () => {
    const host = createMemoryHost();
    const scene = sceneOf(host);
    const onJumpTo = vi.fn();
    lib.insertShotsIntoScene.mockResolvedValue(2);
    renderWithHost(
      <InsertShotsSection host={host} scene={scene} onJumpTo={onJumpTo} />
    );
    expect(screen.getByText('int. writers room - night')).toBeInTheDocument();
    await click('ai-insert-shots-run');
    expect(lib.insertShotsIntoScene).toHaveBeenCalledWith(
      lib.ai,
      host,
      scene.id
    );
    expect(screen.getByTestId('ai-insert-shots-result')).toHaveTextContent(
      'Inserted 2 shots.'
    );
    expect(onJumpTo).toHaveBeenCalledWith(scene.id);
  });

  it('says when nothing was inserted, and does not jump', async () => {
    const host = createMemoryHost();
    const onJumpTo = vi.fn();
    lib.insertShotsIntoScene.mockResolvedValue(0);
    renderWithHost(
      <InsertShotsSection
        host={host}
        scene={sceneOf(host)}
        onJumpTo={onJumpTo}
      />
    );
    await click('ai-insert-shots-run');
    expect(screen.getByTestId('ai-insert-shots-result')).toHaveTextContent(
      'No shots were inserted.'
    );
    expect(onJumpTo).not.toHaveBeenCalled();
  });

  it('adds shots across the script and totals them', async () => {
    const host = createMemoryHost({ seed: THREE_SCENES });
    lib.insertShotsIntoScene.mockResolvedValue(1);
    renderWithHost(<InsertShotsSection host={host} scene={null} />);
    choose('ai-insert-shots-scope', 'script');
    await click('ai-insert-shots-run');
    expect(lib.insertShotsIntoScene).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId('ai-insert-shots-result')).toHaveTextContent(
      'Inserted 3 shots across 3 scenes without shots.'
    );
  });

  it('shows a failure and is disabled without AI', async () => {
    const host = createMemoryHost();
    lib.insertShotsIntoScene.mockRejectedValue(new Error('Boom'));
    const { rerender } = renderWithHost(
      <InsertShotsSection host={host} scene={sceneOf(host)} />
    );
    await click('ai-insert-shots-run');
    expect(screen.getByRole('alert')).toHaveTextContent('Boom');

    lib.ai = ai({ available: false });
    rerender(<InsertShotsSection host={host} scene={sceneOf(host)} />);
    expect(screen.getByTestId('ai-insert-shots-run')).toBeDisabled();
    expect(screen.getByTestId('ai-action-unavailable')).toBeInTheDocument();
  });
});

describe('RevisionSummarySection', () => {
  const snapshots = [
    { id: 'old', name: 'First draft', createdAt: '2026-01-01T10:00:00Z' },
    { id: 'new', name: '', createdAt: '2026-02-01T10:00:00Z' },
  ];

  it('asks for a snapshot when there is none', () => {
    const host = createMemoryHost();
    renderWithHost(<RevisionSummarySection documentId='d1' host={host} />);
    expect(screen.getByTestId('ai-revision-section')).toHaveTextContent(
      'Take a snapshot first (Snapshots panel)'
    );
    expect(screen.queryByTestId('ai-revision-button')).toBeNull();
  });

  it('compares against the newest snapshot by default and shows the report', async () => {
    const host = createMemoryHost();
    lib.snapshots = { data: { snapshots } };
    lib.runRevisionDiff.mockResolvedValue({
      status: 'ok',
      result: {
        summary: 'The keeper now opens the door.',
        changes: [
          { kind: 'added', title: 'The door', detail: 'A new scene' },
          { kind: 'cut', title: 'The storm', detail: '' },
        ],
        arcs: [{ subject: 'Quinn', change: 'braver' }],
      },
    });
    renderWithHost(<RevisionSummarySection documentId='d1' host={host} />, {
      texts: { revisionSummary: { kindCut: 'gestrichen' } },
    });
    const select = screen.getByTestId('ai-revision-snapshot');
    expect(select).toHaveValue('new');
    expect(select).toHaveTextContent('First draft — ');
    expect(select).toHaveTextContent('Snapshot — ');

    await click('ai-revision-button');
    expect(lib.runRevisionDiff).toHaveBeenCalledWith(
      lib.ai,
      lib.client,
      host,
      snapshots[1]
    );
    expect(screen.getByTestId('ai-revision-summary')).toHaveTextContent(
      'The keeper now opens the door.'
    );
    const changes = screen.getAllByTestId('ai-revision-change');
    expect(changes).toHaveLength(2);
    expect(changes[0]).toHaveTextContent('added');
    expect(changes[0]).toHaveTextContent('The door — A new scene');
    expect(changes[1]).toHaveTextContent('gestrichen');
    expect(screen.getByTestId('ai-revision-arc')).toHaveTextContent(
      'Quinn: braver'
    );
  });

  it('compares against the chosen snapshot and reports unreadable versions', async () => {
    const host = createMemoryHost();
    lib.snapshots = { data: { snapshots } };
    lib.runRevisionDiff.mockResolvedValue({ status: 'no-content' });
    renderWithHost(<RevisionSummarySection documentId='d1' host={host} />);
    choose('ai-revision-snapshot', 'old');
    await click('ai-revision-button');
    expect(lib.runRevisionDiff.mock.calls[0]![3]).toBe(snapshots[0]);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Could not read one of the versions.'
    );
    expect(screen.queryByTestId('ai-revision-result')).toBeNull();
  });
});

describe('ScriptBreakdownSection', () => {
  it('lists the elements by scene in script order, jumps and copies', async () => {
    const host = createMemoryHost({ seed: THREE_SCENES });
    const [a, b, c] = [0, 1, 2].map(i => sceneOf(host, i));
    const onJumpTo = vi.fn();
    const onCopy = vi.fn();
    lib.runScriptBreakdown.mockResolvedValue({
      status: 'ok',
      result: {
        scenes: [
          {
            sceneId: c!.id,
            elements: [{ category: 'props', items: ['lamp', 'coffee mug'] }],
          },
          { sceneId: b!.id, elements: [] },
          {
            sceneId: a!.id,
            elements: [
              { category: 'cast', items: ['Quinn'] },
              { category: 'makeupHair', items: ['dust'] },
            ],
          },
        ],
      },
    });
    renderWithHost(
      <ScriptBreakdownSection
        host={host}
        onJumpTo={onJumpTo}
        onCopy={onCopy}
      />,
      { texts: { scriptBreakdown: { props: 'Requisiten' } } }
    );
    expect(screen.getByTestId('ai-breakdown-button')).toHaveTextContent(
      'Break down the script'
    );
    await click('ai-breakdown-button');
    expect(lib.runScriptBreakdown).toHaveBeenCalledWith(lib.ai, host);
    expect(screen.getByTestId('ai-breakdown-button')).toHaveTextContent(
      'Re-run breakdown'
    );

    const scenes = screen.getAllByTestId('ai-breakdown-scene');
    expect(scenes.map(s => s.getAttribute('data-scene-id'))).toEqual([
      a!.id,
      c!.id,
    ]);
    const props = screen
      .getAllByTestId('ai-breakdown-category')
      .find(el => el.getAttribute('data-category') === 'props')!;
    expect(props).toHaveTextContent('Requisiten');
    expect(props).toHaveTextContent('coffee mug');

    fireEvent.click(screen.getByText('INT. LIGHTHOUSE - NIGHT'));
    expect(onJumpTo).toHaveBeenCalledWith(c!.id);

    await click('ai-breakdown-copy');
    expect(onCopy).toHaveBeenCalledWith(
      'INT. ARCHIVE - NIGHT\n  Cast: Quinn\n  Makeup/Hair: dust\n\n' +
        'INT. LIGHTHOUSE - NIGHT\n  Requisiten: lamp, coffee mug'
    );
  });

  it('says when there is nothing to break down', async () => {
    const host = createMemoryHost();
    lib.runScriptBreakdown.mockResolvedValueOnce({ status: 'empty' });
    renderWithHost(<ScriptBreakdownSection host={host} onJumpTo={vi.fn()} />);
    await click('ai-breakdown-button');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Add some scenes first.'
    );
    lib.runScriptBreakdown.mockResolvedValueOnce({
      status: 'ok',
      result: { scenes: [] },
    });
    await click('ai-breakdown-button');
    expect(screen.getByRole('status')).toHaveTextContent(
      'No production elements were found.'
    );
    expect(screen.queryByTestId('ai-breakdown-result')).toBeNull();
  });
});

describe('TensionCurveSection', () => {
  it('plots one point per scored scene, marks the sags and jumps', async () => {
    const host = createMemoryHost({ seed: THREE_SCENES });
    const [a, b, c] = [0, 1, 2].map(i => sceneOf(host, i));
    const onJumpTo = vi.fn();
    lib.runTensionCurve.mockResolvedValue({
      status: 'ok',
      result: {
        scenes: [
          { sceneId: b!.id, intensity: 2, note: 'Nothing at stake' },
          { sceneId: a!.id, intensity: 4, note: '' },
          { sceneId: c!.id, intensity: 5, note: '' },
        ],
      },
    });
    renderWithHost(<TensionCurveSection host={host} onJumpTo={onJumpTo} />);
    await click('ai-tension-button');
    expect(lib.runTensionCurve).toHaveBeenCalledWith(lib.ai, host);
    expect(screen.getByTestId('ai-tension-button')).toHaveTextContent(
      'Rescore'
    );
    expect(screen.getByRole('img', { name: 'Tension curve' })).toBeTruthy();

    const points = screen.getAllByTestId('ai-tension-point');
    expect(points.map(p => p.getAttribute('data-scene-id'))).toEqual([
      a!.id,
      b!.id,
      c!.id,
    ]);
    expect(points.map(p => p.getAttribute('data-intensity'))).toEqual([
      '4',
      '2',
      '5',
    ]);
    // Left to right in script order; a higher intensity is drawn higher up.
    expect(points.map(p => Number(p.getAttribute('cx')))).toEqual([
      8, 160, 312,
    ]);
    expect(Number(points[2]!.getAttribute('cy'))).toBeLessThan(
      Number(points[0]!.getAttribute('cy'))
    );
    // The drawing's own colours: indigo, and red for a low-tension scene.
    expect(points[1]).toHaveClass('fill-destructive');
    expect(points[0]).toHaveClass('fill-primary');
    // What a point says is its tooltip (an SVG title).
    expect(points[1]!.querySelector('title')).toHaveTextContent(
      'EXT. HARBOUR - DAY — intensity 2: Nothing at stake'
    );
    expect(points[0]!.querySelector('title')).toHaveTextContent(
      'INT. ARCHIVE - NIGHT — intensity 4'
    );

    fireEvent.click(points[2]!);
    expect(onJumpTo).toHaveBeenLastCalledWith(c!.id);

    const sags = screen.getAllByTestId('ai-tension-sag');
    expect(sags).toHaveLength(1);
    expect(sags[0]).toHaveTextContent('EXT. HARBOUR - DAY (2)');
    expect(screen.getByTestId('ai-tension-result')).toHaveTextContent(
      '— Nothing at stake'
    );
    fireEvent.click(sags[0]!);
    expect(onJumpTo).toHaveBeenLastCalledWith(b!.id);
  });

  it('says when there are no scenes or no scores', async () => {
    const host = createMemoryHost();
    lib.runTensionCurve.mockResolvedValueOnce({ status: 'empty' });
    renderWithHost(<TensionCurveSection host={host} onJumpTo={vi.fn()} />, {
      texts: { tensionCurve: { noScores: 'Keine Werte.' } },
    });
    await click('ai-tension-button');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Add some scenes first.'
    );
    lib.runTensionCurve.mockResolvedValueOnce({
      status: 'ok',
      result: { scenes: [] },
    });
    await click('ai-tension-button');
    expect(screen.getByRole('status')).toHaveTextContent('Keine Werte.');
    expect(screen.queryByTestId('ai-tension-result')).toBeNull();
  });
});

describe('GenerateScriptSection', () => {
  const script = {
    title: 'The Door',
    scenes: [
      {
        heading: { setting: 'int', location: 'FIXTURE ROOM', time: 'DAY' },
        elements: [
          { type: 'action', text: 'A door in the rock.' },
          { type: 'character', text: 'KEEPER' },
          { type: 'dialogue', text: 'Not again.' },
        ],
      },
    ],
  };

  it('previews the generated script and inserts it into the document', async () => {
    const host = createMemoryHost();
    const before = texts(host).length;
    const onInserted = vi.fn();
    lib.runGenerateScript.mockResolvedValue({ status: 'ok', result: script });
    renderWithHost(
      <GenerateScriptSection host={host} onInserted={onInserted} />
    );
    // Nothing to send yet.
    expect(screen.getByTestId('ai-generate-script')).toBeDisabled();
    // The limits are the fields' own `maxlength`, as in the old web library.
    expect(screen.getByTestId('ai-story')).toHaveAttribute(
      'maxlength',
      '30000'
    );
    expect(screen.getByTestId('ai-story-title')).toHaveAttribute(
      'maxlength',
      '120'
    );
    fireEvent.change(screen.getByTestId('ai-story'), {
      target: { value: 'A keeper finds a door.' },
    });
    fireEvent.change(screen.getByTestId('ai-story-title'), {
      target: { value: 'The Door' },
    });
    await click('ai-generate-script');
    expect(lib.runGenerateScript).toHaveBeenCalledWith(
      lib.ai,
      'A keeper finds a door.',
      'The Door'
    );
    expect(screen.getByTestId('ai-script-preview')).toHaveTextContent(
      'INT. FIXTURE ROOM - DAY'
    );
    expect(screen.getAllByTestId('ai-script-scene')).toHaveLength(1);
    expect(texts(host)).toHaveLength(before);

    await click('ai-script-insert');
    expect(texts(host)).toHaveLength(before + 4);
    expect(texts(host)).toContain('Not again.');
    expect(screen.getByTestId('ai-generate-note')).toHaveTextContent(
      'Inserted 4 elements. You can undo this from the editor.'
    );
    expect(onInserted).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('ai-script-preview')).toBeNull();
    expect(screen.getByTestId('ai-story')).toHaveValue('');
  });

  it('discards a preview without touching the document', async () => {
    const host = createMemoryHost();
    const before = texts(host);
    lib.runGenerateScript.mockResolvedValue({ status: 'ok', result: script });
    renderWithHost(<GenerateScriptSection host={host} onInserted={vi.fn()} />);
    fireEvent.change(screen.getByTestId('ai-story'), {
      target: { value: 'x' },
    });
    await click('ai-generate-script');
    await click('ai-script-discard');
    expect(screen.queryByTestId('ai-script-preview')).toBeNull();
    expect(texts(host)).toEqual(before);
  });
});

/** A document whose one scene has a character entity speaking in it. */
async function hostWithSpeaker() {
  const real = await vi.importActual<
    typeof import('@sudobility/screenwriter_lib')
  >('@sudobility/screenwriter_lib');
  const host = createMemoryHost();
  real.applyCharacters(host, [
    { name: 'Maya', aliases: [], stages: [{ age: '30' }] },
  ] as never);
  const scene = sceneOf(host);
  const entity = real.speakersIn(host, scene.id)[0]!;
  return { host, scene, entity, real };
}

describe('PolishDialogueSection', () => {
  it('proposes reworded lines and applies only the ticked ones', async () => {
    const { host, entity, real } = await hostWithSpeaker();
    const line = real.dialogueOf(host, entity)[0]!;
    lib.runPolishDialogue.mockResolvedValue({
      status: 'ok',
      result: [{ line, after: `${line.text} (polished)` }],
    });
    renderWithHost(<PolishDialogueSection host={host} entity={entity} />);
    expect(screen.getByTestId('polish-dialogue')).toHaveTextContent(
      "Rewords Maya's lines to fit who they are."
    );
    expect(screen.getByTestId('polish-dialogue-run')).toHaveTextContent(
      'Polish 1 line'
    );
    choose('polish-intensity', 'bold');
    await click('polish-dialogue-run');
    expect(lib.runPolishDialogue).toHaveBeenCalledWith(
      lib.ai,
      'Maya',
      expect.anything(),
      [line],
      'bold'
    );
    expect(screen.getAllByTestId('polish-proposal')).toHaveLength(1);
    expect(screen.getByTestId('ai-diff-after')).toHaveTextContent('(polished)');
    expect(screen.getByTestId('polish-apply')).toHaveTextContent(
      'Apply 1 line'
    );

    // Unticked: nothing left to apply.
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByTestId('polish-apply')).toBeDisabled();
    expect(screen.getByTestId('polish-apply')).toHaveTextContent(
      'Apply 0 lines'
    );
    fireEvent.click(screen.getByRole('checkbox'));

    await click('polish-apply');
    expect(texts(host)).toContain(`${line.text} (polished)`);
    expect(screen.getByTestId('polish-note')).toHaveTextContent(
      'Applied 1 line. You can undo this from the editor.'
    );
    expect(screen.queryByTestId('polish-proposals')).toBeNull();
  });

  it('says when the AI changes nothing, and discards proposals', async () => {
    const { host, entity, real } = await hostWithSpeaker();
    const line = real.dialogueOf(host, entity)[0]!;
    lib.runPolishDialogue.mockResolvedValueOnce({ status: 'ok', result: [] });
    renderWithHost(<PolishDialogueSection host={host} entity={entity} />);
    await click('polish-dialogue-run');
    expect(screen.getByTestId('polish-note')).toHaveTextContent(
      'The AI found nothing worth changing'
    );
    lib.runPolishDialogue.mockResolvedValueOnce({
      status: 'ok',
      result: [{ line, after: 'New.' }],
    });
    await click('polish-dialogue-run');
    await click('polish-discard');
    expect(screen.queryByTestId('polish-proposals')).toBeNull();
    expect(texts(host)).toContain(line.text);
  });
});

describe('PolishSceneSection', () => {
  it('shows before and after and replaces the scene', async () => {
    const { host, scene } = await hostWithSpeaker();
    const after = [
      { type: 'action', text: 'The lamp gutters.' },
      { type: 'character', text: 'MAYA' },
      { type: 'dialogue', text: 'Twelve drafts. (polished)' },
    ];
    lib.runPolishScene.mockResolvedValue({ status: 'ok', result: after });
    renderWithHost(<PolishSceneSection host={host} scene={scene} />);
    expect(screen.getByTestId('ai-polish-scene-scope')).toHaveTextContent(
      'Scope: Current scene: int. writers room - night'
    );
    expect(screen.getByTestId('ai-scene-characters')).toHaveTextContent('Maya');
    await click('ai-polish-scene-button');
    expect(lib.runPolishScene.mock.calls[0]![2]).toEqual([
      { name: 'Maya', skeleton: expect.anything() },
    ]);
    expect(lib.runPolishScene.mock.calls[0]![3]).toBe('medium');
    expect(screen.getByTestId('ai-scene-before')).toHaveTextContent(
      'Not one of them knows how it ends.'
    );
    expect(screen.getByTestId('ai-scene-after')).toHaveTextContent(
      'Twelve drafts. (polished)'
    );

    await click('ai-scene-replace');
    expect(texts(host)).toContain('Twelve drafts. (polished)');
    expect(texts(host)).not.toContain(
      'Twelve drafts. Not one of them knows how it ends.'
    );
    expect(screen.getByTestId('ai-polish-scene-note')).toHaveTextContent(
      'Scene replaced.'
    );
    expect(screen.queryByTestId('ai-scene-proposal')).toBeNull();
  });

  it('cannot run without a scene or without a speaker', () => {
    const host = createMemoryHost();
    const { rerender } = renderWithHost(
      <PolishSceneSection host={host} scene={null} />
    );
    expect(screen.getByTestId('ai-polish-scene-scope')).toHaveTextContent(
      'Scope: Current scene (click in the script to choose a scene)'
    );
    expect(screen.getByTestId('ai-polish-scene-button')).toBeDisabled();
    // The seed's "Maya" cue has no character entity behind it.
    rerender(<PolishSceneSection host={host} scene={sceneOf(host)} />);
    expect(
      screen.getByText('No character speaks in this scene yet.')
    ).toBeInTheDocument();
    expect(screen.getByTestId('ai-polish-scene-button')).toBeDisabled();
  });
});

describe('SmartPasteSection', () => {
  const plots = {
    mainPlot: 'A keeper finds a door.',
    subplots: [{ name: 'The debt', text: 'She owes the harbour master.' }],
  };

  it('reads the clipboard for the chosen kind, previews plots and writes them', async () => {
    const host = createMemoryHost();
    lib.readClipboard.mockResolvedValue({
      text: 'A keeper finds a door. She owes money.',
      styled: false,
    });
    lib.runSmartPastePlots.mockResolvedValue({ status: 'ok', result: plots });
    renderWithHost(
      <SmartPasteSection host={host} scene={null} onInserted={vi.fn()} />
    );
    expect(screen.queryByTestId('smart-paste-source')).toBeNull();
    await act(async () => choose('smart-paste-select', 'plots'));
    expect(screen.getByTestId('smart-paste-source')).toHaveAttribute(
      'data-kind',
      'plots'
    );
    expect(screen.getByTestId('smart-paste-words')).toHaveTextContent(
      'Clipboard: 8 words, plain text'
    );
    expect(screen.getByTestId('smart-paste-excerpt')).toHaveTextContent(
      'A keeper finds a door.'
    );
    expect(screen.getByTestId('smart-paste-run')).toHaveTextContent(
      'Build plots'
    );

    await click('smart-paste-run');
    expect(lib.runSmartPastePlots).toHaveBeenCalledWith(
      lib.ai,
      'A keeper finds a door. She owes money.'
    );
    const cards = screen.getAllByTestId('smart-paste-plot');
    expect(cards).toHaveLength(2);
    expect(cards[1]).toHaveAttribute('data-status', 'new');
    expect(cards[1]).toHaveTextContent('The debt');

    await click('smart-paste-apply');
    expect(screen.getByTestId('smart-paste-note')).toHaveTextContent(
      '2 plots written'
    );
    expect(screen.getByTestId('smart-paste-note')).toHaveTextContent(
      'See Catalog, Story. You can undo this from the editor.'
    );
    // Applied for real: the same plots are now all kept.
    const real = await vi.importActual<
      typeof import('@sudobility/screenwriter_lib')
    >('@sudobility/screenwriter_lib');
    expect(real.planPlots(host, plots).every(c => c.kind === 'kept')).toBe(
      true
    );
    expect(screen.queryByTestId('smart-paste-result')).toBeNull();
    expect(screen.queryByTestId('smart-paste-source')).toBeNull();
  });

  it('offers a box to paste into when the clipboard cannot be read', async () => {
    const host = createMemoryHost();
    lib.readClipboard.mockRejectedValue(new Error('denied'));
    renderWithHost(
      <SmartPasteSection host={host} scene={null} onInserted={vi.fn()} />
    );
    await act(async () => choose('smart-paste-select', 'plots'));
    expect(screen.getByTestId('smart-paste-clip-error')).toHaveTextContent(
      'The browser did not allow reading the clipboard.'
    );
    expect(screen.getByTestId('smart-paste-run')).toBeDisabled();

    fireEvent.paste(screen.getByTestId('smart-paste-box'), {
      clipboardData: {
        getData: (type: string) =>
          type === 'text/html'
            ? '<h1>Outline</h1><p>A keeper finds a door.</p>'
            : 'Outline A keeper finds a door.',
      },
    });
    expect(screen.getByTestId('smart-paste-excerpt')).toHaveTextContent(
      '# Outline'
    );
    expect(screen.getByTestId('smart-paste-words')).toHaveTextContent(
      'styled text'
    );
    expect(screen.queryByTestId('smart-paste-clip-error')).toBeNull();
    expect(screen.getByTestId('smart-paste-run')).toBeEnabled();
  });

  it('refuses a text that is too long for the kind', async () => {
    const host = createMemoryHost();
    lib.readClipboard.mockResolvedValue({
      text: 'word '.repeat(8001),
      styled: false,
    });
    renderWithHost(
      <SmartPasteSection host={host} scene={null} onInserted={vi.fn()} />
    );
    await act(async () => choose('smart-paste-select', 'script'));
    expect(screen.getByTestId('smart-paste-too-long')).toHaveTextContent(
      'That is too long for Script: at most 8,000 words at once.'
    );
    expect(screen.getByTestId('smart-paste-run')).toBeDisabled();
  });

  it('formats a script and inserts it after the current scene', async () => {
    const host = createMemoryHost();
    const scene = sceneOf(host);
    const before = texts(host).length;
    const onInserted = vi.fn();
    lib.readClipboard.mockResolvedValue({ text: 'Some text.', styled: true });
    lib.runSmartPasteScript.mockResolvedValue({
      status: 'ok',
      result: {
        scenes: [
          {
            heading: 'INT. FIXTURE ROOM - DAY',
            elements: [{ type: 'action', text: 'This is a canned line.' }],
          },
        ],
      },
    });
    renderWithHost(
      <SmartPasteSection host={host} scene={scene} onInserted={onInserted} />
    );
    await act(async () => choose('smart-paste-select', 'script'));
    await click('smart-paste-run');
    expect(screen.getByTestId('smart-paste-scene')).toHaveTextContent(
      'INT. FIXTURE ROOM - DAY'
    );
    expect(screen.getByTestId('smart-paste-target')).toHaveTextContent(
      'Goes after the scene int. writers room - night.'
    );
    await click('smart-paste-apply');
    expect(texts(host)).toHaveLength(before + 2);
    expect(texts(host)).toContain('This is a canned line.');
    expect(screen.getByTestId('smart-paste-note')).toHaveTextContent(
      'Inserted 2 elements after "int. writers room - night". You can undo this from the editor.'
    );
    expect(onInserted).toHaveBeenCalledTimes(1);
  });

  it('builds characters: a new one is ticked, and applying creates it', async () => {
    const host = createMemoryHost();
    lib.readClipboard.mockResolvedValue({ text: 'Mara, 40.', styled: false });
    lib.runSmartPasteCharacters.mockResolvedValue({
      status: 'ok',
      result: {
        characters: [
          { name: 'Mara Lind', aliases: [], stages: [{ age: '40' }] },
        ],
      },
    });
    renderWithHost(
      <SmartPasteSection host={host} scene={null} onInserted={vi.fn()} />,
      { texts: { smartPaste: { badgeNew: 'neu' } } }
    );
    await act(async () => choose('smart-paste-select', 'characters'));
    await click('smart-paste-run');
    const card = screen.getByTestId('smart-paste-character');
    expect(card).toHaveAttribute('data-status', 'new');
    expect(card).toHaveTextContent('Mara Lind');
    expect(card).toHaveTextContent('neu');
    expect(screen.getByTestId('smart-paste-stage')).toHaveTextContent(
      'Age 40: age only'
    );
    expect(screen.getByTestId('smart-paste-apply')).toHaveTextContent(
      'Apply (1)'
    );
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByTestId('smart-paste-apply')).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    await click('smart-paste-apply');
    expect(screen.getByTestId('smart-paste-note')).toHaveTextContent(
      '1 character added (Mara Lind). See Catalog, Characters.'
    );
    await waitFor(() =>
      expect(
        host.model
          .entities({ kind: 'character' } as never)
          .map((e: { name: string }) => e.name)
      ).toContain('Mara Lind')
    );
  });
});

describe('what the web keeps from its old library', () => {
  it('scope menus: the test id on the trigger, "Current scene" its own option, greyed out without a scene', () => {
    const real = createMemoryHost();
    const view = renderWithHost(
      <InsertShotsSection host={real} scene={null} />
    );
    const scope = screen.getByTestId('ai-insert-shots-scope');
    expect(scope.tagName).toBe('SELECT');
    expect(scope).toHaveAttribute('aria-label', 'What to break down');
    // The visible label is a real <label> around the control.
    expect(scope.closest('label')).toHaveTextContent('What to break down');
    expect(screen.getByTestId('ai-insert-shots-scope-scene')).toBeDisabled();
    expect(
      screen.getByText('(click in the script to choose a scene)')
    ).toBeInTheDocument();
    view.rerender(<InsertShotsSection host={real} scene={sceneOf(real)} />);
    expect(screen.getByTestId('ai-insert-shots-scope-scene')).toBeEnabled();
  });

  it('AssignBeat: the same for its scope', async () => {
    const actual = await vi.importActual<
      typeof import('@sudobility/screenwriter_lib')
    >('@sudobility/screenwriter_lib');
    const host = createMemoryHost();
    actual.createBeat(host, { title: 'Catalyst' });
    renderWithHost(<AssignBeatSection host={host} scene={null} />);
    expect(screen.getByTestId('ai-assign-beat-scope')).toHaveAttribute(
      'aria-label',
      'What to assign'
    );
    expect(screen.getByTestId('ai-assign-beat-scope-scene')).toBeDisabled();
  });

  it('GenerateScript: fields inside their labels, spell-checked, scenes in an ordered list', async () => {
    const host = createMemoryHost();
    lib.runGenerateScript.mockResolvedValue({
      status: 'ok',
      result: {
        title: null,
        scenes: [
          {
            heading: { intExt: 'INT', location: 'ROOM', time: 'DAY' },
            elements: [{ type: 'action', text: 'Dust.' }],
          },
        ],
      },
    });
    renderWithHost(<GenerateScriptSection host={host} onInserted={vi.fn()} />);
    const story = screen.getByTestId('ai-story');
    expect(story.tagName).toBe('TEXTAREA');
    expect(story).toHaveAttribute('rows', '6');
    expect(story).toHaveAttribute('spellcheck', 'true');
    expect(story).toHaveAttribute('autocorrect', 'off');
    expect(story.closest('label')).toHaveTextContent('Story');
    const title = screen.getByTestId('ai-story-title');
    expect(title).toHaveAttribute('spellcheck', 'true');
    expect(title).toHaveClass('text-sm');
    fireEvent.change(story, { target: { value: 'A door.' } });
    await click('ai-generate-script');
    const scene = screen.getByTestId('ai-script-scene');
    expect(scene.tagName).toBe('LI');
    expect(scene.parentElement!.tagName).toBe('OL');
  });

  it('PolishScene: the intensity menu keeps its own accessible name', () => {
    const host = createMemoryHost();
    renderWithHost(<PolishSceneSection host={host} scene={null} />);
    expect(screen.getByLabelText('Scene polish intensity')).toBeInTheDocument();
  });

  it('RevisionSummary: changes are list items, added and moved keep their hues', async () => {
    const host = createMemoryHost();
    lib.snapshots = {
      data: {
        snapshots: [{ id: 's', name: 'Draft', createdAt: '2026-01-01' }],
      },
    };
    lib.runRevisionDiff.mockResolvedValue({
      status: 'ok',
      result: {
        summary: 'Shorter.',
        changes: [
          { kind: 'added', title: 'A', detail: '' },
          { kind: 'moved', title: 'B', detail: 'later' },
        ],
        arcs: [{ subject: 'Maya', change: 'colder' }],
      },
    });
    renderWithHost(<RevisionSummarySection documentId='d1' host={host} />);
    await click('ai-revision-button');
    const changes = screen.getAllByTestId('ai-revision-change');
    expect(changes[0]!.tagName).toBe('LI');
    expect(changes[0]!.parentElement!.tagName).toBe('UL');
    expect(changes[0]!.querySelector('.bg-success\\/10')).toHaveTextContent(
      'added'
    );
    expect(changes[1]!.querySelector('.bg-info\\/10')).toHaveTextContent(
      'moved'
    );
    expect(screen.getByTestId('ai-revision-arc').tagName).toBe('LI');
  });

  it('ScriptBreakdown: Copy is always there', async () => {
    const host = createMemoryHost({ seed: THREE_SCENES });
    const id = String(host.model.scenes()[0]!.id);
    lib.runScriptBreakdown.mockResolvedValue({
      status: 'ok',
      result: {
        scenes: [
          { sceneId: id, elements: [{ category: 'props', items: ['Lamp'] }] },
        ],
      },
    });
    renderWithHost(<ScriptBreakdownSection host={host} onJumpTo={vi.fn()} />);
    await click('ai-breakdown-button');
    expect(screen.getByTestId('ai-breakdown-copy')).toBeInTheDocument();
  });

  it('checkboxes are real inputs with their own names', async () => {
    const host = createMemoryHost();
    lib.readClipboard.mockResolvedValue({ text: 'Mara, 40.', styled: false });
    lib.runSmartPasteCharacters.mockResolvedValue({
      status: 'ok',
      result: {
        characters: [
          { name: 'Mara Lind', aliases: [], stages: [{ age: '40' }] },
        ],
      },
    });
    renderWithHost(
      <SmartPasteSection host={host} scene={null} onInserted={vi.fn()} />
    );
    await act(async () => choose('smart-paste-select', 'characters'));
    await click('smart-paste-run');
    const box = screen.getByLabelText('Apply Mara Lind') as HTMLInputElement;
    expect(box.tagName).toBe('INPUT');
    expect(box.type).toBe('checkbox');
    expect(box.checked).toBe(true);
    // The whole character is the checkbox's label.
    expect(box.closest('label')).toHaveTextContent('Mara Lind');
    expect(screen.getByTestId('smart-paste-character').tagName).toBe('LI');
  });
});
