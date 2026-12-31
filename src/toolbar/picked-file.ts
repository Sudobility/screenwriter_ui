/** A file the user chose: its name and its bytes. */
export interface PickedFile {
  name: string;
  bytes: Uint8Array;
}

/** The app's own file picker (a native document picker); `null` when cancelled. */
export type PickTextFile = () => Promise<PickedFile | null>;
