import { UI_PLATFORM } from '@sudobility/ui';
import { Text, cn, Box } from '@sudobility/ui/components';
import type { ConversionReport } from '@sudobility/screenwriter_types';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';

export interface ConversionReportViewProps {
  report: ConversionReport;
}

const WEB = UI_PLATFORM === 'web';

// Each group in its tone, text included: red for what failed or was lost,
// amber for warnings, neutral for notes.
const GROUPS = [
  {
    severity: 'error',
    title: 'groupErrors',
    color: 'danger',
    text: 'text-destructive',
    tone: 'border-destructive bg-destructive/10',
  },
  {
    severity: 'loss',
    title: 'groupLoss',
    color: 'danger',
    text: 'text-destructive',
    tone: 'border-destructive/60 bg-destructive/10',
  },
  {
    severity: 'warn',
    title: 'groupWarn',
    color: 'warning',
    text: 'text-warning',
    tone: 'border-warning bg-warning/10',
  },
  {
    severity: 'info',
    title: 'groupInfo',
    color: 'muted',
    text: 'text-muted-foreground',
    tone: 'border-border bg-muted',
  },
] as const;

/** Conversion report grouped by severity, with counts. Lost features are the loudest thing in it. */
export function ConversionReportView({ report }: ConversionReportViewProps) {
  const texts = useTexts().conversionReport;
  const s = report.summary;
  const lossy = s.loss + s.error > 0;
  return (
    <Box
      testID='conversion-report'
      data={{ loss: s.loss, warn: s.warn, info: s.info }}
      className='flex flex-col gap-2'
    >
      <DynamicText
        as='p'
        testID='report-summary'
        className='text-sm text-foreground'
      >
        <Text
          as='span'
          size='sm'
          weight={s.loss > 0 ? 'semibold' : 'normal'}
          color={s.loss > 0 ? 'danger' : 'default'}
        >
          {fill(texts.lost, { count: s.loss })}
        </Text>
        {texts.separator}
        <Text
          as='span'
          size='sm'
          weight={s.warn > 0 ? 'semibold' : 'normal'}
          color={s.warn > 0 ? 'warning' : 'default'}
        >
          {fill(texts.warnings, { count: s.warn })}
        </Text>
        {texts.separator}
        {fill(texts.notes, { count: s.info })}
        {s.error > 0 ? (
          <Text as='span' size='sm' weight='semibold' color='danger'>
            {texts.separator}
            {fill(texts.errors, { count: s.error })}
          </Text>
        ) : null}{' '}
        <Text as='span' size='sm' color='muted'>
          {fill(texts.stats, {
            elements: report.stats.elements,
            scenes: report.stats.scenes,
          })}
        </Text>
      </DynamicText>
      {lossy ? (
        <DynamicText
          as='p'
          testID='loss-banner'
          role='alert'
          className='text-sm font-semibold text-destructive'
        >
          {texts.lossBanner}
        </DynamicText>
      ) : null}
      {report.diagnostics.length === 0 ? (
        <Text size='sm' color='muted'>
          {texts.clean}
        </Text>
      ) : null}
      {GROUPS.map(g => {
        const items = report.diagnostics.filter(d => d.severity === g.severity);
        if (items.length === 0) return null;
        return (
          <Box
            key={g.severity}
            as='section'
            testID={`report-${g.severity}`}
            className={cn(
              'flex flex-col border p-2',
              WEB ? 'rounded' : 'gap-1 rounded-md',
              g.tone
            )}
          >
            <DynamicText
              as='h4'
              className={cn('text-sm font-semibold', g.text)}
            >
              {fill(texts.groupTitle, {
                title: texts[g.title],
                count: items.length,
              })}
            </DynamicText>
            {/* A bulleted list: the browser's own on the web, a "•" before each line on React Native. */}
            <Box
              as='ul'
              className={WEB ? 'list-disc pl-5' : 'flex flex-col gap-1'}
            >
              {items.map((d, i) => (
                <Box as='li' key={`${d.code}-${i}`}>
                  <Text size='sm' color={g.color}>
                    {WEB ? null : '• '}
                    {d.message}
                    {d.count > 1 ? (
                      <Text
                        as='span'
                        size='sm'
                        color={g.color}
                        className={WEB ? 'opacity-70' : 'opacity-60'}
                      >
                        {' '}
                        {fill(texts.times, { count: d.count })}
                      </Text>
                    ) : null}
                    <Text
                      as='span'
                      size='sm'
                      color={g.color}
                      className='opacity-60'
                    >
                      {' '}
                      {fill(texts.feature, { feature: d.feature })}
                    </Text>
                  </Text>
                </Box>
              ))}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
