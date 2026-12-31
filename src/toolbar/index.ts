// The `toolbar` area: the script editor's toolbar controls, export and import.

/** Dual-dialogue toggle for the block at the caret (`dual-toggle`; web: Ctrl/Cmd+Alt+D). Props: host. `dualStateOf(host, elementId)`: on / off / unavailable (with a `reason`). */
export {
  DualDialogueToggle,
  dualStateOf,
  type DualDialogueToggleProps,
  type DualState,
  type DualUnavailableReason,
} from './DualDialogueToggle';
/** Omit / restore the scene at the caret (`omit-toggle`; web: Ctrl/Cmd+Alt+O). Props: host. `currentScene(host, elementId)`: the caret's scene and whether it is omitted. */
export {
  SceneOmitToggle,
  currentScene,
  type SceneOmitToggleProps,
} from './SceneOmitToggle';
/** One press for invisible formatting problems (`fix-formatting`, `fix-formatting-done`). Props: host, className, iconOnly. */
export {
  FixFormattingButton,
  type FixFormattingButtonProps,
} from './FixFormattingButton';
/** Inserts a SHOT heading at the caret (`insert-shot`). Props: host. */
export {
  InsertShotButton,
  type InsertShotButtonProps,
} from './InsertShotButton';
/** "Insert technique" (`technique-menu`, `technique-done`): a menu on web, chips (`technique-<id>`) on React Native. Props: host, onInserted(firstElementId), as. */
export { TechniqueMenu, type TechniqueMenuProps } from './TechniqueMenu';
/** A conversion report grouped by severity (`conversion-report`, `report-summary`, `loss-banner`, `report-<severity>`). Props: report. */
export {
  ConversionReportView,
  type ConversionReportViewProps,
} from './ConversionReportView';
/** Export menu (`export-button`, `export-menu`, `export-<format>`, `export-pdf`, `export-done`, `export-error`). Props: documentId, onPrint, onDownload (React Native), describeError, appName. */
export { ExportMenu, type ExportMenuProps } from './ExportMenu';
/** "Import script" button, web drop target and results dialog (`import-dropzone`, `import-button`, `import-file`, `import-error`, `import-format`, `import-title`). Props: projectId, children, pickTextFile (React Native), onOpenDocument, describeError, appName. */
export { ImportScript, type ImportScriptProps } from './ImportScript';
/** `describeError(error, appName, texts?)`: a failed import or export in words a writer can act on. `DescribeError`: an app's own mapping, as a prop. */
export {
  describeError,
  type DescribedError,
  type DescribeError,
} from './import-error';
export type { DownloadBytes } from './download';
export type { PickedFile, PickTextFile } from './picked-file';
