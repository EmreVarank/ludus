/** Builds something costly once and hands it to every visit. Only the latest visit hears about its loss. */
export function shared<T>(build: (lost: () => void) => Promise<T>) {
  let ready: Promise<T> | undefined, tell: () => void;
  return (lost: () => void): Promise<T> => {
    tell = lost;
    return (ready ??= build(() => {
      ready = undefined;
      tell();
    }).catch((error) => {
      ready = undefined;
      throw error;
    }));
  };
}
/** Gives the page a turn between two heavy steps. */
export const breath = () => new Promise<void>((done) => setTimeout(done, 10));
/** Waits for the graphics driver without blocking the page. Returns false when the context is lost meanwhile. */
export async function compiled(
  programs: { isReady(): boolean; getUniforms(): unknown }[],
  lost: () => boolean,
  pause = breath,
) {
  while (!lost() && !programs.every((p) => p.isReady())) await pause();
  // The first use of a finished program still takes a moment. Together they would freeze one frame.
  for (const program of [...programs]) {
    if (lost()) return false;
    // Leaving and coming back can drop a program meanwhile.
    if (!programs.includes(program)) continue;
    program.getUniforms();
    await pause();
  }
  return !lost();
}
