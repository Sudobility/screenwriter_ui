import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Image,
  Pressable,
  Spinner,
  Text,
  cn,
  getPixelRatio,
} from '@sudobility/ui/components';
import { Icon, useTexts } from '../host';
import { NATIVE_13, WEB } from './sheet-parts';

export interface ImageTileProps {
  /** The image to show, when the caller already holds its URI. */
  src?: string;
  /**
   * Seam, used when there is no `src`: the tile measures itself and asks for
   * an image no larger than it draws (`width` and `height` in layout units,
   * `pixelRatio` the device's). Resolves with a URI. Asked again when
   * `imageId` or the tile's size changes.
   */
  loadThumbnail?(
    width: number,
    height: number,
    pixelRatio: number
  ): Promise<string>;
  /** Identifies the image for `loadThumbnail`. */
  imageId?: string;
  alt: string;
  /** A caption over the image's bottom-left corner. */
  label?: string;
  /** Draws the selected look (a primary border and a check). */
  selected?: boolean;
  /** Makes the tile a toggle. */
  onSelect?(): void;
  /** Makes the tile a button (ignored when `onSelect` is given). */
  onClick?(): void;
  /** Adds a download button over the top-right corner. */
  onDownload?(): void;
  downloading?: boolean;
  /** The tile's accessible name. Default: the `imageTile` select / selected / view text. */
  actionLabel?: string;
  /** `portrait` (default): 3 by 4. `square`: 1 by 1. */
  shape?: 'portrait' | 'square';
  testID?: string;
}

/**
 * One image in a grid: selectable or pressable, with an optional caption
 * and download button. It fills its parent's width.
 */
export function ImageTile({
  src,
  loadThumbnail,
  imageId,
  alt,
  label,
  selected,
  onSelect,
  onClick,
  onDownload,
  downloading,
  actionLabel,
  shape = 'portrait',
  testID,
}: ImageTileProps) {
  const t = useTexts().imageTile;
  const [size, setSize] = useState({ width: 0, height: 0, pixelRatio: 1 });
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useRef(loadThumbnail);
  load.current = loadThumbnail;
  const wantsLoad = src === undefined && loadThumbnail !== undefined;

  useEffect(() => {
    if (!wantsLoad || !size.width || !size.height) return;
    let active = true;
    setLoaded(null);
    setFailed(false);
    load
      .current?.(size.width, size.height, size.pixelRatio)
      .then(uri => {
        if (active) setLoaded(uri);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [wantsLoad, imageId, size.width, size.height, size.pixelRatio]);

  const uri = src ?? loaded;
  const activate = onSelect ?? onClick;
  const name =
    actionLabel ?? (onSelect ? (selected ? t.selected : t.select) : t.view);
  const picture = uri ? (
    <Image
      src={uri}
      alt={alt}
      objectFit='cover'
      showLoader={false}
      className='h-full w-full'
    />
  ) : null;

  return (
    <Box
      testID={testID}
      // A tile only ever asks for a larger thumbnail, never a smaller one.
      onResize={measured => {
        const width = Math.ceil(measured.width);
        const height = Math.ceil(measured.height);
        setSize(prev =>
          width > prev.width || height > prev.height
            ? {
                width: Math.max(width, prev.width),
                height: Math.max(height, prev.height),
                pixelRatio: getPixelRatio(),
              }
            : prev
        );
      }}
      className={cn(
        'relative flex w-full flex-col items-center justify-center overflow-hidden bg-muted',
        shape === 'square' ? 'aspect-square' : 'aspect-[3/4]',
        // React Native's old tile: 8pt corners, and a border only while selected.
        WEB
          ? cn(
              'rounded border-2',
              selected ? 'border-primary' : 'border-transparent'
            )
          : cn('rounded-lg', selected ? 'border-2 border-primary' : null)
      )}
    >
      {uri ? (
        <>
          {activate ? (
            <Pressable
              label={name}
              aria-pressed={onSelect ? !!selected : undefined}
              onClick={activate}
              className='absolute inset-0'
            >
              {picture}
            </Pressable>
          ) : (
            <Box className='absolute inset-0 flex flex-col'>{picture}</Box>
          )}
          {label ? (
            <Box className='absolute bottom-1.5 left-1.5 flex flex-col rounded bg-foreground/60 px-1.5 py-0.5'>
              <Text
                size='xs'
                weight='medium'
                className={
                  WEB ? 'text-background' : 'text-[11px] text-background'
                }
              >
                {label}
              </Text>
            </Box>
          ) : null}
          {selected ? (
            <Box className='absolute left-2 top-2 flex h-6 w-6 flex-row items-center justify-center rounded-full bg-primary'>
              <Icon
                name='check'
                className='h-3.5 w-3.5 text-primary-foreground'
              />
            </Box>
          ) : null}
          {onDownload ? (
            <Pressable
              label={t.download}
              disabled={downloading}
              onClick={() => onDownload()}
              className='absolute right-2 top-2 flex h-8 w-8 flex-row items-center justify-center rounded-md bg-foreground/60'
            >
              {downloading ? (
                <Spinner size='small' />
              ) : (
                <Icon
                  name='arrowDownTray'
                  className='h-4 w-4 text-background'
                />
              )}
            </Pressable>
          ) : null}
        </>
      ) : failed ? (
        <Text size='sm' color='muted' className={NATIVE_13}>
          {t.unavailable}
        </Text>
      ) : wantsLoad ? (
        <Spinner />
      ) : null}
    </Box>
  );
}
