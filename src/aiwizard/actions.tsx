import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Text, Box } from '@sudobility/ui/components';
import {
  checkSceneReview,
  useScreenwriter,
} from '@sudobility/screenwriter_lib';
import {
  REVIEW_KINDS,
  type ReviewKind,
  type SceneSummaryStatus,
} from '@sudobility/screenwriter_types';
import {
  AssignBeatSection,
  GenerateScriptSection,
  InsertShotsSection,
  PolishSceneSection,
  RevisionSummarySection,
  ScriptBreakdownSection,
  SmartPasteSection,
  TensionCurveSection,
} from '../aiscene';
import {
  AgentActSection,
  AlternatesSection,
  AssistantSection,
  LoglineSynopsisSection,
  ToneSection,
} from '../aitext';
import { AiRunButton, ChipSelect, Section, StatusLine } from '../common';
import { useTexts } from '../host';
import { StoryboardSection } from '../images';
import { DynamicText } from '../common/DynamicText';
import { Check } from '../common/Field';
import { fill, plural } from '../texts';
import { DEFAULT_AIWIZARD_TEXTS, type AiwizardTexts } from '../texts/aiwizard';
import {
  Progress,
  ReportView,
  SuggestionReview,
  fillNodes,
  type AiWizardCtx,
} from './shared';

export type AiGroup =
  'generate' | 'review' | 'polish' | 'analyze' | 'assistant';

/**
 * The English group headings. Kept for compatibility: the UI reads the
 * `aiGroups` texts (see `useAiActionTexts`).
 */
export const GROUP_LABEL: Record<AiGroup, string> = {
  ...DEFAULT_AIWIZARD_TEXTS.aiGroups,
};

export const GROUP_ORDER: AiGroup[] = [
  'generate',
  'review',
  'polish',
  'analyze',
  'assistant',
];

export interface AiAction {
  id: string;
  group: AiGroup;
  /** English; the UI shows the host's text (see `useAiActionTexts`). */
  title: string;
  /** English; the UI shows the host's text. */
  blurb: string;
  /** Extra search words, English and lower case; the search reads the host's. */
  keywords?: string[];
  /** The options screen body for this action. */
  Options: (props: { ctx: AiWizardCtx }) => ReactNode;
}

const camel = (id: string) =>
  id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

/** A bold run inside a line (`<strong>`) on the web; React Native's notes were plain text. */
function Bold({ children }: { children: ReactNode }) {
  return (
    <DynamicText
      as='strong'
      className={UI_PLATFORM === 'web' ? 'font-bold' : undefined}
    >
      {children}
    </DynamicText>
  );
}

/** A control under its visible label (a `<label>` around it on the web). */
function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box as='label' className='flex flex-col gap-1'>
      <DynamicText className='text-xs text-muted-foreground'>
        {label}
      </DynamicText>
      {children}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Custom actions. Each runs on its own screen, reached from the list, and
// shows progress and results under the execute button, so the first-use
// consent prompt and a re-run stay on the same screen.
// ---------------------------------------------------------------------------

