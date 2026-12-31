import { useRef, useState, type ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import {
  Box,
  FormModal,
  Image,
  Pressable,
  ScrollArea,
  Text,
  cn,
} from '@sudobility/ui/components';
import {
  useCountGeneratedImages,
  useProject,
  useUpdateProject,
  useVisualStyles,
} from '@sudobility/screenwriter_client';
import { useScreenwriter } from '@sudobility/screenwriter_lib';
import { OutlineButton, StatusLine } from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill, plural } from '../texts';

type Step = 'settings' | 'groups' | 'styles';

const WEB = UI_PLATFORM === 'web';

/**
 * A sample image's address, as each platform's old library resolved it. An
 * absolute URL is kept. Otherwise the web resolves it as the browser does
 * (`new URL(url, apiBase)`: a root path lands on the API's origin, a relative
 * one beside the API base's last segment), and React Native puts it under
 * the API base, whatever its leading slash.
 */
export function resolveSampleImageUrl(
  url: string,
  apiBaseUrl: string,
  platform: string = UI_PLATFORM
): string {
  if (/^https?:\/\//i.test(url)) return url;
  const base = apiBaseUrl.replace(/\/$/, '');
  if (platform === 'web') return new URL(url, base).toString();
  return `${base}/${url.replace(/^\//, '')}`;
}

// What each platform's old library drew (web classes / React Native sizes).
const ROOT = WEB ? 'flex flex-col gap-5' : 'flex flex-col gap-4';
const BACK = WEB ? 'px-3 py-1.5' : 'rounded-md px-3 py-1.5';
// Two, three or four tiles a row on the web; always two on React Native.
// The web lays the tiles out in a CSS grid; React Native has none, so its
// tiles are half-width cells that pad themselves.
const TILE_GRID = WEB
  ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'
  : '-m-1.5 flex flex-row flex-wrap';
const TILE_CELL = 'flex w-1/2 flex-col p-1.5';
const TILE_IDLE = WEB
  ? 'border-border hover:border-muted-foreground'
  : 'border-border';
// A name: bold on the web (`strong`), semibold on React Native.
const NAME_WEIGHT = WEB ? 'bold' : 'semibold';
const CLEAR = WEB ? 'self-start px-3 py-2' : 'self-start rounded-md px-3 py-2';

export interface ProjectStyleSettingsProps {
  projectId: string;
  /** Back, pressed on the first step. */
  onClose(): void;
  /** The API's base URL: sample images with a relative address load from it. */
  apiBaseUrl: string;
  /**
   * Asks the writer before the style changes (the change deletes the
   * project's generated images); resolves true to go on. The old web
   * component used the browser's confirm, the React Native one the
   * platform's alert: an app passes its own to keep that. Left out, the
   * component asks in a dialog of its own.
   */
  confirm?: (message: string) => Promise<boolean>;
}

// The "goes further" mark of a row: the character both old libraries drew.
const CHEVRON: ReactNode = (
  <Text className={WEB ? undefined : 'text-lg text-muted-foreground'}>›</Text>
);

const ROW =
  'flex flex-row items-center justify-between rounded-lg border border-border bg-card p-4 hover:bg-muted';

/** Choose the project's visual style (the look of its generated images): settings, then a style group, then a style. */
export function ProjectStyleSettings({
  projectId,
  onClose,
  apiBaseUrl,
  confirm,
}: ProjectStyleSettingsProps) {
  const texts = useTexts().projectStyle;
  const sw = useScreenwriter();
  const project = useProject(projectId);
  const stylesQuery = useVisualStyles();
  const updateProject = useUpdateProject(projectId);
  const countGeneratedImages = useCountGeneratedImages();
  const groups = stylesQuery.data?.groups ?? [];
  const [step, setStep] = useState<Step>('settings');
  const [groupId, setGroupId] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  // The built-in confirm: the question on screen, and who is waiting for the answer.
  const [question, setQuestion] = useState<string | null>(null);
  const answer = useRef<((ok: boolean) => void) | null>(null);
  const loading = stylesQuery.isLoading;
  const displayedError = error || (stylesQuery.isError ? texts.loadError : '');
  const selectedStyleId =
    (
      project.data as
        (typeof project.data & { visualStyleId?: string | null }) | undefined
    )?.visualStyleId ?? null;
  const group = groups.find(item => item.id === groupId);
  const selectedStyle = groups
    .flatMap(item => item.styles)
    .find(item => item.id === selectedStyleId);
  const canEdit = ['owner', 'manager'].includes(project.data?.role ?? '');

  const ask = (message: string) =>
    confirm
      ? confirm(message)
      : new Promise<boolean>(resolve => {
          answer.current = resolve;
          setQuestion(message);
        });
  const reply = (ok: boolean) => {
    setQuestion(null);
    answer.current?.(ok);
    answer.current = null;
  };

  async function chooseStyle(styleId: string | null) {
    if (!canEdit || saving !== null) return;
    if (styleId === selectedStyleId) return;
    setSaving(styleId ?? 'none');
    setError('');
    try {
      const { count } = await countGeneratedImages(projectId);
      const ok = await ask(
        plural(count, texts.confirmDeleteOne, texts.confirmDeleteOther)
      );
      if (!ok) return;
      await updateProject.mutateAsync({
        visualStyleId: styleId,
        confirmDeleteGeneratedImages: true,
      });
      await project.refetch();
      await sw.stores.projects.getState().load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : texts.saveError);
    } finally {
      setSaving(null);
    }
  }

  const content = (
    <Box as='section' testID='project-style-settings' className={ROOT}>
      <Box className='flex flex-row items-center gap-3'>
        <OutlineButton
          size='sm'
          testID='project-style-back'
          label={texts.back}
          className={BACK}
          onClick={() => {
            if (step === 'styles') setStep('groups');
            else if (step === 'groups') setStep('settings');
            else onClose();
          }}
        />
        <DynamicText
          as='h2'
          className='flex-1 text-xl font-semibold text-foreground'
        >
          {step === 'settings'
            ? texts.settingsTitle
            : step === 'groups'
              ? texts.chooseStyle
              : (group?.name ?? texts.stylesTitle)}
        </DynamicText>
      </Box>
      {displayedError ? (
        <StatusLine tone='error' testID='project-style-error'>
          {displayedError}
        </StatusLine>
      ) : null}
      {step === 'settings' ? (
        <Box className='flex flex-col gap-3'>
          <Pressable
            testID='project-style-choose'
            className={ROW}
            onClick={() => setStep('groups')}
          >
            <Box className='flex flex-1 flex-col'>
              <Text weight={NAME_WEIGHT}>{texts.chooseStyle}</Text>
              <Text size='sm' color='muted'>
                {texts.chooseStyleHint}
              </Text>
            </Box>
            {CHEVRON}
          </Pressable>
          <Box testID='project-style-current' className='flex flex-col'>
            <Text size='sm' color='muted'>
              {fill(texts.currentStyle, {
                name: selectedStyle?.name ?? texts.undefinedStyle,
              })}
            </Text>
          </Box>
        </Box>
      ) : null}
      {step === 'groups' ? (
        <Box className='flex flex-col gap-3'>
          <Text size='sm' color='muted'>
            {texts.groupsHint}
          </Text>
          {loading ? <Text>{texts.loading}</Text> : null}
          {groups.map(item => (
            <Pressable
              key={item.id}
              testID={`project-style-group-${item.id}`}
              className={ROW}
              onClick={() => {
                setGroupId(item.id);
                setStep('styles');
              }}
            >
              <Box className='flex flex-1 flex-col'>
                <Text weight={NAME_WEIGHT}>{item.name}</Text>
                <Text size='sm' color='muted'>
                  {plural(
                    item.styles.length,
                    texts.styleCountOne,
                    texts.styleCountOther
                  )}
                </Text>
              </Box>
              {CHEVRON}
            </Pressable>
          ))}
        </Box>
      ) : null}
      {step === 'styles' && group ? (
        <Box className='flex flex-col gap-4'>
          <Text size='sm' color='muted'>
            {texts.stylesHint}
          </Text>
          {!canEdit ? (
            <Text size='sm' color='muted'>
              {texts.needAccess}
            </Text>
          ) : null}
          <Box className={TILE_GRID}>
            {group.styles.map(style => {
              const selected = selectedStyleId === style.id;
              const tile = (
                <Pressable
                  key={style.id}
                  testID={`project-style-${style.id}`}
                  aria-pressed={selected}
                  disabled={!canEdit || saving !== null}
                  onClick={() => void chooseStyle(style.id)}
                  className={cn(
                    'overflow-hidden rounded-lg border-2 bg-card disabled:opacity-60',
                    selected ? 'border-primary' : TILE_IDLE
                  )}
                >
                  <Image
                    src={resolveSampleImageUrl(
                      style.sampleImageUrl,
                      apiBaseUrl
                    )}
                    alt={fill(texts.sampleAlt, { name: style.name })}
                    loading='lazy'
                    objectFit='cover'
                    className='aspect-[4/5] w-full'
                  />
                  <Box className='flex flex-col p-2'>
                    <Text size='sm' weight={NAME_WEIGHT}>
                      {style.name}
                    </Text>
                    <Text size='xs' color='muted'>
                      {style.description}
                    </Text>
                    {selected ? (
                      <Text
                        size='xs'
                        weight='semibold'
                        color='primary'
                        className='mt-1'
                      >
                        {texts.selected}
                      </Text>
                    ) : null}
                  </Box>
                </Pressable>
              );
              return WEB ? (
                tile
              ) : (
                <Box key={style.id} className={TILE_CELL}>
                  {tile}
                </Box>
              );
            })}
          </Box>
          {selectedStyleId && canEdit ? (
            <OutlineButton
              size='sm'
              testID='project-style-clear'
              label={texts.clear}
              disabled={saving !== null}
              className={CLEAR}
              onClick={() => void chooseStyle(null)}
            />
          ) : null}
        </Box>
      ) : null}

      <FormModal
        open={question !== null}
        title={texts.confirmTitle}
        onClose={() => reply(false)}
        actions={[
          {
            label: texts.confirmCancel,
            onClick: () => reply(false),
            variant: 'ghost',
          },
          { label: texts.confirmContinue, onClick: () => reply(true) },
        ]}
      >
        <Text size='sm'>{question ?? ''}</Text>
      </FormModal>
    </Box>
  );
  // React Native's component was a scroll view of its own (its screen draws
  // nothing around it); the web page scrolls.
  return WEB ? content : <ScrollArea className='flex-1'>{content}</ScrollArea>;
}
