import type { SearchLocator } from './SearchLocator.types';

/**
 * React Native has no tree to query for a field: the reveal is the
 * navigation the provider asked the app for, so the step is done at once.
 */
export const searchLocator: SearchLocator = () => () => true;