function CoverageReviewOptions({ ctx }: { ctx: AiWizardCtx }) {
  const { ai, host, documentId, scene } = ctx;
  const texts = useTexts();
  const t = texts.aiCoverage;
  const sw = useScreenwriter();
  const [reviewScope, setReviewScope] = useState<'script' | 'scene'>('script');
  const [summaries, setSummaries] = useState<SceneSummaryStatus[] | null>(null);
  const jobStatus = ai.job?.status;
  useEffect(() => {
    let on = true;
    sw.client
      .listSceneSummaries(documentId)
      .then(r => on && setSummaries(r.scenes))
      .catch(() => on && setSummaries([]));
    return () => {
      on = false;
    };
  }, [sw, documentId, jobStatus]);

  const allScenes = host.model
    .scenes()
    .map(s => ({ id: String(s.id), heading: s.headingText }));
  const sceneCheck = checkSceneReview(allScenes, scene?.id, summaries);
  const sceneScope = reviewScope === 'scene';
  const sceneAllowed = !!scene && sceneCheck.allowed;
  const canReview = !sceneScope || sceneAllowed;
  const job = ai.job;
  const activeTask =
    job?.status === 'queued' || job?.status === 'running' ? job?.task : null;
  const startReview = () =>
    void (sceneScope && scene
      ? ai.startReview(undefined, { sceneIds: [scene.id], storySoFar: true })
      : ai.startReview());

  const heading = <Bold>{scene?.heading || texts.aiScene.untitledScene}</Bold>;
  let note: ReactNode;
  if (!scene) note = t.noScene;
  else if (sceneCheck.allowed) {
    note = sceneScope
      ? fillNodes(t.sceneFull, {
          heading,
          context:
            sceneCheck.before > 0
              ? plural(
                  sceneCheck.before,
                  t.contextBeforeOne,
                  t.contextBeforeOther
                )
              : t.contextFirst,
          outdated:
            sceneCheck.outdated > 0
              ? plural(sceneCheck.outdated, t.outdatedOne, t.outdatedOther)
              : '',
        })
      : fillNodes(t.sceneAlso, { heading });
  } else if (summaries === null) note = t.checkingSummaries;
  else {
    const missing = sceneCheck.missing.length;
    note = fillNodes(t.blocked, {
      heading,
      missing,
      scenes: plural(sceneCheck.before, t.scenesBeforeOne, t.scenesBeforeOther),
      have: missing === 1 ? t.haveOne : t.haveOther,
      position: sceneCheck.missing[0]?.position,
      first: sceneCheck.missing[0]?.heading || t.untitled,
    });
  }

  return (
    <Section testID='ai-review-section' title={t.heading} description={t.blurb}>
      <Labeled label={t.scopeLabel}>
        {UI_PLATFORM === 'web' ? (
          // The web's menu greys out "Current scene" while it cannot be reviewed.
          <ChipSelect
            as='menu'
            testID='ai-review-scope'
            label={t.scopeLabel}
            triggerClassName='w-full bg-card'
            value={reviewScope}
            onChange={v => setReviewScope(v as 'script' | 'scene')}
            disabled={ai.busy}
            options={[
              { value: 'script', label: t.scopeScript },
              { value: 'scene', label: t.scopeScene, disabled: !sceneAllowed },
            ]}
          />
        ) : (
          <ChipSelect
            testID='ai-review-scope'
            label={t.scopeLabel}
            value={reviewScope}
            onChange={v => setReviewScope(v as 'script' | 'scene')}
            disabled={ai.busy}
            options={[
              { value: 'script', label: t.scopeScript },
              { value: 'scene', label: t.scopeScene },
            ]}
          />
        )}
      </Labeled>
      <DynamicText
        as='p'
        testID='ai-review-scope-note'
        data={{ 'scene-allowed': sceneAllowed }}
        className='text-xs text-muted-foreground'
      >
        {note}
      </DynamicText>
      <AiRunButton
        testID='ai-review-button'
        className='self-start'
        label={sceneScope ? t.runScene : t.runScript}
        disabled={ai.busy || !canReview}
        onClick={startReview}
      />
      {activeTask === 'coverage' ? <Progress ai={ai} /> : null}
      {job?.task === 'coverage' && job.status === 'cancelled' ? (
        <StatusLine>{t.cancelled}</StatusLine>
      ) : null}
      {ai.report ? (
        <ReportView
          report={ai.report}
          createdAt={ai.reportCreatedAt}
          host={host}
          onJumpTo={ctx.onJumpTo}
        />
      ) : null}
    </Section>
  );
}

/** The name of a focused-review kind: the host's text, or the kind itself capitalised. */
function reviewKindLabel(
  t: AiwizardTexts['aiReviewKinds'],
  kind: string
): string {
  return (
    (t as unknown as Record<string, string | undefined>)[camel(kind)] ??
    kind.charAt(0).toUpperCase() + kind.slice(1).replace('-', ' ')
  );
}

