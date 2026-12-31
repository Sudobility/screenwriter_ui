import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import {
  Box,
  Pressable,
  Spinner,
  Text,
  Tooltip,
  cn,
} from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type { ClipboardText, useAi } from '@sudobility/screenwriter_lib';
import type {
  AiNote,
  CoverageReport,
  Suggestion,
} from '@sudobility/screenwriter_types';
import {
  AiRunButton,
  BUTTON_OUTLINE,
  BUTTON_PRIMARY,
  OutlineButton,
  WordDiff,
} from '../common';
import { Icon, useTexts } from '../host';
import { NoteFixes } from '../panels';
import { DynamicText } from '../common/DynamicText';
import { FoldingBlock } from '../common/FoldingBlock';
import { Check } from '../common/Field';
import { fill } from '../texts';
import type { AiwizardTexts } from '../texts/aiwizard';

export type AiHook = ReturnType<typeof useAi>;

/** The live context every wizard screen/action reads. Rebuilt on each AiWizard render so AI state is fresh. */
export interface AiWizardCtx {
  documentId: string;
  host: ScriptEditorHost;
  ai: AiHook;
  scene: { id: string; heading: string } | null;
  onJumpTo(sceneId: string): void;
  /** Open a scene's storyboard in the detail pane (used by the Generate storyboard result link). */
  onViewStoryboard(sceneId: string): void;
  /** Back to the action list. */
  back(): void;
  /** Reads the clipboard (forwarded to Smart paste); a React Native app passes it. */
  readClipboard?: () => Promise<ClipboardText>;
  /** Copies a text (forwarded to Logline & synopsis and Script breakdown); default: the platform's clipboard. */
  onCopy?: (text: string) => void;
}

/**
 * The English verdict names. Kept for compatibility: the UI reads the
 * `aiReport.verdict…` texts.
 */
export const VERDICT: Record<CoverageReport['verdict'], string> = {
  recommend: 'Recommend',
  consider: 'Consider',
  pass: 'Pass',
};

const verdictText = (
  t: AiwizardTexts['aiReport'],
  verdict: CoverageReport['verdict']
) =>
  ({
    recommend: t.verdictRecommend,
    consider: t.verdictConsider,
    pass: t.verdictPass,
  })[verdict] ?? verdict;

const SEVERITY_BOX: Record<AiNote['severity'], string> = {
  praise: 'bg-success/10',
  minor: 'bg-muted',
  moderate: 'bg-warning/10',
  major: 'bg-destructive/10',
};
const SEVERITY_COLOR: Record<
  AiNote['severity'],
  'success' | 'muted' | 'warning' | 'danger'
> = {
  praise: 'success',
  minor: 'muted',
  moderate: 'warning',
  major: 'danger',
};

/**
 * Fills `{name}` placeholders of a text with nodes (a bold heading), so a
 * translation keeps its own word order.
 */
export function fillNodes(
  text: string,
  values: Record<string, ReactNode>
): ReactNode[] {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return (
      <Fragment key={i}>
        {key !== undefined && key in values ? values[key] : part}
      </Fragment>
    );
  });
}

const WEB = UI_PLATFORM === 'web';
const CARD = 'flex flex-col rounded border border-border bg-card p-2';

/**
 * A small secondary button of the review: the web's small outlined button,
 * React Native's outlined twin of the run button (the same touch size).
 */
function SecondaryButton(props: {
  label: string;
  onClick(): void;
  disabled?: boolean;
  testID?: string;
  className?: string;
}) {
  return WEB ? (
    <OutlineButton {...props} />
  ) : (
    <AiRunButton variant='secondary' {...props} />
  );
}

/** The small uppercase heading of a report part (an `h4` on the web). */
function ReportHeading({ children }: { children: ReactNode }) {
  return (
    <DynamicText
      as='h4'
      className={
        WEB
          ? 'text-xs font-semibold uppercase text-muted-foreground'
          : 'text-[11px] font-bold uppercase text-muted-foreground'
      }
    >
      {children}
    </DynamicText>
  );
}

export interface NoteBodyProps {
  note: AiNote;
}

/** A review note: title, severity, category, then its text. */
export function NoteBody({ note }: NoteBodyProps) {
  const t = useTexts().aiReport;
  const severity =
    {
      praise: t.severityPraise,
      minor: t.severityMinor,
      moderate: t.severityModerate,
      major: t.severityMajor,
    }[note.severity] ?? note.severity;
  return (
    <Box className='flex flex-col gap-0.5'>
      <Box className='flex flex-row flex-wrap items-center gap-2'>
        <Text size='sm' weight='medium'>
          {note.title}
        </Text>
        <Box
          className={cn(
            'flex flex-row rounded px-1',
            SEVERITY_BOX[note.severity]
          )}
        >
          <Text
            size='xs'
            transform='uppercase'
            color={SEVERITY_COLOR[note.severity]}
          >
            {severity}
          </Text>
        </Box>
        <Text size='xs' color='muted' transform='uppercase'>
          {note.category}
        </Text>
      </Box>
      <Text size='xs' className='whitespace-pre-wrap'>
        {note.body}
      </Text>
    </Box>
  );
}

