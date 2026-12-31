// The bytes behind a URI a picture is shown from, to save them as a file.

const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64 to bytes (React Native has no `atob` on every engine). */
export function decodeBase64(text: string): Uint8Array {
  const clean = text.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let at = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = ALPHABET.indexOf(clean[i]!);
    const b = ALPHABET.indexOf(clean[i + 1] ?? 'A');
    const c = clean[i + 2] === undefined ? -1 : ALPHABET.indexOf(clean[i + 2]!);
    const d = clean[i + 3] === undefined ? -1 : ALPHABET.indexOf(clean[i + 3]!);
    out[at++] = (a << 2) | (b >> 4);
    if (c >= 0) out[at++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[at++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, at);
}

/**
 * The bytes and type of an image held as a URI: a `data:` URI is decoded
 * here, anything else (the web's `blob:` object URL, a file) is fetched.
 */
export async function imageBytesOfUri(
  uri: string
): Promise<{ bytes: Uint8Array; mime: string }> {
  const data = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(uri);
  if (data) {
    const mime = data[1] || 'image/png';
    return data[2]
      ? { bytes: decodeBase64(data[3]!), mime }
      : { bytes: new TextEncoder().encode(decodeURIComponent(data[3]!)), mime };
  }
  const response = await fetch(uri);
  return {
    bytes: new Uint8Array(await response.arrayBuffer()),
    mime: response.headers.get('content-type') || 'image/png',
  };
}
