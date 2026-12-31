import { useState, type ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import {
  Box,
  DropZone,
  FormModal,
  PersistentFileInput,
  Pressable,
  Text,
  cn,
} from '@sudobility/ui/components';
import {
  useImportExport,
  type ImportOutcome,
} from '@sudobility/screenwriter_lib';
import { OutlineButton } from '../common';
import { useNavigation, useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import type { PickedFile, PickTextFile } from './picked-file';
import { ConversionReportView } from './ConversionReportView';
import { describeError, rawMessage, type DescribeError } from './import-error';

export interface ImportScriptProps {
  projectId: string;
  /** Drawn under the button; on the web it is also the area that accepts a dropped file (the documents list). */
  children?: ReactNode;
  /**
   * The app's own file picker. Without it the web opens the browser's file
   * dialog, and React Native the picker the app registered with the
   * contract's `setFileServices` (the button is disabled there when it
   * registered none). When given, the button uses it on either platform.
   */
  pickTextFile?: PickTextFile;
  /**
   * "Open document" in the results dialog. Default: go to the app path
   * `/d/<documentId>` through the host's navigation.
   */
  onOpenDocument?(documentId: string): void;
  /**
   * The app's own wording of a failure. Default: `describeError` with the
   * host's texts on the web, the error's own message on React Native.
   */
  describeError?: DescribeError;
  /** The product's name in error messages. Default: the `importError.appName` text. */
  appName?: string;
}

const WEB = UI_PLATFORM === 'web';
const DANGER = 'text-destructive';
// React Native's messages were 13 points.
const TEXT_13 = 'text-[13px] text-foreground';
const FALLBACK_ACCEPT = ['.fountain', '.fdx', '.fadein', '.txt'];

/**
 * "Import script" button, drop target (web) and results dialog. The button
 * and a drop both go through the same import.
 */
export function ImportScript({
  projectId,
  children,
  pickTextFile,
  onOpenDocument,
  describeError: describe,
  appName,
}: ImportScriptProps) {
  const all = useTexts();
  const texts = all.importScript;
  const { go } = useNavigation();
  const { formats, importing, importScript, error, clearError } =
    useImportExport();
  const [result, setResult] = useState<ImportOutcome | null>(null);

  const accept = Array.from(
    new Set([
      ...FALLBACK_ACCEPT,
      ...formats.filter(f => f.canImport).flatMap(f => f.extensions),
    ])
  ).join(',');

  const run = async (file: PickedFile | null) => {
    if (!file) return;
    setResult(null);
    const out = await importScript(projectId, {
      filename: file.name,
      bytes: file.bytes,
    });
    if (out) setResult(out);
  };
  // A file of the contract (`DropZone`, `PersistentFileInput`): the first one.
  const runPicked = async (
    files: readonly { name: string; bytes(): Promise<Uint8Array> }[]
  ) => {
    const file = files[0];
    if (file) await run({ name: file.name, bytes: await file.bytes() });
  };

  const openDocument = (documentId: string) => {
    setResult(null);
    if (onOpenDocument) onOpenDocument(documentId);
    else go(`/d/${documentId}`);
  };

  // The web words a failure for a writer (`describeError`); React Native
  // shows the error's own message unless the app passes `describeError`.
  const defaultDescribe: DescribeError = WEB
    ? e => describeError(e, appName ?? all.importError.appName, all.importError)
    : rawMessage;
  const err = error ? (describe ?? defaultDescribe)(error) : null;
  const issues = err?.issues ?? [];

  return (
    // Any dropped file goes to the import, which says what it cannot read.
    <DropZone
      testID='import-dropzone'
      onFiles={files => void runPicked(files)}
      className={WEB ? 'flex min-h-32 flex-col rounded' : 'flex flex-col gap-3'}
      activeClassName='bg-primary/10 outline outline-2 outline-dashed outline-primary'
    >
      {/*
        Web: a hidden file input that stays in the page (the e2e suite hands
        it files by its test id). React Native: the picker the app
        registered with `setFileServices`, or no `open` at all.
      */}
      <PersistentFileInput
        testID='import-file'
        accept={accept}
        onFiles={files => void runPicked(files)}
      >
        {open => {
          const pick = pickTextFile
            ? () => void pickTextFile().then(run)
            : open;
          return (
            <>
              <Box
                className={cn(
                  'flex flex-row items-center gap-3',
                  WEB ? 'mb-3' : ''
                )}
              >
                <OutlineButton
                  testID='import-button'
                  size='sm'
                  className={WEB ? 'px-3' : 'rounded-md px-3 py-1.5'}
                  disabled={importing || !pick}
                  label={importing ? texts.importing : texts.button}
                  onClick={() => pick?.()}
                />
                {WEB ? (
                  <Text size='xs' color='muted'>
                    {texts.dropHint}
                  </Text>
                ) : null}
              </Box>
              {err ? (
                <Box
                  testID='import-error'
                  role={WEB ? 'alert' : undefined}
                  data={{ code: err.code }}
                  className={cn(
                    'flex border border-destructive/60 bg-destructive/10 p-3',
                    WEB
                      ? 'mb-3 flex-row items-start gap-3 rounded'
                      : 'flex-col gap-1 rounded-md'
                  )}
                >
                  <Box
                    className={cn('flex flex-col', WEB ? 'flex-1' : 'gap-1')}
                  >
                    <Text className={cn(WEB ? 'text-sm' : TEXT_13, DANGER)}>
                      {err.message}
                    </Text>
                    {issues.length > 0 ? (
                      // A bulleted list: the browser's own on the web, a "•" before each line on React Native.
                      <Box
                        as='ul'
                        testID='import-issues'
                        className={
                          WEB ? 'mt-1 list-disc pl-5' : 'flex flex-col gap-1'
                        }
                      >
                        {issues.map((issue, k) => (
                          <Box as='li' key={k}>
                            <Text
                              className={cn(
                                WEB ? 'text-sm' : 'text-xs',
                                DANGER
                              )}
                            >
                              {WEB ? issue : `• ${issue}`}
                            </Text>
                          </Box>
                        ))}
                      </Box>
                    ) : null}
                  </Box>
                  <Pressable
                    onClick={() => clearError()}
                    className='flex flex-row'
                  >
                    <Text
                      className={cn(
                        'underline',
                        WEB
                          ? 'text-sm text-destructive'
                          : 'text-xs text-primary'
                      )}
                    >
                      {texts.dismiss}
                    </Text>
                  </Pressable>
                </Box>
              ) : null}
              {children}
              <FormModal
                open={!!result}
                title={texts.resultsTitle}
                onClose={() => setResult(null)}
                actions={[
                  {
                    label: texts.stayHere,
                    onClick: () => setResult(null),
                    variant: 'ghost',
                  },
                  ...(result
                    ? [
                        {
                          label: texts.openDocument,
                          onClick: () => openDocument(result.document.id),
                        },
                      ]
                    : []),
                ]}
              >
                {result ? (
                  <Box
                    className={cn('flex flex-col', WEB ? 'gap-1' : 'gap-1.5')}
                  >
                    <Text className={WEB ? 'text-sm' : TEXT_13}>
                      {texts.detectedFormat}{' '}
                      <DynamicText
                        as='strong'
                        testID='import-format'
                        // React Native: a nested run does not inherit from a contract `Text`.
                        className={
                          WEB
                            ? 'font-semibold'
                            : cn(TEXT_13, 'font-semibold text-foreground')
                        }
                      >
                        {result.format}
                      </DynamicText>
                    </Text>
                    <Text className={WEB ? 'text-sm' : TEXT_13}>
                      {texts.document}{' '}
                      <DynamicText
                        as='strong'
                        testID='import-title'
                        // React Native: a nested run does not inherit from a contract `Text`.
                        className={
                          WEB
                            ? 'font-semibold'
                            : cn(TEXT_13, 'font-semibold text-foreground')
                        }
                      >
                        {result.document.title}
                      </DynamicText>
                    </Text>
                    <Box className={cn('flex flex-col', WEB ? 'mt-2' : '')}>
                      <ConversionReportView report={result.report} />
                    </Box>
                  </Box>
                ) : null}
              </FormModal>
            </>
          );
        }}
      </PersistentFileInput>
    </DropZone>
  );
}