export interface ReportViewProps {
  report: CoverageReport;
  createdAt: string | null;
  host: ScriptEditorHost;
  onJumpTo(sceneId: string): void;
}

/** A coverage report: verdict, summary, strengths, weaknesses and notes by scene (each jumps to its scene). */
export function ReportView({
  report,
  createdAt,
  host,
  onJumpTo,
}: ReportViewProps) {
  const texts = useTexts();
  const t = texts.aiReport;
  return (
    <Box testID='ai-report' className='flex flex-col gap-3'>
      <DynamicText
        as='p'
        testID='ai-report-scope'
        data={{ scope: report.scope?.kind ?? 'script' }}
        className='text-xs font-medium text-foreground'
      >
        {report.scope?.kind === 'scene'
          ? fill(t.scopeScene, {
              heading: report.scope.heading || texts.aiScene.untitledScene,
            })
          : t.scopeScript}
      </DynamicText>
      {createdAt ? (
        <Text size='xs' color='muted'>
          {fill(t.lastReview, { date: new Date(createdAt).toLocaleString() })}
        </Text>
      ) : null}
      {report.logline ? (
        <Text size='sm' className='italic'>
          {report.logline}
        </Text>
      ) : null}
      <Box className='flex flex-row flex-wrap items-center gap-1'>
        <DynamicText
          testID='ai-verdict'
          className='rounded border border-border px-2 py-0.5 text-xs font-semibold text-foreground'
        >
          {verdictText(t, report.verdict)}
        </DynamicText>
        {report.genre.map(g => (
          <Box key={g} className='flex flex-row rounded bg-muted px-1.5 py-0.5'>
            <Text size='xs'>{g}</Text>
          </Box>
        ))}
      </Box>
      {report.verdictRationale ? (
        <Text size='xs'>{report.verdictRationale}</Text>
      ) : null}
      <Box as='section' className='flex flex-col gap-1'>
        <ReportHeading>{t.summary}</ReportHeading>
        <DynamicText
          as='p'
          testID='ai-report-summary'
          className='whitespace-pre-wrap text-sm text-foreground'
        >
          {report.summary}
        </DynamicText>
      </Box>
      {report.strengths.length > 0 ? (
        <Box as='section' testID='ai-strengths' className='flex flex-col gap-1'>
          <ReportHeading>{t.strengths}</ReportHeading>
          <Box as='ul' className='flex flex-col gap-2'>
            {report.strengths.map(n => (
              <Box as='li' key={n.id} className={CARD}>
                <NoteBody note={n} />
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
      {report.weaknesses.length > 0 ? (
        <Box
          as='section'
          testID='ai-weaknesses'
          className='flex flex-col gap-1'
        >
          <ReportHeading>{t.weaknesses}</ReportHeading>
          <Box as='ul' className='flex flex-col gap-2'>
            {report.weaknesses.map(n => (
              <Box as='li' key={n.id} testID='ai-weakness' className={CARD}>
                <NoteBody note={n} />
                <NoteFixes host={host} note={n} onJumpTo={onJumpTo} />
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
      {report.notesByScene.length > 0 ? (
        <Box
          as='section'
          testID='ai-scene-notes'
          className='flex flex-col gap-1'
        >
          <ReportHeading>{t.notesByScene}</ReportHeading>
          <Box as='ul' className='flex flex-col gap-3'>
            {report.notesByScene.map(g => (
              <Box
                as='li'
                key={g.sceneId}
                data={{ 'scene-id': g.sceneId }}
                className='flex flex-col gap-1'
              >
                <Pressable
                  testID='ai-scene-heading'
                  onClick={() => onJumpTo(g.sceneId)}
                  className='flex flex-row self-start'
                >
                  <Text size='xs' weight='semibold' className='underline'>
                    {g.heading || t.scene}
                  </Text>
                </Pressable>
                <Box
                  as='ul'
                  className={cn('flex flex-col', WEB ? 'gap-1' : 'gap-2')}
                >
                  {g.notes.map(n => (
                    <Box as='li' key={n.id} className='flex flex-col'>
                      {/* The web's own tooltip (`title`), and the scene on the button. */}
                      <Pressable
                        testID='ai-scene-note'
                        data={{ 'scene-id': g.sceneId }}
                        title={t.jumpToScene}
                        onClick={() =>
                          onJumpTo(n.anchors[0]?.sceneId ?? g.sceneId)
                        }
                        className={cn(CARD, 'w-full hover:bg-muted')}
                      >
                        <NoteBody note={n} />
                      </Pressable>
                      <NoteFixes
                        host={host}
                        note={n}
                        sceneId={g.sceneId}
                        onJumpTo={onJumpTo}
                      />
                    </Box>
                  ))}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}

function SuggestionCard({
  s,
  checked,
  onToggle,
  stale,
}: {
  s: Suggestion;
  checked: boolean;
  onToggle(): void;
  stale: boolean;
}) {
  const t = useTexts().aiSuggestions;
  const decided = s.status === 'accepted' || s.status === 'rejected';
  return (
    <Box
      as='li'
      testID='ai-suggestion'
      data={{
        'suggestion-id': s.id,
        'element-id': s.elementId,
        status: stale ? 'stale' : s.status,
      }}
      className={cn(
        'flex flex-col gap-1 rounded border bg-card p-2',
        stale ? 'border-warning' : 'border-border'
      )}
    >
      {decided || stale ? (
        <DynamicText as='p' testID='ai-suggestion-state' className='text-xs'>
          {stale ? (
            <DynamicText className='font-medium text-warning'>
              {t.outOfDate}
            </DynamicText>
          ) : null}
          {s.status === 'accepted' ? (
            <DynamicText className='font-medium text-success'>
              {t.accepted}
            </DynamicText>
          ) : null}
          {s.status === 'rejected' ? (
            <DynamicText className='font-medium text-muted-foreground'>
              {t.rejected}
            </DynamicText>
          ) : null}
        </DynamicText>
      ) : (
        // A real check box on the web (the e2e suite checks and unchecks it).
        <Check
          size='sm'
          aria-label={t.selectLabel}
          label={checked ? t.selected : t.notSelected}
          checked={checked}
          onChange={() => onToggle()}
          className='text-xs text-muted-foreground'
        />
      )}
      <Text size='xs' color='muted' transform='uppercase'>
        {t.before}
      </Text>
      <WordDiff before={s.before} after={s.after} side='before' />
      <Text size='xs' color='muted' transform='uppercase'>
        {t.after}
      </Text>
      <WordDiff before={s.before} after={s.after} side='after' />
      {s.rationale ? (
        <Text size='xs' color='muted' className='italic'>
          {s.rationale}
        </Text>
      ) : null}
    </Box>
  );
}

export interface SuggestionReviewProps {
  ctx: AiWizardCtx;
  /** Re-runs the action that made the suggestions (the stale notice's button). */
  onRerun(): void;
  canRerun: boolean;
}

/**
 * The accept/reject review of a polish/trim suggestion set. Shared by the
 * Polish and Trim actions: both produce `ai.suggestionSet`.
 */
export function SuggestionReview({
  ctx,
  onRerun,
  canRerun,
}: SuggestionReviewProps) {
  const { ai } = ctx;
  const t = useTexts().aiSuggestions;
  const set = ai.suggestionSet;
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const setId = set?.id;
  useEffect(() => setUnticked(new Set()), [setId]);
  const [staleNotice, setStaleNotice] = useState(false);
  useEffect(() => setStaleNotice(false), [setId]);

  if (!set) return null;

  const staleIds = new Set(ai.staleSuggestionIds);
  const isDecided = (s: Suggestion) =>
    s.status === 'accepted' || s.status === 'rejected';
  const pending = set.suggestions.filter(
    s => s.status === 'pending' && !staleIds.has(s.id)
  );
  const chosen = pending.filter(s => !unticked.has(s.id)).map(s => s.id);
  const openList = set.suggestions.filter(s => !isDecided(s));
  const decidedList = set.suggestions.filter(isDecided);
  const anyStale =
    staleIds.size > 0 || set.suggestions.some(s => s.status === 'stale');

  const acceptSome = async (ids: string[]) => {
    if (ids.length === 0) return;
    const r = await ai.accept(ids);
    if (!r.ok && r.reason === 'stale') setStaleNotice(true);
  };
  const acceptAll = async () => {
    const r = await ai.acceptAll();
    if (!r.ok && r.reason === 'stale') setStaleNotice(true);
  };

  const iconButton = cn(BUTTON_OUTLINE, 'flex flex-row items-center');
  const decidedSummary = fill(t.decided, {
    count: decidedList.length,
    accepted: set.counts.accepted,
    rejected: set.counts.rejected,
  });
  const decidedCards = decidedList.map(s => (
    <SuggestionCard
      key={s.id}
      s={s}
      stale={false}
      checked={false}
      onToggle={() => {}}
    />
  ));

  return (
    <Box
      testID='ai-suggestions'
      data={{ 'set-status': set.status }}
      className='flex flex-col gap-2'
    >
      {staleNotice || anyStale ? (
        <Box
          role='alert'
          testID='ai-stale-message'
          className='flex flex-col gap-1 rounded border border-warning bg-warning/10 p-2'
        >
          <Text size='sm' color='warning'>
            {t.stale}
          </Text>
          <SecondaryButton
            className='self-start'
            label={t.runAgain}
            disabled={ai.busy || !canRerun}
            onClick={onRerun}
          />
        </Box>
      ) : null}
      {openList.length > 0 ? (
        <Box
          as='ul'
          testID='ai-open-suggestions'
          className='flex flex-col gap-2'
        >
          {openList.map(s => (
            <SuggestionCard
              key={s.id}
              s={s}
              stale={staleIds.has(s.id) || s.status === 'stale'}
              checked={s.status === 'pending' && !unticked.has(s.id)}
              onToggle={() =>
                setUnticked(u => {
                  const n = new Set(u);
                  if (!n.delete(s.id)) n.add(s.id);
                  return n;
                })
              }
            />
          ))}
        </Box>
      ) : (
        <DynamicText
          as='p'
          testID='ai-all-decided'
          className='text-xs text-muted-foreground'
        >
          {t.allDecided}
        </DynamicText>
      )}
      {/* The web keeps the row in the page, hidden, when nothing is pending. */}
      {pending.length > 0 || WEB ? (
        <Box
          className={cn(
            'flex flex-row flex-wrap gap-2',
            pending.length === 0 && 'hidden'
          )}
        >
          <Tooltip content={t.acceptSelected} placement='top' delayShow={150}>
            <Pressable
              testID='ai-accept-selected'
              label={t.acceptSelected}
              disabled={ai.deciding || chosen.length === 0}
              onClick={() => void acceptSome(chosen)}
              className={cn(BUTTON_PRIMARY, 'flex flex-row items-center gap-1')}
            >
              <Icon name='check' className='h-4 w-4 text-primary-foreground' />
              <Text size='sm' className='text-primary-foreground'>
                {chosen.length}
              </Text>
            </Pressable>
          </Tooltip>
          <Tooltip content={t.acceptAll} placement='top' delayShow={150}>
            <Pressable
              testID='ai-accept-all'
              label={t.acceptAll}
              disabled={ai.deciding || pending.length === 0}
              onClick={() => void acceptAll()}
              className={iconButton}
            >
              <Icon name='checkCircle' className='h-4 w-4 text-foreground' />
            </Pressable>
          </Tooltip>
          <Tooltip content={t.reject} placement='top' delayShow={150}>
            <Pressable
              testID='ai-reject'
              label={t.reject}
              disabled={ai.deciding || pending.length === 0}
              onClick={() => void ai.reject()}
              className={iconButton}
            >
              <Icon name='xMark' className='h-4 w-4 text-foreground' />
            </Pressable>
          </Tooltip>
        </Box>
      ) : null}
      {decidedList.length === 0 ? null : WEB ? (
        // Folded until opened (`details` / `summary`).
        <FoldingBlock
          testID='ai-decided'
          summaryTestID='ai-decided-toggle'
          className='text-xs'
          summaryClassName='text-muted-foreground'
          summary={decidedSummary}
        >
          <Box as='ul' className='mt-2 flex flex-col gap-2'>
            {decidedCards}
          </Box>
        </FoldingBlock>
      ) : (
        // React Native lists them under their count, always open.
        <Box testID='ai-decided' className='flex flex-col gap-2'>
          <Text size='xs' color='muted' className='text-[11px]'>
            {decidedSummary}
          </Text>
          {decidedCards}
        </Box>
      )}
      <DynamicText
        as='p'
        testID='ai-set-counts'
        className='text-[11px] text-muted-foreground'
      >
        {fill(t.counts, set.counts)}
        {set.counts.stale > 0 ? fill(t.countsStale, set.counts) : ''}
      </DynamicText>
    </Box>
  );
}

export interface ProgressProps {
  ai: AiHook;
}

/** The running job's stage with a Cancel button. */
export function Progress({ ai }: ProgressProps) {
  const t = useTexts().aiProgress;
  const p = ai.job?.progress;
  return (
    <Box testID='ai-progress' className='flex flex-row items-center gap-2'>
      <Spinner size='small' />
      <Box className='flex min-w-0 flex-1 flex-col'>
        <Text size='xs'>
          {p
            ? fill(t.stage, { stage: p.stage, done: p.done, total: p.total })
            : t.working}
        </Text>
      </Box>
      <SecondaryButton
        testID='ai-cancel'
        label={t.cancel}
        onClick={() => void ai.cancel()}
      />
    </Box>
  );
}
