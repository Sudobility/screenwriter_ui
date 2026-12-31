/**
 * Saves in-memory bytes as a file. The library hands bytes out; where they
 * go is the platform's job: a browser download on the web, the app's own
 * file writing or share sheet on React Native.
 */
export type DownloadBytes = (
  filename: string,
  mimeType: string,
  bytes: Uint8Array
) => void;
