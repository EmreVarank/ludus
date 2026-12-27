type Later = (job: () => void) => () => void;
const pause: Later = (job) => {
  const timer = setTimeout(job, 260);
  return () => clearTimeout(timer);
};
/** Shows one model at a time. The old one stays until its successor is drawn, so their shared shaders survive. */
export function succession<T extends { drop(): void }>(later = pause) {
  let current: { key: string; model: T } | undefined;
  let cancel: (() => void) | undefined;
  const wait = () => {
    cancel?.();
    cancel = undefined;
  };
  return {
    get model() {
      return current?.model;
    },
    /** The first model is built at once. A change waits until the player stops clicking. */
    show(key: string, build: () => T | undefined) {
      wait();
      if (current?.key === key) return;
      const replace = () => {
        cancel = undefined;
        const old = current;
        const model = build();
        if (!model) return;
        current = { key, model };
        old?.model.drop();
      };
      if (current) cancel = later(replace);
      else replace();
    },
    clear() {
      wait();
      const old = current;
      current = undefined;
      old?.model.drop();
    },
  };
}
