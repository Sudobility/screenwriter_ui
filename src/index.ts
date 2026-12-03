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

// Presentational components (leaf; pre-localized strings as props).
export { IconButton, type IconButtonProps } from "./components/IconButton";
export { PanelFrame, type PanelFrameProps } from "./components/PanelFrame";

// Shared UI style constants for the compact editor toolbar.
export { TOOLBAR_CONTROL, TOOLBAR_IDLE, TOOLBAR_ICON } from "./util/control-styles";

// UI utilities (presentation/browser-coupled; depend on writing_ui/printing/building_blocks + lib logic).
export * from "./util/print-item";
export * from "./util/use-model-tick";
export * from "./util/breadcrumbs";
export * from "./util/download";
export * from "./util/mcp-config";
export * from "./util/import-error";

// Find/replace search surface (providers over the live document + in-field highlight helpers).
export * from "./util/search/types";
export * from "./util/search/highlight";
export * from "./util/search/providers";

// Injected host config (the app shell derives these from VITE_* env and provides them).
export { AppConfigProvider, useAppConfig, type AppConfig } from "./config/app-config";
export { HostServicesProvider, useHostServices, type HostServices } from "./config/host-services";

// Auth: the contract the app shell implements, plus the UI's own auth context.
export type { AuthBackend } from "./auth/auth-backend";
export { AuthProvider, useAuth, type AuthContextValue } from "./contexts/AuthContext";
export { SignInProvider, useSignIn, type SignInContextValue } from "./contexts/SignInContext";

// Credits / AI-paywall feature.
export {
  CreditPaywallProvider,
  useCreditPaywall,
  type CreditPaywallContextValue,
} from "./features/credits/CreditPaywall";
export { CreditBadge } from "./features/credits/CreditBadge";
export { useCreditStore, type UseCreditStoreOptions } from "./features/credits/useCreditStore";

// The whole routed app (LanguageValidator + <Routes> + layout shell). The host mounts this under its providers.
export { App } from "./App";

// Supported-language set used by routing; the host shell also reads it for i18n init + SEO.
export { SUPPORTED_LANGUAGES, isLanguageSupported, type SupportedLanguage } from "./config/languages";

// Editor adapter: turns a lib DocumentSession into writing_core's ScriptEditorHost.
export { sessionToHost } from "./adapter/session-host";

// Shared hooks.
export { useLang } from "./hooks/useLang";
export { useLoginHandlers } from "./hooks/useLoginHandlers";
export { useAiActions, explainAiError, type AiActions } from "./hooks/useAiActions";
