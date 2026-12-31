import { useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Text, cn, Pressable } from '@sudobility/ui/components';
import {
  formatRevisionDate,
  revisionReport,
  revisionShortName,
} from '@sudobility/writing_core';
import type { DocLayout } from '@sudobility/writing_core';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  ChipSelect,
  OutlineButton,
  Section,
  SectionHeading,
  useModelTick,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { Check, Field } from '../common/Field';
import { fill } from '../texts';

/**
 * The text colour on a revision's own colour. A set's `textColor` is an ink
 * for white paper (data, not a theme colour), so what is written on it is
 * white in every theme.
 */
const ON_REVISION_COLOR = '#ffffff';

const WEB = UI_PLATFORM === 'web';
// What each platform's old library drew (web classes / React Native sizes).
const INDICATOR = WEB
  ? 'flex flex-row items-center rounded px-2 py-1'
  : 'flex flex-row items-center rounded-md px-2 py-1.5';
const INDICATOR_TEXT = WEB
  ? 'text-sm font-semibold'
  : 'text-[13px] font-semibold';
const MODE_BUTTON = WEB
  ? 'flex flex-row items-center rounded border px-3 py-1'
  : 'flex flex-row items-center rounded-md border px-3 py-1.5';
const MODE_TEXT = WEB ? 'text-sm' : 'text-[13px]';
const DATE_FIELD = WEB ? 'w-40 text-sm' : 'w-[140px] text-[13px]';
const START_BUTTON = WEB ? 'self-start' : 'self-start rounded-md px-3 py-1.5';

/** Today's calendar date (local) as yyyy-mm-dd, for the date field. */
const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** yyyy-mm-dd to UTC midnight of that calendar date (what layout formats as M/D/YY). */
const inputToUtc = (s: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};

export interface RevisionIndicatorProps {
  host: ScriptEditorHost;
  /** Opens the Revisions panel. */
  onClick(): void;
}

/** Top-bar chip shown while Revision Mode is on: `REV: Blue`. A press opens the panel. */
export function RevisionIndicator({ host, onClick }: RevisionIndicatorProps) {
  useModelTick(host);
  const t = useTexts().revisions;
  const rs = host.model.revisionState();
  if (!rs.mode) return null;
  const set = rs.sets.find(s => s.id === rs.activeSetId);
  if (!set) return null;
  return (
    // The hint is the button's `title` on the web, its accessible name on React Native.
    <Pressable
      testID='rev-indicator'
      title={t.indicatorHint}
      label={WEB ? undefined : t.indicatorHint}
      data={{ set: set.colorKey }}
      onClick={() => onClick()}
      className='flex flex-row'
    >
      <Box
        dynamicStyle={{ backgroundColor: set.textColor }}
        className={INDICATOR}
      >
        <DynamicText color={ON_REVISION_COLOR} className={INDICATOR_TEXT}>
          {fill(t.indicator, { name: revisionShortName(set) })}
        </DynamicText>
      </Box>
    </Pressable>
  );
}

export interface RevisionsPanelProps {
  host: ScriptEditorHost;
  /** The document's page layout, for the Revised pages list; null while it is not laid out. */
  layout: DocLayout | null;
  /** Zero-based page index; the app switches to the Pages tab and scrolls there. */
  onGoToPage(index: number): void;
}

/**
 * Revision sets, Revision Mode, mark display and the Revised Pages list
 * (spec 09 F-REV-001..005, F-RPT-010). Render it inside a `PanelFrame`.
 */
