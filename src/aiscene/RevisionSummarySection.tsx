import { useMemo, useState } from 'react';
import { Box, Text, cn } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import { runRevisionDiff, useScreenwriter } from '@sudobility/screenwriter_lib';
import { useSnapshots } from '@sudobility/screenwriter_client';
import type {
  RevisionChangeKind,
  RevisionDiffResult,
} from '@sudobility/screenwriter_types';
import {
  AiNotices,
  AiRunButton,
  ChipSelect,
  Section,
  SectionHeading,
  StatusLine,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { fill } from '../texts';
import type { AisceneTexts } from '../texts/aiscene';
import { ItemList, Muted, RUN_BUTTON, Strong } from './parts';

// The badge of a change's kind, in the theme's status colours.
const KIND_BOX: Record<RevisionChangeKind, string> = {
  added: 'bg-success/10',
  cut: 'bg-destructive/10',
  rewritten: 'bg-warning/10',
  moved: 'bg-info/10',
  other: 'bg-muted',
};
const KIND_TEXT: Record<RevisionChangeKind, string> = {
  added: 'text-success',
  cut: 'text-destructive',
  rewritten: 'text-warning',
  moved: 'text-info',
  other: 'text-muted-foreground',
};
const KIND_LABEL: Record<
  RevisionChangeKind,
  keyof AisceneTexts['revisionSummary']
> = {
  added: 'kindAdded',
  cut: 'kindCut',
  rewritten: 'kindRewritten',
  moved: 'kindMoved',
  other: 'kindOther',
};

export interface RevisionSummarySectionProps {
  documentId: string;
  host: ScriptEditorHost;
}

/**
 * What changed in the STORY since a snapshot: an AI comparison of a chosen
 * snapshot against the current script, reported as an overall summary, a
 * list of story-level changes, and how each character's or thread's arc
 * drifted.
 */
export function RevisionSummarySection({
  documentId,
  host,
}: RevisionSummarySectionProps) {
  const t = useTexts().revisionSummary;
  const sw = useScreenwriter();
  const ai = useAiActions();
  const snapshotsQ = useSnapshots(documentId);
  const [sid, setSid] = useState('');
  const [result, setResult] = useState<RevisionDiffResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const snapshots = useMemo(
    () =>
      [...(snapshotsQ.data?.snapshots ?? [])].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
    [snapshotsQ.data]
  );
  const chosen = sid || snapshots[0]?.id || '';

  const run = async () => {
    setMessage(null);
    const snap = snapshots.find(s => s.id === chosen);
    if (!snap) {
      setMessage(t.takeFirst);
      return;
    }
    const out = await runRevisionDiff(ai, sw.client, host, snap);
    if (out.status === 'no-content') {
      setMessage(t.noContent);
      return;
    }
    if (out.status === 'ok') setResult(out.result);
  };

  return (
    <Section
      testID='ai-revision-section'
      title={t.heading}
      description={t.blurb}
    >
      {snapshots.length === 0 ? (
        <Text size='xs' color='muted'>
          {t.noSnapshots}
        </Text>
      ) : (
        <>
          <ChipSelect
            testID='ai-revision-snapshot'
            label={t.snapshotLabel}
            triggerClassName='w-full bg-card text-xs'
            value={chosen}
            onChange={setSid}
            disabled={ai.busy}
            options={snapshots.map(s => ({
              value: s.id,
              label: fill(t.snapshotOption, {
                name: s.name || t.snapshotFallback,
                date: new Date(s.createdAt).toLocaleString(),
              }),
            }))}
          />
          <AiRunButton
            testID='ai-revision-button'
            className={RUN_BUTTON}
            label={t.run}
            busy={ai.busy}
            busyLabel={t.comparing}
            disabled={!ai.available}
            onClick={() => void run()}
          />
        </>
      )}
      <AiNotices ai={ai} showTestBanner={false} />
      {message ? <StatusLine>{message}</StatusLine> : null}
      {result ? (
        <Box
          testID='ai-revision-result'
          className='flex flex-col gap-2 rounded border border-border bg-card p-2'
        >
          <Box testID='ai-revision-summary' className='flex flex-col'>
            <Text size='xs' className='whitespace-pre-wrap'>
              {result.summary}
            </Text>
          </Box>
          {result.changes.length > 0 ? (
            <ItemList className='gap-1'>
              {result.changes.map((c, i) => (
                <Box
                  key={i}
                  as='li'
                  testID='ai-revision-change'
                  data={{ kind: c.kind }}
                  className='flex flex-row items-start gap-1'
                >
                  <Box
                    className={cn(
                      'flex flex-row rounded px-1.5 py-0.5',
                      KIND_BOX[c.kind]
                    )}
                  >
                    <Text
                      weight='medium'
                      className={cn('text-[10px]', KIND_TEXT[c.kind])}
                    >
                      {t[KIND_LABEL[c.kind]]}
                    </Text>
                  </Box>
                  <Box className='flex min-w-0 flex-1 flex-col'>
                    <Text size='xs'>
                      <Strong size='xs' weight='medium'>
                        {c.title}
                      </Strong>
                      {c.detail ? <Muted size='xs'> — {c.detail}</Muted> : null}
                    </Text>
                  </Box>
                </Box>
              ))}
            </ItemList>
          ) : null}
          {result.arcs.length > 0 ? (
            <Box className='flex flex-col'>
              <SectionHeading className='text-[10px]'>
                {t.arcDrift}
              </SectionHeading>
              <ItemList className='gap-0.5'>
                {result.arcs.map((a, i) => (
                  <Box
                    key={i}
                    as='li'
                    testID='ai-revision-arc'
                    className='flex flex-col'
                  >
                    <Text size='xs'>
                      <Strong size='xs' weight='medium'>
                        {a.subject}:
                      </Strong>{' '}
                      {a.change}
                    </Text>
                  </Box>
                ))}
              </ItemList>
            </Box>
          ) : null}
        </Box>
      ) : null}
    </Section>
  );
}
