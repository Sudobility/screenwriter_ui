import { useEffect, useRef, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Text, cn, Box } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import { useModelTick } from '../common';
import { useTexts } from '../host';
import { Field } from '../common/Field';
import type { SetupTexts } from '../texts/setup';

const WEB = UI_PLATFORM === 'web';
// What each platform's old library drew (web classes / React Native sizes).
const FIELD = WEB
  ? 'w-full bg-card text-sm font-normal'
  : 'bg-card text-[13px]';
// React Native: a text area is at least this tall.
const MULTILINE = WEB ? '' : 'min-h-[64px]';
const PANEL = WEB ? 'flex flex-col gap-3' : 'flex flex-col gap-2.5';

/** A field of the title page, as the `title.setField` command names it. */
export type TitlePageField =
  | 'title'
  | 'author'
  | 'basedOn'
  | 'contact'
  | 'draftDate'
  | 'copyright'
  | 'notes';

/** The title-page fields in the order the panel shows them. */
export const TITLE_PAGE_FIELDS: readonly {
  field: TitlePageField;
  multiline?: boolean;
  hint?: keyof SetupTexts['titlePage'];
}[] = [
  { field: 'title' },
  { field: 'author', hint: 'authorHint' },
  { field: 'basedOn', hint: 'basedOnHint' },
  { field: 'contact', multiline: true, hint: 'contactHint' },
  { field: 'draftDate' },
  { field: 'copyright' },
  { field: 'notes', multiline: true },
];

// Names and dates: no spell checking.
const NO_SPELLCHECK: readonly TitlePageField[] = [
  'author',
  'contact',
  'draftDate',
];

export interface TitlePagePanelProps {
  /** The open document; every edit runs its `title.setField` command. */
  host: ScriptEditorHost;
}

/** Title page fields; each edit goes through the `title.setField` command, so it syncs like any other edit. */
export function TitlePagePanel({ host }: TitlePagePanelProps) {
  useModelTick(host);
  const texts = useTexts().titlePage;
  const stored = (f: TitlePageField) =>
    host.model.titlePage().fields[f]?.text ?? '';
  const [draft, setDraft] = useState<Record<string, string>>({});
  const focused = useRef<string | null>(null);

  // Show remote changes to fields the writer is not typing in. Runs every
  // render by design: it returns the same state when nothing changed.
  useEffect(() => {
    setDraft(d => {
      const next = { ...d };
      for (const { field } of TITLE_PAGE_FIELDS)
        if (focused.current !== field) next[field] = stored(field);
      return TITLE_PAGE_FIELDS.every(({ field }) => next[field] === d[field])
        ? d
        : next;
    });
  });

  const change = (field: TitlePageField, text: string) => {
    setDraft(d => ({ ...d, [field]: text }));
    host.execute([{ id: 'title.setField', params: { field, text } }], {
      kind: 'local-typing',
      groupKey: `title:${field}`,
    });
  };

  return (
    <Box testID='title-page-panel' className={PANEL}>
      <Text size='xs' color='muted'>
        {texts.blurb}
      </Text>
      {TITLE_PAGE_FIELDS.map(({ field, multiline, hint }) => (
        // A `label` on the web: a press on the name puts the caret in its field.
        <Box as='label' key={field} className='flex flex-col gap-0.5'>
          <Text size='xs' weight='medium'>
            {texts[field]}
          </Text>
          <Field
            testID={`title-${field}`}
            aria-label={texts[field]}
            multiline={multiline}
            rows={3}
            // Web: spell checking, never the browser's autocorrect. React
            // Native: auto-correction (its spell checking stays as it is).
            spellCheck={WEB ? !NO_SPELLCHECK.includes(field) : undefined}
            autoCorrect={WEB ? false : !NO_SPELLCHECK.includes(field)}
            className={cn(FIELD, multiline && MULTILINE)}
            placeholder={hint ? texts[hint] : undefined}
            value={draft[field] ?? stored(field)}
            onFocus={() => (focused.current = field)}
            onBlur={() => (focused.current = null)}
            onChange={text => change(field, text)}
          />
        </Box>
      ))}
    </Box>
  );
}