function FocusedReviewOptions({ ctx }: { ctx: AiWizardCtx }) {
  const { ai, scene } = ctx;
  const texts = useTexts();
  const t = texts.aiFocusedReview;
  const [reviewKind, setReviewKind] = useState<ReviewKind>('character');
  const [focusScene, setFocusScene] = useState(false);
  const usable = ai.status?.available === true;
  const job = ai.job;
  const activeTask =
    job?.status === 'queued' || job?.status === 'running' ? job?.task : null;
  const startFocused = () =>
    void ai.startFocusedReview(
      reviewKind,
      focusScene && scene ? { sceneIds: [scene.id] } : undefined
    );
  const result = ai.reviewResult;

  return (
    <Section
      testID='ai-focused-review-section'
      title={t.heading}
      description={t.blurb}
    >
      <Labeled label={t.kindLabel}>
        <ChipSelect
          testID='ai-review-kind'
          label={t.kindLabel}
          triggerClassName='w-full bg-card'
          value={reviewKind}
          onChange={v => setReviewKind(v as ReviewKind)}
          disabled={ai.busy}
          options={REVIEW_KINDS.map(k => ({
            value: k,
            label: reviewKindLabel(texts.aiReviewKinds, k),
          }))}
        />
      </Labeled>
      {scene ? (
        <Check
          size='sm'
          label={t.onlyScene}
          checked={focusScene}
          disabled={ai.busy}
          onChange={setFocusScene}
          className='gap-1 text-xs text-muted-foreground'
        />
      ) : null}
      <AiRunButton
        testID='ai-focused-review-button'
        className='self-start'
        label={fill(t.run, {
          kind: reviewKindLabel(texts.aiReviewKinds, reviewKind).toLowerCase(),
        })}
        disabled={ai.busy || !usable}
        onClick={startFocused}
      />
      {activeTask === 'review' ? <Progress ai={ai} /> : null}
      {job?.task === 'review' && job.status === 'cancelled' ? (
        <StatusLine>{t.cancelled}</StatusLine>
      ) : null}
      {result ? (
        <Box
          testID='ai-focused-review-result'
          className='flex flex-col gap-1 rounded border border-border bg-card p-2'
        >
          <Text size='xs' weight='medium'>
            {result.count === 0
              ? t.noIssues
              : plural(result.count, t.addedOne, t.addedOther, {
                  kind: result.reviewKind,
                })}
          </Text>
          {result.summary ? (
            <Text size='xs' color='muted' className='whitespace-pre-wrap'>
              {result.summary}
            </Text>
          ) : null}
          {result.verdict ? (
            <Text size='xs' color='muted'>
              {result.verdictRationale
                ? fill(t.verdictRationale, {
                    verdict: result.verdict,
                    rationale: result.verdictRationale,
                  })
                : fill(t.verdict, { verdict: result.verdict })}
            </Text>
          ) : null}
        </Box>
      ) : null}
    </Section>
  );
}

function PolishOptions({ ctx }: { ctx: AiWizardCtx }) {
  const { ai, scene } = ctx;
  const texts = useTexts();
  const t = texts.aiPolish;
  const job = ai.job;
  const activeTask =
    job?.status === 'queued' || job?.status === 'running' ? job?.task : null;
  const startPolish = () => {
    if (scene) void ai.startPolish({ sceneIds: [scene.id] });
  };
  return (
    <Section testID='ai-polish-section' title={t.heading} description={t.blurb}>
      <DynamicText
        as='p'
        testID='ai-polish-scope'
        className='text-sm text-foreground'
      >
        {fillNodes(t.scope, {
          scope: <Bold>{t.scopeName}</Bold>,
          scene: scene ? (
            fill(t.scopeHeading, {
              heading: scene.heading || texts.aiScene.untitledScene,
            })
          ) : (
            <DynamicText
              className={
                UI_PLATFORM === 'web' ? 'text-muted-foreground' : undefined
              }
            >
              {t.scopeChoose}
            </DynamicText>
          ),
        })}
      </DynamicText>
      <AiRunButton
        testID='ai-polish-button'
        className='self-start'
        label={t.run}
        disabled={ai.busy || !scene}
        onClick={startPolish}
      />
      {activeTask === 'polish.dialogue' ? <Progress ai={ai} /> : null}
      {job?.task === 'polish.dialogue' && job.status === 'cancelled' ? (
        <StatusLine>{t.cancelled}</StatusLine>
      ) : null}
      {ai.polishFoundNothing ? <StatusLine>{t.foundNothing}</StatusLine> : null}
      <SuggestionReview ctx={ctx} onRerun={startPolish} canRerun={!!scene} />
    </Section>
  );
}

