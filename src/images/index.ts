// The `images` area: reference sheets, storyboards and production images.

// --- Seams ------------------------------------------------------------------
/** The optional image seams an app may take over (choose an image, load bytes as a URI, store an upload). `EntityImageSeams` is the same type, the name `EntityDetailView` forwards them under. */
export type { ImageSeams, EntityImageSeams } from './seams';
/** `useImageUris(items, onError?)`: a displayable URI per `{ key, load }` (bytes or a URI), released when gone. `useLookTiles(key, load, onError)`: the 16 tiles of a looks image. */
export {
  useImageUris,
  useLookTiles,
  type ImageToLoad,
  type LoadedImage,
} from './useImageUris';

// --- Building blocks --------------------------------------------------------
/** Chooses an image and hands its `data:` URL to `onUpload`. Props: label, onUpload, disabled, className, pickImage (seam), testID. */
export {
  ImageUploadButton,
  type ImageUploadButtonProps,
} from './ImageUploadButton';
/** One image in a grid, selectable or pressable. Props: src | loadThumbnail (seam) + imageId, alt, label, selected, onSelect, onClick, onDownload, downloading, actionLabel, shape, testID. */
export { ImageTile, type ImageTileProps } from './ImageTile';

// --- Reference sheets -------------------------------------------------------
export {
  CharacterSheetSection,
  type CharacterSheetSectionProps,
} from './CharacterSheetSection';
export {
  LocationSheetSection,
  type LocationSheetSectionProps,
} from './LocationSheetSection';
export {
  PropSheetSection,
  type PropSheetSectionProps,
} from './PropSheetSection';

// --- Storyboards ------------------------------------------------------------
export {
  StoryboardSection,
  type StoryboardSectionProps,
} from './StoryboardSection';
export {
  StoryboardDetail,
  type StoryboardDetailProps,
} from './StoryboardDetail';
export {
  GenerateStoryboardButton,
  type GenerateStoryboardButtonProps,
} from './GenerateStoryboardButton';

// --- Production images ------------------------------------------------------
export {
  ProductionImagesSection,
  type ProductionImagesSectionProps,
  type ProductionKind,
  type ProductionImage,
} from './ProductionImagesSection';
