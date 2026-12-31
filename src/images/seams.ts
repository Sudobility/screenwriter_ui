import type { LocationImageTime } from '@sudobility/screenwriter_types';

/**
 * The image seams: what an app may take over from the image components.
 * Every one is optional, and is used on either platform when given.
 *
 * Without a seam a component does the job itself: it reads image bytes
 * through `useScreenwriter()` (the authenticated client) and shows them as
 * an object URL on the web or a `data:` URI on React Native, and stores an
 * upload through the same client. Two jobs have no React Native default:
 * choosing an image (`pickImage`) and slicing the 4 x 4 looks image
 * (`loadLooks`); the web does both by itself (a file dialog, a canvas).
 *
 * A loader resolves with a URI an image can show (`https:`, `blob:`,
 * `data:`, `file:`); the app owns it (the library never revokes it).
 */
export interface ImageSeams {
  /**
   * Lets the user choose an image; resolves with it as a `data:` URL (PNG or
   * JPEG), or null when they cancel. Web default: a file dialog and a PNG
   * conversion. React Native: required, or the upload buttons are not drawn.
   */
  pickImage?(): Promise<string | null>;
  /**
   * The 16 tiles of a character's, location's or prop's looks image, in
   * reading order, as `data:` URLs (the chosen tile is sent back to the
   * image model). Web default: fetch and slice with a canvas. React Native:
   * required, or the looks cannot be shown (a load error is).
   */
  loadLooks?(looksImageId: string): Promise<string[]>;
  /** A character's or prop's eight-view sheet. Default: fetched through the client. */
  loadSheet?(sheetImageId: string): Promise<string>;
  /** Stores a chosen image as the sheet; resolves with the new image id. Default: the client's upload. */
  uploadSheet?(dataUrl: string): Promise<string>;
  /** A location's image for one time of day. Default: fetched through the client. */
  loadTimeImage?(time: LocationImageTime, imageId: string): Promise<string>;
  /** Stores a chosen image for one time of day; resolves with the new image id. Default: the client's upload. */
  uploadTime?(time: LocationImageTime, dataUrl: string): Promise<string>;
  /** One production image (wardrobe, makeup and hair, vehicle, set dressing). Default: fetched through the client. */
  loadImage?(imageId: string): Promise<string>;
}

/** The name `EntityDetailView` forwards the seams under. */
export type EntityImageSeams = ImageSeams;