function TrimOptions({ ctx }: { ctx: AiWizardCtx }) {
  const { ai, scene } = ctx;
  const t = useTexts().aiTrim;
  const usable = ai.status?.available === true;
  const job = ai.job;
  const activeTask =
    job?.status === 'queued' || job?.status === 'running' ? job?.task : null;
  const startTrim = () =>
    void ai.startTrim(scene ? { sceneIds: [scene.id] } : undefined);
  return (
    <Section
      testID='ai-trim-section'
      title={t.heading}
      description={scene ? t.blurbScene : t.blurbScript}
    >
      <AiRunButton
        testID='ai-trim-button'
        className='self-start'
        label={scene ? t.runScene : t.runScript}
        disabled={ai.busy || !usable}
        onClick={startTrim}
      />
      {activeTask === 'trim' ? <Progress ai={ai} /> : null}
      {job?.task === 'trim' && job.status === 'cancelled' ? (
        <StatusLine>{t.cancelled}</StatusLine>
      ) : null}
      <SuggestionReview ctx={ctx} onRerun={startTrim} canRerun={usable} />
    </Section>
  );
}

// ---------------------------------------------------------------------------
// The registry. Self-contained sections are rendered as they are; the four
// above are custom. Titles, blurbs and keywords are the English defaults of
// the `aiActions` texts.
// ---------------------------------------------------------------------------

type ActionKey = keyof AiwizardTexts['aiActions'] extends infer K
  ? K extends `${infer Base}Title`
    ? Base
    : never
  : never;

function action(
  id: string,
  group: AiGroup,
  Options: AiAction['Options']
): AiAction {
  const key = camel(id) as ActionKey;
  const t = DEFAULT_AIWIZARD_TEXTS.aiActions;
  return {
    id,
    group,
    title: t[`${key}Title`],
    blurb: t[`${key}Blurb`],
    keywords: t[`${key}Keywords`],
    Options,
  };
}

