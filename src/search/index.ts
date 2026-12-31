// The `search` area: project-wide find and replace.

/** The floating Find & Replace card. Props: host, providers, onClose, className. */
export { FindReplaceBar, type FindReplaceBarProps } from './FindReplaceBar';

/** `createProviders(host, nav, texts?)`: the search providers of the whole project; `FindNav`: the navigation the app gives them. */
export { createProviders, type FindNav } from './providers';
/** The search model: a provider per surface, hits in one global order (`compareOrder`). */
export {
  compareOrder,
  type SearchHit,
  type SearchOptions,
  type SearchProvider,
  type SearchSurfaceTexts,
} from './types';
/** `afterMount(step, maxFrames?)`: retry `step` each frame until it returns true (a surface not mounted yet). */
export { afterMount } from './highlight';
