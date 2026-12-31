import { useEffect, useRef, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Text } from '@sudobility/ui/components';
import { resolveStyle } from '@sudobility/writing_core';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import { ChipSelect, Section, useModelTick } from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { FoldingBlock } from '../common/FoldingBlock';
import { Check, Field } from '../common/Field';
import { fill } from '../texts';
import type { SetupTexts } from '../texts/setup';
import { LockingSection } from './LockingSection';

type Slot = 'left' | 'center' | 'right';
type Which = 'header' | 'footer';
const SLOTS: Slot[] = ['left', 'center', 'right'];
const PAGE_RE = /\{page\}\.?/g;

const SLOT_TEXT = {
  left: 'slotLeft',
  center: 'slotCenter',
  right: 'slotRight',
} as const;

/** The tokens of header and footer text (not translated) and the text that says what each stands for. */
const TOKENS: [string, keyof SetupTexts['pageSetup']][] = [
  ['{page}', 'tokenPage'],
  ['{pages}', 'tokenPages'],
  ['{title}', 'tokenTitle'],
  ['{field:author}', 'tokenAuthor'],
  ['{draft}', 'tokenDraft'],
  ['{date}', 'tokenDate'],
  ['{scene.heading}', 'tokenScene'],
];

const WEB = UI_PLATFORM === 'web';
// A label beside its menu on the web; above its row of chips on React Native.
const PICKER_ROW = WEB
  ? 'flex flex-row items-center gap-2'
  : 'flex flex-col gap-1';
const PICKER_LABEL = WEB ? undefined : 'text-[13px]';
// What each platform's old library drew (web classes / React Native sizes).
const PANEL = WEB ? 'flex flex-col gap-4' : 'flex flex-col gap-[18px]';
const SLOT_SECTION = WEB ? 'gap-1' : 'gap-2';
const SLOT_FIELD = WEB
  ? 'w-full min-w-0 flex-1 bg-card text-sm font-normal'
  : 'min-w-0 flex-1 bg-card text-[13px]';
const SLOT_NAME = WEB ? 'w-12 capitalize' : 'w-[52px] capitalize';
const MENU_TRIGGER = 'bg-card text-sm font-normal';

export interface PageSetupPanelProps {
  /** The open document; every edit runs one of its template commands. */
  host: ScriptEditorHost;
}