export function RevisionsPanel({
  host,
  layout,
  onGoToPage,
}: RevisionsPanelProps) {
  useModelTick(host);
  const t = useTexts().revisions;
  const rs = host.model.revisionState();
  const report = revisionReport(host.model, layout ?? { pages: [] });
  const activeIndex = rs.sets.findIndex(s => s.id === rs.activeSetId);
  const firstIndex = rs.sets[0]?.mark === '' ? 1 : 0;
  const nextDefault =
    rs.sets[activeIndex >= 0 ? activeIndex + 1 : firstIndex] ??
    rs.sets[rs.sets.length - 1];
  const [picked, setPicked] = useState<string | null>(null);
  const [date, setDate] = useState(todayInput);
  const [error, setError] = useState<string | null>(null);
  const chosen = rs.sets.find(s => s.id === picked) ?? nextDefault;
  const active = rs.sets.find(s => s.id === rs.activeSetId);

  const run = (cmds: { id: string; params: Record<string, unknown> }[]) => {
    const r = host.execute(cmds, { kind: 'local-command' });
    setError(
      r.ok ? null : fill(t.commandFailed, { command: cmds[0]?.id ?? '' })
    );
    return r.ok;
  };
  const start = () => {
    if (!chosen) return;
    const when = inputToUtc(date);
    if (
      run([
        {
          id: 'revision.setCurrent',
          params: {
            setId: chosen.id,
            ...(when === null ? {} : { date: when }),
          },
        },
        { id: 'revision.mode', params: { on: true } },
      ])
    )
      setPicked(null);
  };
  const shown = rs.display !== 'none';
  const started = report.filter(
    r => r.markedElements > 0 || r.date !== null || r.setId === rs.activeSetId
  );
  const withPages = report.filter(r => r.pages.length > 0);
  const coloured = rs.mode && !!active;

  return (
    <>
      <Section title={t.mode}>
        <Pressable
          testID='rev-mode-toggle'
          aria-pressed={rs.mode}
          disabled={!active}
          title={active ? t.modeHint : t.modeNeedsRevision}
          onClick={() =>
            run([{ id: 'revision.mode', params: { on: !rs.mode } }])
          }
          className='flex flex-row self-start'
        >
          <Box
            dynamicStyle={
              coloured ? { backgroundColor: active.textColor } : undefined
            }
            className={cn(
              MODE_BUTTON,
              coloured
                ? 'border-transparent'
                : 'border-border bg-card hover:bg-muted'
            )}
          >
            {coloured ? (
              <DynamicText color={ON_REVISION_COLOR} className={MODE_TEXT}>
                {fill(t.on, { name: revisionShortName(active) })}
              </DynamicText>
            ) : (
              <Text size='sm' className={MODE_TEXT}>
                {rs.mode ? fill(t.on, { name: '' }) : t.off}
              </Text>
            )}
          </Box>
        </Pressable>
        <Check
          testID='rev-display-toggle'
          checked={shown}
          onChange={on =>
            run([
              {
                id: 'revision.setDisplay',
                params: { display: on ? 'all' : 'none', showPageColor: on },
              },
            ])
          }
          label={t.showMarks}
        />
      </Section>

      <Section title={t.startTitle}>
        <Box className='flex flex-row flex-wrap items-center gap-2'>
          <ChipSelect
            options={rs.sets.map(s => ({
              value: s.id,
              label: revisionShortName(s),
            }))}
            value={chosen?.id ?? ''}
            onChange={setPicked}
            label={t.colourLabel}
            testID='rev-set-select'
            triggerClassName='bg-card text-sm'
            className='min-w-0'
          />
          <Field
            type='date'
            testID='rev-date'
            aria-label={t.dateLabel}
            placeholder={t.datePlaceholder}
            value={date}
            onChange={setDate}
            className={DATE_FIELD}
          />
        </Box>
        <OutlineButton
          testID='rev-start'
          size='sm'
          label={
            chosen
              ? fill(t.startNamed, { name: revisionShortName(chosen) })
              : t.start
          }
          disabled={!chosen}
          onClick={start}
          className={START_BUTTON}
        />
        <Text size='xs' color='muted'>
          {t.startHint}
        </Text>
      </Section>

      <Section testID='rev-sets'>
        <Box className='flex flex-row items-center'>
          <SectionHeading>{t.sets}</SectionHeading>
          <OutlineButton
            testID='rev-clear-all'
            label={t.clearAll}
            disabled={!report.some(r => r.markedElements > 0)}
            onClick={() => run([{ id: 'revision.clear', params: {} }])}
            className='ml-auto'
          />
        </Box>
        {started.length === 0 ? (
          <Text size='sm' color='muted'>
            {t.noSets}
          </Text>
        ) : null}
        {started.map(r => (
          <Box
            key={r.setId}
            // The web names each row by its colour; React Native's rows shared one id.
            testID={
              WEB
                ? `rev-set-${r.name.replace(/\s+Revision$/i, '').toLowerCase()}`
                : 'rev-set'
            }
            data={{ marked: r.markedElements }}
            className='flex flex-row items-center gap-2'
          >
            <Box
              dynamicStyle={{ backgroundColor: r.color }}
              className='flex h-3 w-3 shrink-0 flex-row rounded-full'
            >
              {null}
            </Box>
            <Text size='sm' weight='medium'>
              {revisionShortName(r)}
            </Text>
            {r.date === null ? null : (
              <Text size='xs' color='muted'>
                {formatRevisionDate(r.date)}
              </Text>
            )}
            <Box testID='rev-set-count' className='ml-auto flex flex-row'>
              <Text size='xs' color='muted'>
                {fill(t.marked, { count: r.markedElements })}
              </Text>
            </Box>
            <OutlineButton
              testID='rev-clear-set'
              label={t.clearSet}
              disabled={r.markedElements === 0}
              onClick={() =>
                run([{ id: 'revision.clear', params: { setId: r.setId } }])
              }
            />
          </Box>
        ))}
      </Section>

      <Section testID='rev-pages' title={t.pages}>
        {withPages.length === 0 ? (
          <Text size='sm' color='muted'>
            {t.noPages}
          </Text>
        ) : null}
        {withPages.map(r => (
          <Box
            key={r.setId}
            testID='rev-pages-set'
            className='flex flex-row flex-wrap items-center'
          >
            <DynamicText color={r.color} className='text-sm font-medium'>
              {revisionShortName(r)}
            </DynamicText>
            <Text as='span' size='sm' className='whitespace-pre'>
              {': '}
            </Text>
            {r.pages.map((p, i) => (
              <Box key={p.index} className='flex flex-row items-center'>
                {i > 0 ? (
                  <Text as='span' size='sm' className='whitespace-pre'>
                    {', '}
                  </Text>
                ) : null}
                <Pressable
                  testID='rev-page-link'
                  data={{ 'page-index': p.index }}
                  onClick={() => onGoToPage(p.index)}
                  className='flex flex-row'
                >
                  <Text
                    as='span'
                    size='sm'
                    color='primary'
                    className='underline'
                  >
                    {p.label}
                  </Text>
                </Pressable>
              </Box>
            ))}
          </Box>
        ))}
      </Section>
      {error ? (
        <Text size='xs' color='danger' role='alert'>
          {error}
        </Text>
      ) : null}
    </>
  );
}
