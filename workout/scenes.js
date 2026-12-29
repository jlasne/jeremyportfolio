/* The small characters of the home page, at the gym: one scene per session, plain SVG.
   Same body, legs and glasses as buddy.js. workout.css moves them, one at a time. */
const A = '#e98f58', G = '#f3cd8c', I = '#131312', P = '#f3f2ee', N = '#1f2c4a', S = '#5d7f6b';

const legs = c => `<path d="M76 196V238M144 196V238" stroke="${c}" stroke-width="22" stroke-linecap="round"/>`;
/* the body, 136 wide, its centre on 110,150 */
const body = c => `<rect x="42" y="82" width="136" height="136" rx="38" fill="${c}"/>
  <path d="M47.5 131L38.5 128M180.5 131L189.5 128M99.5 134Q114 128 128.5 134" fill="none" stroke="${A}" stroke-width="6.75" stroke-linecap="round"/>
  <g fill="${G}" stroke="${A}" stroke-width="5.4"><circle cx="73.5" cy="142" r="27"/><circle cx="154.5" cy="142" r="27"/></g>
  <g class="sc-eye" fill="${I}"><circle cx="78.5" cy="144" r="8.1"/><circle cx="159.5" cy="144" r="8.1"/></g>`;
const arms = (c, y) => `<path d="M58 ${y}V160M162 ${y}V160" stroke="${c}" stroke-width="18" stroke-linecap="round"/>`;
const bar = y => `<path d="M-14 ${y}H234" stroke="${I}" stroke-width="9" stroke-linecap="round"/><g fill="${I}"><rect x="-4" y="${y - 38}" width="17" height="76" rx="8"/><rect x="207" y="${y - 38}" width="17" height="76" rx="8"/></g>`;
const svg = (name, inner) => `<svg class="scene sc-${name}" viewBox="-20 0 260 250" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${inner}</svg>`;

export const SCENE = {
  /* hangs from a bar and pulls */
  pull: svg('pull', `<path d="M-400 22H620" stroke="${I}" stroke-width="11"/>${arms(P, 22)}<g class="sc-m">${legs(P)}${body(P)}</g>`),
  /* pushes a barbell over its head */
  push: svg('push', `<g class="sc-m">${arms(N, 44)}${bar(44)}</g>${legs(N)}${body(N)}`),
  /* squats with the barbell on top */
  leg: svg('leg', `${legs(S)}<g class="sc-m">${body(S)}${bar(74)}</g>`),
  /* leans under a kettlebell */
  core: svg('core', `<g class="sc-m"><path d="M156 40V150" stroke="${P}" stroke-width="18" stroke-linecap="round"/><path d="M140 28a16 16 0 0 1 32 0" fill="none" stroke="${A}" stroke-width="9"/><circle cx="156" cy="42" r="21" fill="${A}"/>${legs(P)}${body(P)}</g>`),
};
