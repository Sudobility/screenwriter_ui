import type { ScriptEditorHost } from '@sudobility/writing_ui';
import { DEFAULT_SEARCH_TEXTS } from '../../texts/search';
import type { SearchProvider, SearchSurfaceTexts } from '../types';
import { createScriptProvider } from './script';
import { createSynopsisProvider } from './synopsis';
import { createEntityProvider } from './entity';
import { createTitlePageProvider } from './title-page';

/**
 * Navigation the app's editor page gives the providers so a reveal can bring
 * the right surface on screen. After it, the web also scrolls to the match
 * and highlights it in the DOM; React Native has shown the surface and stops
 * there (the script moves the editor's selection on both).
 */
export interface FindNav {
  /** Switch to the script editor (edit view), clearing any Catalog/storyboard selection. */
  showScript(): void;
  /** Select a Catalog entity; `stageOrKey` is a character life-stage id, a Story item key, or null. */
  showEntity(entityId: string, stageOrKey: string | null): void;
  /** Open a scene's storyboard detail. */
  showStoryboard(sceneId: string): void;
  /** Open the Title page panel. */
  openTitlePanel(): void;
  /**
   * Optional: bring a scene's synopsis (the Script Structure / Navigator
   * surface) on screen. A React Native app needs it; the web opens the
   * sidebar's Scenes rail itself when this is left out.
   */
  showSynopsis?(sceneId: string): void;
}

/**
 * The ordered set of search providers for the whole project: title page, script, scene synopses, and every
 * Catalog surface (entity name/aliases/description, character skeletons, visual-sheet appearance notes,
 * production & storyboard image captions, the Story record and subplots, and notes).
 *
 * `texts` are the labels of the hits (`useTexts().searchSurfaces`); English when left out.
 */
export function createProviders(
  host: ScriptEditorHost,
  nav: FindNav,
  texts: SearchSurfaceTexts = DEFAULT_SEARCH_TEXTS.searchSurfaces
): SearchProvider[] {
  return [
    createTitlePageProvider(host, nav, texts),
    createScriptProvider(host, nav, texts),
    createSynopsisProvider(host, nav, texts),
    createEntityProvider(host, nav, texts),
  ];
}