/** Header, footer, page-number position and scene numbering; edits go through template commands. */
export function PageSetupPanel({ host }: PageSetupPanelProps) {
  useModelTick(host);
  const texts = useTexts().pageSetup;
  const template = host.model.template();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const focused = useRef<string | null>(null);

  const patch = (which: Which, p: Record<string, unknown>, group?: string) =>
    host.execute(
      [{ id: 'template.setHeaderFooter', params: { which, patch: p } }],
      { kind: 'local-typing', groupKey: group ?? `hf:${which}` }
    );

  // Show remote changes to slots the writer is not typing in. Runs every
  // render by design: it returns the same state when nothing changed.
  useEffect(() => {
    setDraft(d => {
      const next = { ...d };
      for (const which of ['header', 'footer'] as const)
        for (const s of SLOTS)
          if (focused.current !== `${which}-${s}`)
            next[`${which}-${s}`] = template[which][s];
      return Object.keys(next).every(k => next[k] === d[k]) &&
        Object.keys(d).length === Object.keys(next).length
        ? d
        : next;
    });
  });

  const pagePos = (): Slot | 'none' =>
    SLOTS.find(s => template.header[s].includes('{page}')) ?? 'none';
  const setPagePos = (pos: Slot | 'none') => {
    const h = template.header;
    const next: Record<Slot, string> = {
      left: h.left,
      center: h.center,
      right: h.right,
    };
    for (const s of SLOTS) next[s] = next[s].replace(PAGE_RE, '').trim();
    if (pos !== 'none')
      next[pos] = `${next[pos] ? `${next[pos]} ` : ''}{page}.`;
    patch(
      'header',
      { ...next, enabled: SLOTS.some(s => next[s] !== '') },
      'hf:pagepos'
    );
  };
  const setSlot = (which: Which, slot: Slot, text: string) => {
    setDraft(d => ({ ...d, [`${which}-${slot}`]: text }));
    const s = template[which];
    const enabled = SLOTS.some(o => (o === slot ? text : s[o]) !== '');
    patch(which, { [slot]: text, enabled }, `hf:${which}:${slot}`);
  };

  const pg = template.pagination;
  const setContinueds = (p: Record<string, boolean>) =>
    host.execute([{ id: 'template.setContinueds', params: p }]);

  const sceneStyle = template.styles.some(
    s => s.id === template.sceneNumbering.styleId
  )
    ? resolveStyle(template, template.sceneNumbering.styleId)
    : null;
  const numbering = sceneStyle?.numbering;
  const sceneMode = !numbering?.enabled
    ? 'none'
    : numbering.position === 'inline'
      ? 'both'
      : numbering.position;

  return (
    <Box testID='page-setup-panel' className={PANEL}>
      <Section title={texts.pageNumbers}>
        <Box className={PICKER_ROW}>
          <Text size='sm' className={PICKER_LABEL}>
            {texts.position}
          </Text>
          <ChipSelect
            testID='page-number-position'
            triggerClassName={MENU_TRIGGER}
            label={texts.positionLabel}
            options={[
              { value: 'right', label: texts.topRight },
              { value: 'center', label: texts.topCenter },
              { value: 'left', label: texts.topLeft },
              { value: 'none', label: texts.none },
            ]}
            value={pagePos()}
            onChange={v => setPagePos(v as Slot | 'none')}
          />
        </Box>
        <Check
          testID='header-first-page'
          checked={!template.header.showOnFirstPage}
          onChange={c => patch('header', { showOnFirstPage: !c })}
          label={texts.noHeaderFirstPage}
        />
      </Section>

      {(['header', 'footer'] as const).map(which => {
        const heading =
          which === 'header' ? texts.headerText : texts.footerText;
        return (
          <Section key={which} title={heading} className={SLOT_SECTION}>
            {SLOTS.map(s => (
              // A `label` on the web: a press on the name puts the caret in its field.
              <Box
                as='label'
                key={s}
                className='flex flex-row items-center gap-2'
              >
                <Text size='xs' className={SLOT_NAME}>
                  {texts[SLOT_TEXT[s]]}
                </Text>
                <Field
                  testID={`${which}-${s}`}
                  aria-label={fill(texts.slotLabel, {
                    section: heading,
                    slot: texts[SLOT_TEXT[s]],
                  })}
                  // Web: no spell checking, no autocorrect. React Native: no auto-correction.
                  spellCheck={WEB ? false : undefined}
                  autoCorrect={false}
                  className={SLOT_FIELD}
                  value={draft[`${which}-${s}`] ?? template[which][s]}
                  onFocus={() => (focused.current = `${which}-${s}`)}
                  onBlur={() => (focused.current = null)}
                  onChange={text => setSlot(which, s, text)}
                />
              </Box>
            ))}
            {which === 'footer' ? (
              <Check
                testID='footer-first-page'
                checked={template.footer.showOnFirstPage}
                onChange={c => patch('footer', { showOnFirstPage: c })}
                label={texts.showFooterFirstPage}
                className={WEB ? 'pt-1' : undefined}
              />
            ) : null}
          </Section>
        );
      })}

      {/* The web's `details`: the list stays in the page, folded. React Native mounts it when opened. */}
      <FoldingBlock
        summaryTestID='token-help-toggle'
        summary={
          WEB ? (
            texts.tokensToggle
          ) : (
            <Text size='xs' color='primary'>
              {texts.tokensToggle}
            </Text>
          )
        }
        className={WEB ? 'text-xs text-foreground' : 'flex flex-col'}
      >
        <Box as='ul' testID='token-help' className='mt-1 flex flex-col gap-0.5'>
          {TOKENS.map(([token, what]) => (
            <Box
              as='li'
              key={token}
              className='flex flex-row items-center gap-1.5'
            >
              <DynamicText
                as='code'
                className='rounded bg-muted px-1 font-mono text-xs text-foreground'
              >
                {token}
              </DynamicText>
              <Text size='xs' className='flex-1'>
                {texts[what]}
              </Text>
            </Box>
          ))}
        </Box>
      </FoldingBlock>

      <Section title={texts.sceneNumbers}>
        <Box className={PICKER_ROW}>
          <Text size='sm' className={PICKER_LABEL}>
            {texts.show}
          </Text>
          <ChipSelect
            testID='scene-number-mode'
            triggerClassName={MENU_TRIGGER}
            label={texts.sceneModeLabel}
            options={[
              { value: 'none', label: texts.off },
              { value: 'left', label: texts.leftMargin },
              { value: 'right', label: texts.rightMargin },
              { value: 'both', label: texts.bothMargins },
            ]}
            value={sceneMode}
            onChange={mode =>
              host.execute([
                { id: 'template.setSceneNumbering', params: { mode } },
              ])
            }
          />
        </Box>
        <Text size='xs' color='muted'>
          {texts.sceneNote}
        </Text>
      </Section>

      <LockingSection host={host} />

      <Section title={texts.continueds}>
        <Check
          testID='continueds-more'
          checked={pg.dialogue.moreAtBottom && pg.dialogue.contAtTop}
          onChange={c => setContinueds({ moreAtBottom: c, contAtTop: c })}
          label={texts.continuedsMore}
        />
        <Check
          testID='continueds-scene-bottom'
          checked={pg.sceneContinueds.bottom}
          onChange={c => setContinueds({ sceneBottom: c })}
          label={texts.continuedsSceneBottom}
        />
        <Check
          testID='continueds-scene-top'
          checked={pg.sceneContinueds.top}
          onChange={c => setContinueds({ sceneTop: c })}
          label={texts.continuedsSceneTop}
        />
        <Check
          testID='continueds-scene-numbered'
          disabled={!pg.sceneContinueds.top}
          checked={pg.sceneContinueds.numbered}
          onChange={c => setContinueds({ sceneNumbered: c })}
          label={texts.continuedsSceneNumbered}
          className='pl-6'
        />
      </Section>
    </Box>
  );
}
