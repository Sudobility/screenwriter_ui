// The `setup` area: document and project settings.

/** Title page fields, each edit a `title.setField` command. Props: host. */
export {
  TitlePagePanel,
  TITLE_PAGE_FIELDS,
  type TitlePagePanelProps,
  type TitlePageField,
} from './TitlePagePanel';
/** Header, footer, page-number position, scene numbering, locking and continueds. Props: host. */
export { PageSetupPanel, type PageSetupPanelProps } from './PageSetupPanel';
/** Scene-number and page locking controls (part of `PageSetupPanel`). Props: host. */
export { LockingSection, type LockingSectionProps } from './LockingSection';
// `ConversionReportView` lives in the `toolbar` area, beside the import and export controls that show it.
/** Choose the project's visual style. Props: projectId, onClose, apiBaseUrl, confirm (optional). */
export {
  ProjectStyleSettings,
  resolveSampleImageUrl,
  type ProjectStyleSettingsProps,
} from './ProjectStyleSettings';
