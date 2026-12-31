import { describe, expect, it, vi } from 'vitest';
import { decodeBase64, imageBytesOfUri } from '../src/images/image-bytes';

// The bytes of a picture's URI (React Native's are `data:` URIs).
describe('the bytes behind a picture', () => {
  it('decodes base64 of any length', () => {
    for (const text of ['', 'h', 'he', 'hel', 'hello!!']) {
      expect(new TextDecoder().decode(decodeBase64(btoa(text)))).toBe(text);
    }
  });

  it('reads a data: URI without fetching, with its type', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch');
    const picture = await imageBytesOfUri(
      `data:image/jpeg;base64,${btoa('hello')}`
    );
    expect(picture.mime).toBe('image/jpeg');
    expect(new TextDecoder().decode(picture.bytes)).toBe('hello');
    const plain = await imageBytesOfUri('data:,a%20b');
    expect(plain.mime).toBe('image/png');
    expect(new TextDecoder().decode(plain.bytes)).toBe('a b');
    expect(fetched).not.toHaveBeenCalled();
    fetched.mockRestore();
  });

  it('fetches any other URI', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      arrayBuffer: async () => new Uint8Array([7, 8]).buffer,
      headers: { get: () => null },
    } as unknown as Response);
    const picture = await imageBytesOfUri('blob:x/1');
    expect([...picture.bytes]).toEqual([7, 8]);
    expect(picture.mime).toBe('image/png');
    fetched.mockRestore();
  });
});
