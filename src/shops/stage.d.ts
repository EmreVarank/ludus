export function theater(
  id: string,
  host: HTMLElement,
  quiet: boolean,
): { stop(): void; replay(): void } | undefined;
