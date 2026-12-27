// The wax seal over the square while something waits there. What it is stays untold.
const twig = Array.from({ length: 6 }, (_, i) => {
  const angle = 100 + i * 24, // from beside the foot of the mark up to its head
    a = (angle * Math.PI) / 180,
    x = 21.5 * Math.cos(a),
    y = 21.5 * Math.sin(a);
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.4" ry="1.9" transform="rotate(${angle + 68} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
}).join('');
const mark = '<path d="M-5.4-18Q0-21 5.4-18L2.8 5Q0 7.2-2.8 5Z"/><path d="M0 8.6 4.9 13.6 0 18.6-4.9 13.6Z"/>';
const wax =
  'M31 2c7-1 9 3 15 5s11 5 13 12-1 10 1 16-1 13-8 17-9 9-17 9-11-4-18-6S5 47 4 39s2-10 2-16S9 11 16 8 25 3 31 2Z';

export const seal = () =>
  `<svg class="seal" viewBox="0 0 64 80" aria-hidden="true"><defs>
<radialGradient id="seal-wax" cx=".36" cy=".26" r=".82"><stop offset="0" stop-color="#ff6b4d"/><stop offset=".42" stop-color="#c4221a"/><stop offset="1" stop-color="#5c0a0c"/></radialGradient>
<linearGradient id="seal-gold" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f3b94f"/><stop offset="1" stop-color="#a8651d"/></linearGradient>
<linearGradient id="seal-strip" x2="0" y2="1"><stop offset=".3" stop-color="#b98a4c"/><stop offset=".6" stop-color="#ffeec6"/><stop offset="1" stop-color="#dcb476"/></linearGradient>
<linearGradient id="seal-glint"><stop offset="0" stop-color="#fff0"/><stop offset=".5" stop-color="#fff2d0b0"/><stop offset="1" stop-color="#fff0"/></linearGradient>
<clipPath id="seal-edge"><path d="${wax}"/></clipPath></defs>
<g fill="url(#seal-strip)" stroke="#3a1a08" stroke-width="1.8" stroke-linejoin="round"><path d="M20 46 32 50 25 78 19 72 11 75Z"/><path d="M44 46 32 50 39 78 45 72 53 75Z"/></g>
<path d="${wax}" fill="url(#seal-wax)" stroke="#3d0607" stroke-width="2"/>
<circle cx="32" cy="32" r="25.4" fill="none" stroke="url(#seal-gold)" stroke-width="1.8"/>
<circle cx="32" cy="32" r="24" fill="#8f1614"/>
<g transform="translate(32 32)"><g fill="url(#seal-gold)">${twig}<g transform="scale(-1 1)">${twig}</g></g>
<g fill="#4d090a" transform="translate(1 1.5)">${mark}</g><g fill="#ffe7b0">${mark}</g></g>
<path d="M12 18q5-8 14-10.5" fill="none" stroke="#ffc6b2" stroke-width="2.4" stroke-linecap="round"/>
<g clip-path="url(#seal-edge)"><path class="glint" d="M-26-6H-8L-22 70H-40Z" fill="url(#seal-glint)"/></g></svg>`;
