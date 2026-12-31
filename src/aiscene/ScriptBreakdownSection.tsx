import { useMemo, useState } from 'react';
import { Box, Pressable, Text, copyText } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type { ScriptBreakdownResult } from '@sudobility/screenwriter_types';
import { runScriptBreakdown } from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  OutlineButton,
  Section,
  StatusLine,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { RUN_BUTTON, WEB } from './parts';

type BreakdownScene = ScriptBreakdownResult['scenes'][number];

export interface ScriptBreakdownSectionProps {
  host: ScriptEditorHost;
  onJumpTo(sceneId: string): void;
  /**
   * Copies the breakdown as text. The web copies with the browser's
   * clipboard when this is left out; React Native has the Copy button only
   * when its app passes this.
   */
  onCopy?(text: string): void;
}

/**
 * An AD-style production breakdown: each scene's cast, props, wardrobe, VFX,
 * stunts and so on, grouped by category. Read-only: copy it; nothing is
 * written into the document's catalog.
 */
export function ScriptBreakdownSection({
  host,
  onJumpTo,
  onCopy,
}: ScriptBreakdownSectionProps) {
  const texts = useTexts();
  const t = texts.scriptBreakdown;
  const ai = useAiActions();
  const [result, setResult] = useState<ScriptBreakdownResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const scenes = host.model.scenes();
  const untitled = texts.aiScene.untitledSceneTitle;
  const headingOf = useMemo(
    () => new Map(scenes.map(s => [String(s.id), s.headingText || untitled])),
    [scenes, untitled]
  );

  // Scenes in script order, keeping only those with a breakdown.
  const ordered = useMemo(() => {
    if (!result) return [];
    const byId = new Map(result.scenes.map(s => [s.sceneId, s]));
    return scenes
      .map(s => byId.get(String(s.id)))
      .filter((s): s is BreakdownScene => !!s && s.elements.length > 0);
  }, [result, scenes]);

  const run = async () => {
    setMessage(null);
    const out = await runScriptBreakdown(ai, host);
    if (out.status === 'empty') {
      setMessage(t.empty);
      return;
    }
    if (out.status === 'ok') {
      setResult(out.result);
      if (out.result.scenes.length === 0) setMessage(t.none);
    }
  };

  const exportText = () =>
    ordered
      .map(
        s =>
          `${headingOf.get(s.sceneId) ?? s.sceneId}\n` +
          s.elements
            .map(e => `  ${t[e.category]}: ${e.items.join(', ')}`)
            .join('\n')
      )
      .join('\n\n');
  const copyAll = () => {
    if (onCopy) onCopy(exportText());
    else void copyText(exportText()).catch(() => undefined);
  };

  return (
    <Section
      testID='ai-breakdown-section'
      title={t.heading}
      description={t.blurb}
    >
      <AiRunButton
        testID='ai-breakdown-button'
        className={RUN_BUTTON}
        label={result ? t.rerun : t.run}
        busy={ai.busy}
        busyLabel={t.busy}
        disabled={!ai.available}
        onClick={() => void run()}
      />
      <AiNotices ai={ai} showTestBanner={false} />
      {message ? <StatusLine>{message}</StatusLine> : null}
      {ordered.length > 0 ? (
        <Box
          testID='ai-breakdown-result'
          className='flex flex-col gap-2 rounded border border-border bg-card p-2'
        >
          {/* The web always copies; React Native only through the app's `onCopy`. */}
          {WEB ? (
            <OutlineButton
              testID='ai-breakdown-copy'
              className='self-start'
              label={t.copy}
              onClick={copyAll}
            />
          ) : onCopy ? (
            <AiRunButton
              testID='ai-breakdown-copy'
              variant='secondary'
              label={t.copy}
              onClick={copyAll}
            />
          ) : null}
          {ordered.map(s => (
            <Box
              key={s.sceneId}
              testID='ai-breakdown-scene'
              data={{ 'scene-id': s.sceneId }}
              className='flex flex-col gap-0.5 border-t border-border pt-1'
            >
              <Pressable
                className='flex flex-row self-start'
                onClick={() => onJumpTo(s.sceneId)}
              >
                <Text
                  weight='medium'
                  className={WEB ? 'text-xs hover:underline' : 'text-[13px]'}
                >
                  {headingOf.get(s.sceneId)}
                </Text>
              </Pressable>
              <Box as='dl' className='flex flex-col gap-0.5'>
                {s.elements.map(e => (
                  <Box
                    key={e.category}
                    testID='ai-breakdown-category'
                    data={{ category: e.category }}
                    className='flex flex-row gap-1'
                  >
                    <Box as='dt' className='flex w-20 shrink-0 flex-col'>
                      <Text
                        weight='semibold'
                        color='muted'
                        transform='uppercase'
                        className='text-[10px]'
                      >
                        {t[e.category]}
                      </Text>
                    </Box>
                    <Box
                      as='dd'
                      className='flex min-w-0 flex-1 flex-row flex-wrap gap-1'
                    >
                      {e.items.map((item, i) => (
                        <Box
                          key={i}
                          className='flex flex-row rounded bg-muted px-1.5 py-0.5'
                        >
                          <Text size='xs'>{item}</Text>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      ) : null}
    </Section>
  );
}
