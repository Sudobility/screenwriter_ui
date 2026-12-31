import { useEffect, useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import {
  Box,
  FormModal,
  OutsidePressBox,
  Pressable,
  Text,
  canSaveFile,
  cn,
  saveFile,
} from '@sudobility/ui/components';
import {
  useImportExport,
  type ExportOutcome,
} from '@sudobility/screenwriter_lib';
import type { ExportFormatId } from '@sudobility/screenwriter_types';
import { BUTTON_OUTLINE } from '../common';
import { useTexts } from '../host';
import type { DownloadBytes } from './download';
import { fill } from '../texts';
import { ConversionReportView } from './ConversionReportView';
import { describeError, rawMessage, type DescribeError } from './import-error';

export interface ExportMenuProps {
  documentId: string;
  /** The "PDF (print)" entry. */
  onPrint(): void;
  /**
   * Where an exported file's bytes go. Without it they go to the contract's
   * `saveFile`: a browser download on the web, and on React Native what the
   * app registered with `setFileServices` (when it registered nothing, only
   * "PDF (print)" is offered there). When given, it is used on either
   * platform.
   */
  onDownload?: DownloadBytes;
  /**
   * The app's own wording of a failure. Default: `describeError` with the
   * host's texts on the web, the error's own message on React Native.
   */
  describeError?: DescribeError;
  /** The product's name in error messages. Default: the `importError.appName` text. */
  appName?: string;
}

const FALLBACK: ExportFormatId[] = ['fountain', 'fdx', 'json'];
const WEB = UI_PLATFORM === 'web';
// A menu entry. React Native: taller rows (a finger, not a pointer).
const ITEM = WEB
  ? 'w-full flex-row items-center px-3 py-1.5 hover:bg-muted'
  : 'flex-row items-center px-3 py-2.5';
const TEXT_SM = 'text-sm text-foreground';
// React Native's menu and button text was 13 points.
const TEXT_13 = 'text-[13px] text-foreground';

/**
 * Export menu for the editor top bar. Exports the live document; a lossy
 * conversion asks before the file is saved.
 */
export function ExportMenu({
  documentId,
  onPrint,
  onDownload,
  describeError: describe,
  appName,
}: ExportMenuProps) {
  const all = useTexts();
  const texts = all.exportMenu;
  const { formats, exporting, exportDocument, error, clearError } =
    useImportExport();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<ExportOutcome | null>(null);
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 4000);
    return () => clearTimeout(t);
  }, [done]);

  // The web words a failure for a writer (`describeError`); React Native
  // shows the error's own message unless the app passes `describeError`.
  const defaultDescribe: DescribeError = WEB
    ? e => describeError(e, appName ?? all.importError.appName, all.importError)
    : rawMessage;
  // The contract's `saveFile`: a browser download on the web, what the app
  // registered with `setFileServices` on React Native (nothing there
  // without it, and then only "PDF (print)" is offered).
  const download: DownloadBytes | undefined =
    onDownload ??
    (canSaveFile('binary')
      ? (name, mime, data) => void saveFile({ name, mime, data })
      : undefined);
  const known: Record<string, string> = {
    fountain: texts.fountain,
    fdx: texts.fdx,
    json: texts.json,
  };
  const items: { id: ExportFormatId; label: string }[] = !download
    ? []
    : formats.length > 0
      ? formats
          .filter(f => f.canExport)
          .map(f => ({
            id: f.id as ExportFormatId,
            label: known[f.id] ?? f.label,
          }))
      : FALLBACK.map(id => ({ id, label: known[id] ?? id }));

  const save = (o: ExportOutcome) => {
    download?.(o.filename, o.mimeType, o.bytes);
    setDone(fill(texts.exported, { filename: o.filename }));
    setPending(null);
  };

  const choose = async (id: ExportFormatId) => {
    setOpen(false);
    setDone(null);
    const out = await exportDocument(documentId, id);
    if (!out) return;
    if (out.hasLoss) setPending(out);
    else save(out);
  };

  const err = error ? (describe ?? defaultDescribe)(error) : null;

  // The web floats the menu and its messages under the button; React Native lays them out below it.
  const floating = WEB ? 'absolute right-0 top-full mt-1' : '';

  return (
    // The web closes the menu on a mouse press outside it. React Native has
    // no layer behind the toolbar: the menu closes by its trigger or a choice.
    <OutsidePressBox
      enabled={open}
      onOutsidePress={() => setOpen(false)}
      pressEvent='mousedown'
      nativeLayer={false}
      className={WEB ? 'relative flex flex-col' : 'flex flex-col gap-1.5'}
    >
      <Pressable
        testID='export-button'
        aria-haspopup='menu'
        aria-expanded={open}
        disabled={exporting}
        onClick={() => setOpen(o => !o)}
        className={cn(
          BUTTON_OUTLINE,
          WEB ? 'px-3' : 'self-start rounded-md px-3 py-1.5'
        )}
      >
        <Text as='span' className={WEB ? TEXT_SM : TEXT_13}>
          {exporting ? texts.exporting : texts.export}
        </Text>
      </Pressable>
      {open ? (
        <Box
          as='ul'
          testID='export-menu'
          role={WEB ? 'menu' : undefined}
          className={cn(
            'flex flex-col border border-border bg-card',
            WEB
              ? 'z-40 min-w-52 rounded py-1 shadow-lg'
              : 'overflow-hidden rounded-md',
            floating
          )}
        >
          {items.map((i, index) => (
            <Box
              as='li'
              key={i.id}
              role={WEB ? 'none' : undefined}
              className='flex flex-col'
            >
              <Pressable
                role={WEB ? 'menuitem' : undefined}
                testID={`export-${i.id}`}
                className={cn(
                  ITEM,
                  !WEB && index > 0 ? 'border-t border-border' : ''
                )}
                onClick={() => void choose(i.id)}
              >
                <Text as='span' className={WEB ? TEXT_SM : TEXT_13}>
                  {i.label}
                </Text>
              </Pressable>
            </Box>
          ))}
          <Box
            as='li'
            role={WEB ? 'none' : undefined}
            className='flex flex-col'
          >
            <Pressable
              role={WEB ? 'menuitem' : undefined}
              testID='export-pdf'
              className={cn(ITEM, 'border-t border-border')}
              onClick={() => {
                setOpen(false);
                onPrint();
              }}
            >
              <Text as='span' className={WEB ? TEXT_SM : TEXT_13}>
                {texts.pdf}
              </Text>
            </Pressable>
          </Box>
        </Box>
      ) : null}
      {done ? (
        WEB ? (
          <Box
            testID='export-done'
            role='status'
            className={cn(
              'z-30 flex flex-row rounded bg-foreground px-3 py-1.5',
              floating
            )}
          >
            <Text size='xs' className='whitespace-nowrap text-background'>
              {done}
            </Text>
          </Box>
        ) : (
          // React Native: a plain green line under the button.
          <Box testID='export-done' className='flex flex-col'>
            <Text size='xs' color='success'>
              {done}
            </Text>
          </Box>
        )
      ) : null}
      {err ? (
        <Box
          testID='export-error'
          role={WEB ? 'alert' : undefined}
          className={
            WEB
              ? cn(
                  'z-30 flex w-72 flex-row flex-wrap items-baseline gap-1 rounded border border-destructive/60 bg-destructive/10 p-2',
                  floating
                )
              : 'flex flex-col'
          }
        >
          <Text className={cn(WEB ? TEXT_SM : TEXT_13, 'text-destructive')}>
            {err.message}
          </Text>
          <Pressable onClick={() => clearError()} className='flex flex-row'>
            <Text
              className={cn(
                'underline',
                WEB ? 'text-sm text-destructive' : 'text-xs text-primary'
              )}
            >
              {texts.dismiss}
            </Text>
          </Pressable>
        </Box>
      ) : null}
      <FormModal
        open={!!pending}
        title={
          pending
            ? fill(texts.lossTitle, { format: pending.format.toUpperCase() })
            : ''
        }
        onClose={() => setPending(null)}
        actions={[
          {
            label: texts.cancel,
            onClick: () => setPending(null),
            variant: 'ghost',
          },
          ...(pending
            ? [{ label: texts.downloadAnyway, onClick: () => save(pending) }]
            : []),
        ]}
      >
        {pending ? <ConversionReportView report={pending.report} /> : null}
      </FormModal>
    </OutsidePressBox>
  );
}
