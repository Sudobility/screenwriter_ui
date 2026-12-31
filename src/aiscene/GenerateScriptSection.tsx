import { useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import type { GenerateScriptResult } from '@sudobility/screenwriter_types';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  headingText,
  insertScript,
  runGenerateScript,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  Section,
  StatusLine,
  useAiActions,
  FIELD_WEB_NO_AUTOCORRECT,
} from '../common';
import { useTexts } from '../host';
import { Field } from '../common/Field';
import { fill, plural } from '../texts';
import {
  Card,
  FIELD_TEXT,
  FieldLabel,
  ItemList,
  RUN_BUTTON,
  ScriptElements,
  SecondaryButton,
  WEB,
} from './parts';

const STORY_MAX = 30_000;
const TITLE_MAX = 120;

export interface GenerateScriptSectionProps {
  host: ScriptEditorHost;
  /** Called with the first element written, so the editor can show it. */
  onInserted(firstElementId: string): void;
}

/**
 * "Generate script from a story": the writer tells the story in plain
 * language, the AI returns scenes with structured headings and typed
 * elements. It is shown as a preview first; "Insert into script" writes it
 * through ordinary editor commands, so it can be undone like any edit.
 */
export function GenerateScriptSection({
  host,
  onInserted,
}: GenerateScriptSectionProps) {
  const texts = useTexts();
  const t = texts.generateScript;
  const ai = useAiActions();
  const [story, setStory] = useState('');
  const [title, setTitle] = useState('');
  const [script, setScript] = useState<GenerateScriptResult | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const generate = async () => {
    setNote(null);
    setScript(null);
    const out = await runGenerateScript(ai, story, title);
    if (out.status === 'ok') setScript(out.result);
  };

  const insert = () => {
    if (!script) return;
    const r = insertScript(host, script);
    setNote(
      plural(r.written, t.insertedOne, t.insertedOther) +
        (r.skipped > 0
          ? fill(texts.aiScene.skippedNoStyle, { count: r.skipped })
          : '') +
        texts.aiScene.undoHint
    );
    setScript(null);
    setStory('');
    if (r.firstId) onInserted(r.firstId);
  };

  return (
    <Section
      testID='ai-generate-section'
      title={t.heading}
      description={t.blurb}
    >
      <FieldLabel label={t.storyLabel} className={WEB ? undefined : 'gap-2'}>
        <Field
          multiline
          rows={6}
          // The web checks spelling and leaves autocorrect off; React Native
          // keeps its keyboard's defaults.
          spellCheck={WEB ? true : undefined}
          autoCorrect={FIELD_WEB_NO_AUTOCORRECT}
          className={FIELD_TEXT}
          testID='ai-story'
          aria-label={t.storyLabel}
          placeholder={t.storyPlaceholder}
          value={story}
          // The web's limit is the `maxlength` attribute; React Native cut the text.
          maxLength={WEB ? STORY_MAX : undefined}
          onChange={v => setStory(WEB ? v : v.slice(0, STORY_MAX))}
        />
      </FieldLabel>
      <FieldLabel label={t.titleLabel} className={WEB ? undefined : 'gap-2'}>
        <Field
          spellCheck={WEB ? true : undefined}
          autoCorrect={FIELD_WEB_NO_AUTOCORRECT}
          className={FIELD_TEXT}
          testID='ai-story-title'
          aria-label={t.titleLabel}
          value={title}
          maxLength={TITLE_MAX}
          onChange={v => setTitle(WEB ? v : v.slice(0, TITLE_MAX))}
        />
      </FieldLabel>
      <AiRunButton
        testID='ai-generate-script'
        className={RUN_BUTTON}
        label={t.run}
        busy={ai.busy}
        busyLabel={t.busy}
        disabled={!story.trim() || !ai.available}
        onClick={() => void generate()}
      />
      <AiNotices ai={ai} showCredits showTestBanner={false} />
      {note ? <StatusLine testID='ai-generate-note'>{note}</StatusLine> : null}

      {script ? (
        <Box testID='ai-script-preview' className='flex flex-col gap-2'>
          {script.title ? (
            <Text size='sm' weight='semibold'>
              {script.title}
            </Text>
          ) : null}
          <ItemList ordered>
            {script.scenes.map((s, i) => (
              <Card key={i} as='li' testID='ai-script-scene'>
                <Text size='xs' weight='semibold'>
                  {headingText(s.heading)}
                </Text>
                <ScriptElements elements={s.elements} />
              </Card>
            ))}
          </ItemList>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              testID='ai-script-insert'
              label={texts.aiScene.insert}
              onClick={insert}
            />
            <SecondaryButton
              testID='ai-script-discard'
              label={texts.aiScene.discard}
              onClick={() => setScript(null)}
            />
          </Box>
        </Box>
      ) : null}
    </Section>
  );
}
