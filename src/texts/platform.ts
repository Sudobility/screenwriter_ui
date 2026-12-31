import { UI_PLATFORM } from '@sudobility/ui';

/**
 * A default text the two old libraries worded differently: the web's ("click
 * in the script", "the browser") and React Native's ("tap in the script").
 * Each platform keeps its own English default; a host that passes the text
 * through `ScreenwriterUiProvider texts` overrides either.
 */
export function byPlatform(web: string, native: string): string {
  return UI_PLATFORM === 'web' ? web : native;
}
