import { useEffect, useRef, useState } from 'react';
import { bytesToUri, cropImageTiles } from '@sudobility/ui/components';

/** What a loader gives: a ready URI (a seam's) or raw bytes (the client's). */
export type LoadedImage = string | Uint8Array;

export interface ImageToLoad {
  /** Identifies the image among everything this hook has loaded (include the owner's ids). */
  key: string;
  load(): Promise<LoadedImage>;
}

interface Entry {
  uri: string;
  /** Made here from bytes: frees it (the web's object URL). A seam's URI has none. */
  release?(): void;
}

/**
 * Loads images and keeps a displayable URI per key. Bytes become an object
 * URL (web) or a `data:` URI (React Native), released when the key goes away
 * or the component unmounts. An image that stays in the list is not loaded
 * again; one that fails is left out, and `onError` is called once per pass.
 */
export function useImageUris(
  items: ImageToLoad[],
  onError?: () => void
): Record<string, string> {
  const [uris, setUris] = useState<Record<string, string>>({});
  const cache = useRef(new Map<string, Entry>());
  const latest = useRef({ items, onError });
  latest.current = { items, onError };
  const keys = items.map(item => item.key).join('\n');

  useEffect(() => {
    let active = true;
    const entries = cache.current;
    const wanted = new Set(latest.current.items.map(item => item.key));
    for (const [key, entry] of entries) {
      if (wanted.has(key)) continue;
      entry.release?.();
      entries.delete(key);
    }
    const snapshot = () =>
      Object.fromEntries([...entries].map(([key, entry]) => [key, entry.uri]));
    setUris(snapshot());
    const missing = latest.current.items.filter(item => !entries.has(item.key));
    if (missing.length === 0) return;
    let failed = false;
    void Promise.all(
      missing.map(async item => {
        try {
          const loaded = await item.load();
          const entry: Entry =
            typeof loaded === 'string'
              ? { uri: loaded }
              : bytesToUri(loaded, 'image/png');
          if (active) entries.set(item.key, entry);
          else entry.release?.();
        } catch {
          failed = true;
        }
      })
    ).then(() => {
      if (!active) return;
      setUris(snapshot());
      if (failed) latest.current.onError?.();
    });
    return () => {
      active = false;
    };
  }, [keys]);

  useEffect(() => {
    const entries = cache.current;
    return () => {
      for (const entry of entries.values()) entry.release?.();
      entries.clear();
    };
  }, []);

  return uris;
}

/**
 * The 16 tiles of a looks image. `load` gives the tiles themselves (the
 * `loadLooks` seam) or the image's bytes, which are sliced here (web only).
 * `key` null: no looks image. `onError` is called when loading fails.
 */
export function useLookTiles(
  key: string | null,
  load: () => Promise<string[] | Uint8Array>,
  onError: () => void
): string[] {
  const [tiles, setTiles] = useState<string[]>([]);
  const latest = useRef({ load, onError });
  latest.current = { load, onError };

  useEffect(() => {
    setTiles([]);
    if (key === null) return;
    let active = true;
    latest.current
      .load()
      .then(loaded =>
        Array.isArray(loaded)
          ? loaded
          : // A 4 x 4 looks image as its 16 tiles. React Native has no
            // canvas: this rejects (`onError`) unless the app registered
            // a cropper with `setImageServices`, or passes `loadLooks`.
            cropImageTiles(loaded as Uint8Array, { columns: 4, rows: 4 })
      )
      .then(sliced => {
        if (active) setTiles(sliced);
      })
      .catch(() => {
        if (active) latest.current.onError();
      });
    return () => {
      active = false;
    };
  }, [key]);

  return tiles;
}
