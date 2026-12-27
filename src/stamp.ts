interface Look {
  sub?: string;
  kind?: 'crowd' | 'last';
  seconds?: number;
  calm?: boolean;
}
// Worn edges and missing ink, drawn once. The animation moves the finished picture.
export const ink =
  '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="stamp-ink" x="-5%" y="-10%" width="110%" height="120%">' +
  '<feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="7" result="n"/>' +
  '<feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
  '<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="3"/>' +
  '<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 7.1"/>' +
  '<feComposite in="d" operator="in"/></filter></svg>';

let current: HTMLElement | undefined;
let free = 0;
/** Strikes a word onto the picture for a moment. A second one waits until the first has gone. */
export function stamp(world: HTMLElement, text: string, { sub = '', kind, seconds = 1.2, calm = false }: Look = {}) {
  const wait = current?.isConnected ? Math.max(0, free - performance.now()) : 0,
    ms = seconds * 1000;
  free = performance.now() + wait + ms;
  const el = (current = document.createElement('div'));
  el.className = 'stamp ' + (kind ?? '');
  // The line of the turn already says it for screen readers.
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ink + '<div>' + text + (sub && '<small>' + sub + '</small>') + '</div>';
  el.style.opacity = '0';
  world.append(el);
  const at = (scale: number, turn = -4) => `translate(-50%, -50%) rotate(${turn}deg) scale(${scale})`;
  const steps: Keyframe[] = calm
    ? [0, 1].map(() => ({ opacity: 1, transform: at(1) }))
    : [
        { opacity: 0, transform: at(2.7, -11), easing: 'cubic-bezier(.6,0,1,.6)' },
        { opacity: 1, transform: at(0.93), offset: 130 / ms },
        { opacity: 1, transform: at(1.04), offset: 200 / ms },
        { opacity: 1, transform: at(1), offset: 270 / ms },
        { opacity: 1, transform: at(1.02), offset: 1 - 260 / ms, easing: 'ease-in' },
        { opacity: 0, transform: at(1.07) },
      ];
  el.animate(steps, { duration: ms, delay: wait }).onfinish = () => el.remove();
}
