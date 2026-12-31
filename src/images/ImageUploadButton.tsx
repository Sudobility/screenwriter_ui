import { useState } from 'react';
import { Box, Pressable, Text, cn, pickFile } from '@sudobility/ui/components';
import { fileToPngDataUrl } from '@sudobility/screenwriter_lib';
import { BUTTON_OUTLINE } from '../common';
import { useTexts } from '../host';
import { NATIVE_13, WEB } from './sheet-parts';

export interface ImageUploadButtonProps {
  label: string;
  /** Stores the chosen image (a `data:` URL). A rejection is shown beside the button. */
  onUpload(dataUrl: string): Promise<void> | void;
  disabled?: boolean;
  /** Extra classes of the button. */
  className?: string;
  /**
   * Seam: lets the user choose an image and resolves with a `data:` URL, or
   * null when they cancel. Web default: the contract's `pickFile` (the
   * browser's file dialog) and a PNG conversion. React Native has no
   * default (nothing there converts a picture to PNG): without it the
   * button is not drawn.
   */
  pickImage?(): Promise<string | null>;
  testID?: string;
}

/** The web's own chooser: a file dialog, and the file as a PNG `data:` URL. */
async function pickPng(): Promise<string | null> {
  const [file] = await pickFile({ accept: 'image/*' });
  if (!file) return null;
  // The conversion reads the file as a blob (`createImageBitmap`).
  const blob = new Blob([new Uint8Array(await file.bytes())], {
    type: file.mime,
  });
  return fileToPngDataUrl(blob as File);
}

/**
 * A button that lets the user choose an image and hands it to `onUpload` as
 * a `data:` URL. Used wherever an image can be uploaded instead of generated.
 */
export function ImageUploadButton({
  label,
  onUpload,
  disabled,
  className,
  pickImage,
  testID,
}: ImageUploadButtonProps) {
  const t = useTexts().imageUpload;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pickImage && !WEB) return null;

  const message = (cause: unknown) =>
    cause instanceof Error && cause.message ? cause.message : t.error;

  const pick = async () => {
    setError(null);
    let dataUrl: string | null;
    try {
      dataUrl = pickImage ? await pickImage() : await pickPng();
    } catch (cause) {
      setError(pickImage ? t.error : message(cause));
      return;
    }
    if (!dataUrl) return;
    setBusy(true);
    try {
      await onUpload(dataUrl);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box className='flex flex-row flex-wrap items-center gap-2'>
      <Pressable
        testID={testID}
        label={label}
        disabled={disabled || busy}
        onClick={() => void pick()}
        className={cn(
          BUTTON_OUTLINE,
          // React Native's old button: 6pt corners, 13pt text.
          WEB ? 'px-3 py-1.5' : 'rounded-md px-3 py-1.5',
          className
        )}
      >
        <Text size='sm' className={NATIVE_13}>
          {busy ? t.uploading : label}
        </Text>
      </Pressable>
      {error ? (
        <Text size='sm' color='danger' role='alert' className={NATIVE_13}>
          {error}
        </Text>
      ) : null}
    </Box>
  );
}
