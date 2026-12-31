import { useMemo, useState } from 'react';
import { Box, Pressable, Text } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type { TensionCurveResult } from '@sudobility/screenwriter_types';
import { runTensionCurve } from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  Section,
  StatusLine,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { TensionChart } from './TensionChart';
import { fill } from '../texts';
import { ItemList, RUN_BUTTON } from './parts';
import { TENSION_LOW, tensionPoints } from './tension';

export interface TensionCurveSectionProps {
  host: ScriptEditorHost;
  onJumpTo(sceneId: string): void;
}

/**
 * The script's dramatic tension as a curve: a per-scene intensity (1 to 5)
 * scored by AI, plotted in scene order. Low points (2 or less) are marked
 * and listed; pressing a point jumps to that scene. Nothing is written into
 * the document.
 */
export function TensionCurveSection({
  host,
  onJumpTo,
}: TensionCurveSectionProps) {
  const texts = useTexts();
  const t = texts.tensionCurve;
  const ai = useAiActions();
  const [result, setResult] = useState<TensionCurveResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const scenes = host.model.scenes();
  const untitled = texts.aiScene.untitledSceneTitle;
  const headingOf = useMemo(
    () => new Map(scenes.map(s => [String(s.id), s.headingText || untitled])),
    [scenes, untitled]
  );

  const run = async () => {
    setMessage(null);
    const out = await runTensionCurve(ai, host);
    if (out.status === 'empty') {
      setMessage(t.empty);
      return;
    }
    if (out.status === 'ok') {
      setResult(out.result);
      if (out.result.scenes.length === 0) setMessage(t.noScores);
    }
  };

  const points = useMemo(
    () =>
      tensionPoints(
        scenes.map(s => String(s.id)),
        result
      ).map(p => {
        const heading = headingOf.get(p.sceneId) ?? '';
        return {
          ...p,
          heading,
          low: p.intensity <= TENSION_LOW,
          title: p.note
            ? fill(t.pointWithNote, {
                heading,
                intensity: p.intensity,
                note: p.note,
              })
            : fill(t.point, { heading, intensity: p.intensity }),
        };
      }),
    [result, scenes, headingOf, t.point, t.pointWithNote]
  );
  const sags = points.filter(p => p.low);

  return (
    <Section
      testID='ai-tension-section'
      title={t.heading}
      description={t.blurb}
    >
      <AiRunButton
        testID='ai-tension-button'
        className={RUN_BUTTON}
        label={result ? t.rescore : t.run}
        busy={ai.busy}
        busyLabel={t.busy}
        disabled={!ai.available}
        onClick={() => void run()}
      />
      <AiNotices ai={ai} showTestBanner={false} />
      {message ? <StatusLine>{message}</StatusLine> : null}
      {points.length > 0 ? (
        <Box
          testID='ai-tension-result'
          className='flex flex-col gap-2 rounded border border-border bg-card p-2'
        >
          <TensionChart
            points={points}
            label={t.chartLabel}
            onSelect={onJumpTo}
          />
          {sags.length > 0 ? (
            <Box className='flex flex-col'>
              <Text weight='medium' className='text-[11px]'>
                {t.lowTension}
              </Text>
              <ItemList className='gap-0.5'>
                {sags.map(p => (
                  <Box
                    key={p.sceneId}
                    as='li'
                    className='flex flex-row flex-wrap items-baseline'
                  >
                    <Pressable
                      testID='ai-tension-sag'
                      className='flex flex-row'
                      onClick={() => onJumpTo(p.sceneId)}
                    >
                      <Text className='text-[11px] underline'>
                        {fill(t.sag, {
                          heading: p.heading,
                          intensity: p.intensity,
                        })}
                      </Text>
                    </Pressable>
                    {p.note ? (
                      <Text className='text-[11px]'>{` — ${p.note}`}</Text>
                    ) : null}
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
