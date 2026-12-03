// @sudobility/screenwriter_ui — the shared ViaInk app UI (routing, pages, presentational components).
//
// Design (see CLAUDE.md): routing + UI only. No i18n dependency, no data/network logic.
// Business logic lives in @sudobility/screenwriter_lib; network logic in @sudobility/screenwriter_client.
//
// Every public export is listed here. The barrel grows as pages/components are migrated in from the app.

// Localization seam — the consuming app injects a `Localizer` (e.g. react-i18next backed).
export {
  LocalizationProvider,
  useLocalization,
  type Localizer,
  type LocalizeOptions,
} from "./localization/localization";
