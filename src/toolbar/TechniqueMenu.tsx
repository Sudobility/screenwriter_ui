import { useEffect, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Pressable, ScrollArea, Text } from '@sudobility/ui/components';
import {
  insertTechnique,
  placeholdersIn,
  techniqueById,
  TECHNIQUES,
} from '@sudobility/screenwriter_lib';
import {
  getSelectionStore,
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import { ChipSelect, SectionHeading, StatusLine } from '../common';
import { useTexts } from '../host';
import { fill } from '../texts';

const WEB = UI_PLATFORM === 'web';

export interface TechniqueMenuProps {
  host: ScriptEditorHost;
  /** Called with the first inserted element, so the app can take the caret there. */
  onInserted(firstElementId: string): void;
  /**
   * `menu`: a dropdown that always shows its name (the web's look). `chips`:
   * a heading over a horizontally scrolling row of chips, one press per
   * technique (React Native's look; each chip is `technique-<id>`).
   * Default: by platform.
   */
  as?: 'menu' | 'chips';
}

/**
 * "Insert technique": montage, intercut, flashback and the like, written the
 * conventional way with [PLACEHOLDERS] for the writer to fill in. One choice
 * inserts it at the caret (undoable), hands the keyboard back to the script
 * and takes the caret to its first line.
 */
export function TechniqueMenu({
  host,
  onInserted,
  as = WEB ? 'menu' : 'chips',
}: TechniqueMenuProps) {
  const texts = useTexts().technique;
  const selection = useEditorSelection(host);
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 8000);
    return () => clearTimeout(t);
  }, [done]);

  const insert = (id: string) => {
    const technique = techniqueById(id);
    if (!technique) return;
    const r = insertTechnique(host, technique, selection?.head.elementId);
    const blanks = technique.rows.reduce(
      (n, row) => n + placeholdersIn(row.text).length,
      0
    );
    setDone(fill(texts.done, { label: technique.label, count: blanks }));
    // The keyboard goes back to the script, not to this control: the writer
    // goes on typing. The web's menu does it as it closes (`onCloseFocus`
    // below); the chips, and a menu on React Native, do it here.
    if (!(WEB && as === 'menu')) {
      getSelectionStore(host).focusEditor?.();
      // A React Native menu hands focus to its trigger after this call: take it back then.
      if (as === 'menu') {
        setTimeout(() => getSelectionStore(host).focusEditor?.(), 0);
      }
    }
    if (r.firstId) onInserted(r.firstId);
  };

  const status = done ? (
    <StatusLine testID='technique-done'>{done}</StatusLine>
  ) : null;

  if (as === 'menu') {
    return (
      <Box className='flex flex-row items-center gap-2'>
        {/* Always shows its placeholder: choosing is an action, not a setting. */}
        <ChipSelect
          as='menu'
          testID='technique-menu'
          label={texts.label}
          placeholder={texts.label}
          triggerClassName='w-44 rounded bg-card text-sm'
          value=''
          onChange={insert}
          // The menu hands the keyboard back to the script, not to its own
          // button: the writer goes on typing.
          onCloseFocus={() => getSelectionStore(host).focusEditor?.()}
          options={TECHNIQUES.map(t => ({
            value: t.id,
            label: t.label,
            title: t.about,
          }))}
        />
        {status}
      </Box>
    );
  }

  return (
    <Box testID='technique-menu' className='flex flex-col gap-1.5'>
      <SectionHeading>{texts.label}</SectionHeading>
      <ScrollArea direction='horizontal' hideScrollbar>
        <Box className='flex flex-row gap-1.5 py-0.5'>
          {TECHNIQUES.map(t => (
            <Pressable
              key={t.id}
              testID={`technique-${t.id}`}
              label={t.about}
              onClick={() => insert(t.id)}
              className='flex flex-row items-center rounded-2xl border border-border bg-card px-2.5 py-1.5'
            >
              <Text className='text-[13px] text-foreground'>{t.label}</Text>
            </Pressable>
          ))}
        </Box>
      </ScrollArea>
      {status}
    </Box>
  );
}
