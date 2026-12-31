// The React Native side of the one platform pair (`SearchLocator`).
import { describe, expect, it } from 'vitest';
import { searchLocator } from '../src/platform/SearchLocator.native';

describe('searchLocator (React Native)', () => {
  it('has nothing to locate: the step is done at once', () => {
    expect(
      searchLocator({
        surface: 'titleField',
        field: 'title',
        start: 0,
        end: 3,
      })()
    ).toBe(true);
  });
});
