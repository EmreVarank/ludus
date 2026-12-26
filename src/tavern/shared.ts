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
