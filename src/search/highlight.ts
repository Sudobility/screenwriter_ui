/**
 * Waiting for a surface to mount after a navigation, before a search match is
 * revealed on it. What happens once it is mounted is the platform's: the
 * script moves the editor's selection (both platforms); the other surfaces
 * are located and highlighted by `../platform/SearchLocator` (the DOM on the
 * web, nothing on React Native).
 */

/** Run `step` after a frame, retrying each frame until it returns true or `maxFrames` elapse (target not yet mounted). */
export function afterMount(step: () => boolean, maxFrames = 60): void {
  let frames = 0;
  const tick = () => {
    let done = false;
    try {
      done = step();
    } catch {
      done = true; // never spin forever on a thrown error
    }
    if (done || frames++ >= maxFrames) return;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
