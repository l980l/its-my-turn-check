const TRAIT_SVG = {
  shockwave: '<path d="M32 5l5 18 18 5-18 5-5 18-5-18-18-5 18-5z"/><circle cx="32" cy="28" r="8"/>',
  diagonalBurst:
    '<path d="M12 48L48 12M17 20l-5-8M25 17l-2-10M44 52l8 5M47 44l10 2"/><path d="M32 22l4 6 7 1-5 5 1 7-7-3-7 3 1-7-5-5 7-1z"/>',
  longStride:
    '<path d="M7 32h50M7 32l10-10M7 32l10 10M57 32L47 22M57 32L47 42"/><path d="M22 21h20M22 43h20" opacity=".45"/>',
  royalStep:
    '<path d="M13 47h38M17 47l4-24 11 10 11-10 4 24zM18 18l7 8 7-14 7 14 7-8"/><circle cx="18" cy="18" r="2"/><circle cx="32" cy="10" r="2"/><circle cx="46" cy="18" r="2"/>',
  magnet:
    '<path d="M17 16v15a15 15 0 0030 0V16M17 16h9v11M47 16h-9v11"/><path d="M17 12h9M38 12h9"/><path d="M32 39l5-6M32 39l-5-6"/>',
  chainSpark: '<path d="M35 5L15 34h15l-2 20 21-31H34z"/><path d="M10 48h10M44 48h10" opacity=".5"/>',
  echoBlade: '<path d="M8 32h38M35 17l15 15-15 15M14 21h19M14 43h19"/><circle cx="10" cy="32" r="3"/>',
  fork: '<path d="M18 48V30a14 14 0 0128 0v18M18 48h11M35 48h11M25 18l7-11 7 11"/><circle cx="18" cy="30" r="3"/><circle cx="46" cy="30" r="3"/>',
  astralCrown:
    '<circle cx="32" cy="32" r="4"/><circle cx="32" cy="32" r="22" stroke-dasharray="9 8.3"/><path d="M32 4v6M32 54v6M4 32h6M54 32h6"/>',
  echoMonarch:
    '<path d="M10 32L46 11a42 42 0 010 42z"/><path d="M10 32h40M10 32l38-11M10 32l38 11" opacity=".5"/><circle cx="10" cy="32" r="3"/>',
  circuitSovereign:
    '<path d="M32 18v28M18 32h28"/><circle cx="32" cy="10" r="3"/><circle cx="32" cy="54" r="3"/><circle cx="10" cy="32" r="3"/><circle cx="54" cy="32" r="3"/><path d="M13 13l6 6M51 13l-6 6M13 51l6-6M51 51l-6-6"/>',
  crossCheck:
    '<path d="M32 7v50M7 32h50"/><path d="M32 15l-5 6M32 15l5 6M32 49l-5-6M32 49l5-6M15 32l6-5M15 32l6 5M49 32l-6-5M49 32l-6 5"/>',
  slipstream:
    '<path d="M7 22c8-12 16 12 24 0s16 12 26 0M7 36c8-12 16 12 24 0s16 12 26 0"/><path d="M45 15l12 7-12 7"/>',
  tether:
    '<circle cx="13" cy="32" r="6"/><circle cx="51" cy="32" r="6"/><path d="M19 32h26M28 24l4 8-4 8M36 24l4 8-4 8"/>',
  pincer:
    '<path d="M12 52L44 20M52 52L20 20"/><path d="M40 16l8-4-4 8M24 16l-8-4 4 8"/><circle cx="32" cy="36" r="4"/>',
  rally: '<circle cx="20" cy="40" r="6"/><circle cx="44" cy="40" r="6"/><path d="M8 20h48M46 12l10 8-10 8"/>',
  join: '<circle cx="46" cy="32" r="7"/><path d="M8 32h24M24 24l8 8-8 8" /><path d="M38 20a14 14 0 010 24" opacity=".5"/>',
  resonance:
    '<circle cx="32" cy="32" r="6"/><circle cx="32" cy="32" r="15" opacity=".7"/><circle cx="32" cy="32" r="24" opacity=".4"/>',
  pin: '<circle cx="10" cy="54" r="5"/><circle cx="54" cy="10" r="5"/><path d="M14 50l36-36" opacity=".5"/><path d="M25 25l14 14M39 25L25 39"/>',
  guard: '<path d="M32 7l20 8v15c0 13-9 22-20 27-11-5-20-14-20-27V15z"/><path d="M23 32l7 7 12-14"/>',
  castling: '<path d="M10 22h40M42 14l8 8-8 8M54 42H14M22 34l-8 8 8 8"/>',
  relay:
    '<path d="M8 44c10-2 16-12 22-22"/><path d="M24 18l7 3-2 7"/><path d="M34 46c10-2 16-12 22-22"/><path d="M50 20l7 3-2 7"/>',
};

export function traitIcon(id) {
  const body = TRAIT_SVG[id] || TRAIT_SVG.shockwave;
  return `<svg class="trait-svg-icon" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${
    body
  }</svg>`;
}