export const AI_ACTIONS: AiAction[] = [
  action('generate', 'generate', ({ ctx }) => (
    <GenerateScriptSection host={ctx.host} onInserted={ctx.onJumpTo} />
  )),
  action('insert-shots', 'generate', ({ ctx }) => (
    <InsertShotsSection
      host={ctx.host}
      scene={ctx.scene}
      onJumpTo={ctx.onJumpTo}
    />
  )),
  action('storyboard', 'generate', ({ ctx }) => (
    <StoryboardSection
      host={ctx.host}
      documentId={ctx.documentId}
      scene={ctx.scene}
      onView={ctx.onViewStoryboard}
    />
  )),
  action('assign-beat', 'analyze', ({ ctx }) => (
    <AssignBeatSection host={ctx.host} scene={ctx.scene} />
  )),
  action('smart-paste', 'generate', ({ ctx }) => (
    <SmartPasteSection
      host={ctx.host}
      scene={ctx.scene}
      onInserted={ctx.onJumpTo}
      readClipboard={ctx.readClipboard}
    />
  )),
  action('review', 'review', CoverageReviewOptions),
  action('focused-review', 'review', FocusedReviewOptions),
  action('breakdown', 'review', ({ ctx }) => (
    <ScriptBreakdownSection
      host={ctx.host}
      onJumpTo={ctx.onJumpTo}
      onCopy={ctx.onCopy}
    />
  )),
  action('tension', 'review', ({ ctx }) => (
    <TensionCurveSection host={ctx.host} onJumpTo={ctx.onJumpTo} />
  )),
  action('polish', 'polish', PolishOptions),
  action('trim', 'polish', TrimOptions),
  action('polish-scene', 'polish', ({ ctx }) => (
    <PolishSceneSection host={ctx.host} scene={ctx.scene} />
  )),
  action('tone', 'polish', ({ ctx }) => (
    <ToneSection
      host={ctx.host}
      sceneId={ctx.scene?.id}
      onJumpTo={ctx.onJumpTo}
    />
  )),
  action('alternates', 'polish', ({ ctx }) => (
    <AlternatesSection host={ctx.host} onJumpTo={ctx.onJumpTo} />
  )),
  action('logline', 'analyze', ({ ctx }) => (
    <LoglineSynopsisSection host={ctx.host} onCopy={ctx.onCopy} />
  )),
  action('revision', 'analyze', ({ ctx }) => (
    <RevisionSummarySection documentId={ctx.documentId} host={ctx.host} />
  )),
  action('assistant', 'assistant', ({ ctx }) => (
    <AssistantSection host={ctx.host} onJumpTo={ctx.onJumpTo} />
  )),
  action('agent', 'assistant', ({ ctx }) => (
    <AgentActSection host={ctx.host} onJumpTo={ctx.onJumpTo} />
  )),
];

export function actionById(id: string): AiAction | undefined {
  return AI_ACTIONS.find(a => a.id === id);
}

/** What `useAiActionTexts` gives: the host's wording of the registry. */
export interface AiActionTexts {
  /** The action with `title`, `blurb` and `keywords` in the host's texts (an action without texts is returned as it is). */
  action(action: AiAction): AiAction;
  /** A group's heading. */
  group(group: AiGroup): string;
}

/**
 * The host's texts for the static registry: `AI_ACTIONS` and `GROUP_LABEL`
 * hold the English defaults, and everything drawn goes through this lookup
 * (`aiActions.<id>Title` / `Blurb` / `Keywords`, `aiGroups.<group>`).
 */
export function useAiActionTexts(): AiActionTexts {
  const texts = useTexts();
  return useMemo(() => {
    const actions = texts.aiActions as unknown as Record<
      string,
      string | string[] | undefined
    >;
    return {
      action: a => {
        const key = camel(a.id);
        const title = actions[`${key}Title`];
        const blurb = actions[`${key}Blurb`];
        const keywords = actions[`${key}Keywords`];
        return {
          ...a,
          title: typeof title === 'string' ? title : a.title,
          blurb: typeof blurb === 'string' ? blurb : a.blurb,
          keywords: Array.isArray(keywords) ? keywords : a.keywords,
        };
      },
      group: g => texts.aiGroups[g] ?? GROUP_LABEL[g],
    };
  }, [texts]);
}

/**
 * Filter + group the actions for the list screen. The actions come back in
 * the host's texts, each group with its `label`; the search reads those.
 */
export function useFilteredGroups(
  query: string
): { group: AiGroup; label: string; actions: AiAction[] }[] {
  const localized = useAiActionTexts();
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (a: AiAction, label: string) =>
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.blurb.toLowerCase().includes(q) ||
      (a.keywords ?? []).some(k => k.includes(q)) ||
      label.toLowerCase().includes(q);
    return GROUP_ORDER.map(group => {
      const label = localized.group(group);
      return {
        group,
        label,
        actions: AI_ACTIONS.filter(a => a.group === group)
          .map(localized.action)
          .filter(a => match(a, label)),
      };
    }).filter(g => g.actions.length > 0);
  }, [query, localized]);
}
