import { lantern } from './trimmings.js'
// Small ink marks on the crew sheet. Keeping this renderer separate lets
// the progression views run without importing or initializing the engine.
export const ferrySheet = () => globalThis.document?.body?.classList?.contains?.('ferry-ui')
const glyphs = {
  engraving: '<path fill="#edaf51" d="M3 2L12 5 21 2V18L12 22 3 18Z"/><path fill="#254850" d="M5 5L12 8 19 5V16L12 20 5 16Z"/><path fill="#ffe5a1" d="M6 8L11 12 12 9 13 12 18 8 16 14 12 17 8 14Z"/>',
  heal: '<path fill="#1f6056" d="M8 2H16V8H22V16H16V22H8V16H2V8H8Z"/><path fill="#80ac91" d="M9 3H15L10 5 9 10 3 12V9H9Z"/>',
  heart: '<path fill="#af462e" d="M12 22C7 17 2 14 2 8C2 2 10 2 12 7C15 2 22 2 22 8Q22 14 12 22Z"/><path fill="#ec9663" d="M5 10Q4 5 10 6Z"/>',
  move: '<path d="M3 15L13 4 21 4 16 11 13 12 14 14 10 18 3 20 8 13Z"/><path fill="#fff2cf" d="M7 17L18 6 13 14Z"/>',
  attack: '<path d="M20 3L18 11 10 17 7 14 14 5Z"/><path fill="#d67638" d="M5 11L14 20 9 19 7 22 3 18 6 15Z"/><path fill="#ffdf90" d="M9 14L18 5 14 11Z"/>',
  range: '<path fill="none" stroke="#a4442e" stroke-width="2" d="M12 3A9 9 0 1 0 12 21A9 9 0 0 0 12 3M12 0V6M12 18V24M0 12H6M18 12H24"/><path d="M12 7L16 12 12 17 8 12Z"/>',
  star: '<path d="M12 1L14 8 23 6 17 13 21 19 14 17 12 23 10 17 3 19 7 13 1 6 10 8Z"/><path fill="#ffce74" d="M12 6L15 12 12 18 9 12Z"/>',
  passive: '<path d="M0 12Q12 -2 24 12Q12 26 0 12Z"/><path fill="#ffda80" d="M12 5L17 12 12 19 7 12Z"/><path d="M12 7L14 12 12 17 10 12Z"/>',
  copies: '<path fill="#af452e" d="M1 5L13 2 16 18 4 21Z"/><path d="M10 2L23 4 20 22 7 20Z"/><path fill="#ffdb90" d="M16 5L19 12 15 18 12 11Z"/>',
  'exact-arrow': '<path d="M1 11L14 9 11 3 23 12 11 21 14 15 1 13Z"/>',
  'exact-shield': '<path d="M2 6L12 1 22 6Q22 17 12 23Q2 17 2 6Z"/><path fill="#ffda80" d="M12 5L19 8Q18 14 12 19Z"/>',
  'exact-research-stamp': '<path d="M12 0L22 12 12 24 2 12Z"/><path fill="#f3b356" d="M12 3L13 10 19 12 13 14 12 21 11 14 5 12 11 10Z"/>',
  'exact-research-empty': '<path stroke="#a0805a" stroke-width="1.5" fill="none" d="M12 2L21 12 12 22 3 12Z"/>',
  'exact-gift': '<path fill="#ad4532" d="M2 7H22V20H2Z"/><path d="M1 6H23V10H1Z"/><path fill="#e69f47" d="M10 6Q3 8 5 2Q10 1 12 6Q17 0 20 3Q21 7 14 6V20H10Z"/>',
  gold: '<path fill="#8a4a24" d="M12 1L20 4 23 12 20 20 12 23 4 20 1 12 4 4Z"/><path fill="#f3b84f" d="M12 3L18 5 21 12 18 18 12 21 6 18 3 12 6 5Z"/><path fill="#ffe6a0" d="M12 3L18 5 6 18 3 12 6 5Z" opacity=".7"/><path fill="#8a4a24" d="M8 7L12 5 16 7V9H13V15H16V17H8V15H11V9H8Z"/>',
  win: '<path d="M1 3L8 10 12 2 16 10 23 3 20 18 12 21 4 18Z"/><path fill="#ffda80" d="M12 9L15 14 12 18 9 14Z"/>',
  loss: '<path fill="#a4442e" d="M5 2H7V22H5ZM8 2Q14 2 21 6L16 9 20 14 8 12Z"/>'
}
export const insignia = key =>
  `<svg viewBox="0 0 24 24" class="fc-glyph" fill="#1d5253" aria-hidden="true">${glyphs[key] || glyphs.star}</svg>`

export function levelFrameHint(level) {
  if (!ferrySheet() || (level !== 1 && level !== 2)) return ''
  const text = level === 1 ? 'Level 2 unlocks a gold frame.' : 'Gold frame unlocked at level 2.'
  return `<div class="fc-frame-note" data-user-text>${insignia('engraving')}${text}</div>`
}

// The harbor stays behind the actual playable card. The two halves of the
// brass arch leave its name, cost and rarity seal clear at every card size.
export function inspectionHarbor() {
  const lights = [0, 1].map(i => {
    const x = i ? 321 : 79
    return `<g transform="translate(${x} 35)"><g class="fd-lamp fd-lamp-${i}">
      <path stroke="#f8bf67" stroke-width="1.3" d="M0 0V34"/>
      ${lantern(0,42,i)}
    </g></g>`
  }).join('')
  return `<svg class="fd-harbor" aria-hidden="true" focusable="false" viewBox="0 0 400 312" preserveAspectRatio="none">
    <path fill="var(--fd-sky)" d="M0 0H400V312H0Z"/>
    <path fill="var(--fd-mist)" d="M0 92Q68 86 104 104L400 110V312H0Z"/>
    <path fill="#fff2ba" opacity=".32" class="fd-cloud" d="M-40 111Q23 112 44 106L111 113ZM270 95L324 91Q348 83 390 91L445 95ZM294 138Q317 137 329 131L372 134Z"/>
    <circle cx="200" cy="144" r="118" fill="#ffe8a8" opacity=".28"/>
    <circle cx="200" cy="144" r="108" fill="#ffdfa2"/>
    <path fill="var(--fd-range)" d="M0 122L31 114 57 134 71 128 114 156 202 163 290 143 307 134 321 139 362 105 377 117 400 106V240H0Z"/>
    <path fill="var(--fd-bay)" d="M0 186L46 184 95 188 224 181 400 188V312H0Z"/>
    <path fill="var(--fd-ink)" opacity=".58" d="M0 133L54 152 69 169 105 177 112 191 0 201ZM400 137L375 140 331 170 322 171 308 181 276 189 400 195Z"/>
    <path fill="#ffedb1" opacity=".55" class="fd-wave" d="M24 209L139 202 74 211ZM54 231L126 219 117 225ZM248 202L287 196 358 203ZM268 212L383 222 314 223ZM253 225L356 245 267 236ZM107 259L135 248 154 250Z"/>
    <path fill="var(--fd-ink)" d="M0 152L26 159 57 205 112 240 254 270 318 247 355 219 368 185 400 157V312H0Z"/>
    <path fill="var(--fd-ink)" d="M30 198L36 138 47 135 52 195ZM24 138L42 117 57 138ZM337 233L345 161 355 161 362 233ZM331 162L350 140 370 162Z"/>
    <path fill="#ffd979" class="fd-window" d="M38 144H41V151H38ZM44 144H47V151H44ZM347 167H352V178H347ZM349 186H353V195H349Z"/>
    <path fill="#152f35" d="M0 239L54 256 94 282 207 293 307 278 358 251 400 243V312H0Z"/>
    <g fill="none" stroke="#ffe7a3" opacity=".75">
      <circle cx="200" cy="146" r="136"/>
      <circle cx="200" cy="146" r="141" stroke-dasharray="1 8"/>
      <path d="M0 197L69 196M334 196L400 197"/>
    </g>
    <g fill="#ffe6a0"><path d="M59 134L61 144 68 146 61 148 59 158 57 148 50 146 57 144ZM341 134L343 144 350 146 343 148 341 158 339 148 332 146 339 144Z"/></g>
    <path fill="#132e36" d="M0 0H400V17Q339 56 200 23Q49 54 0 17Z"/>
    <path fill="#245059" stroke="#e2a458" stroke-width="1.8" d="M-2 10Q63 49 200 14Q337 49 402 10L402 1Q335 29 200 4Q65 29 -2 1Z"/>
    <path stroke="#ffd986" fill="none" d="M0 19Q66 50 200 20Q334 50 400 19"/>
    ${lights}
    <g fill="#efd088"><path d="M0 286Q100 309 200 293Q300 309 400 286V290Q300 313 200 297Q100 313 0 290Z"/><path d="M28 288L34 294 27 298 21 291ZM373 288L379 291 373 298 366 294Z"/></g>
  </svg>`
}

// Pressed ink evolution seals. Each branch keeps its authored effect mapping.
export function evolutionPrint(choice, kinds, side) {
  const kind = ({'sig_patch_up.1.a':'heal','sig_patch_up.1.b':'cleanse','wisp.1.a':'portal','wisp.1.b':'cleanse'})[choice.id] || kinds[0]
  const cut = {
    cleanse:'<path d="M5 11L10 16 19 5 21 8 10 21 3 14Z"/><path fill="#ffde91" d="M4 2L6 5 10 6 6 7 4 10 3 7 0 6 3 5Z"/>',
    chill:'<path stroke="#fff0ba" stroke-width="2" d="M12 1V23M2 6L22 18M22 6L2 18M8 4L12 8 16 4M8 20L12 16 16 20"/>',
    link:'<path fill="none" stroke="#fff0ba" stroke-width="3" d="M10 8L15 3Q23 1 21 9L16 14M14 16L9 21Q1 23 3 15L8 10M7 17L17 7"/>',
    spores:'<circle cx="7" cy="10" r="4"/><circle cx="15" cy="17" r="5"/><circle cx="18" cy="6" r="3"/>',
    build:'<path d="M3 3H7V7H10V3H14V7H17V3H21V11H18V19H20V22H4V19H6V11H3Z"/>',
    portal:'<path fill="none" stroke="#fff0ba" stroke-width="2.5" d="M12 2C0 2 0 22 12 22S24 2 12 2ZM12 7C7 7 7 17 12 17S17 7 12 7Z"/>',
    delay:'<path d="M4 2H20L14 12 20 22H4L10 12Z"/>',
    power:'<path d="M12 1H21L14 9H19L5 23 10 13H4Z"/>'
  }
  const stamp = {heal:'heal',guard:'exact-shield',move:'move','split-move':'move',damage:'attack',retaliate:'attack',mark:'range',zone:'range',push:'exact-arrow',pull:'exact-arrow',royal:'win'}
  const shape = cut[kind] || glyphs[stamp[kind] || 'star']
  const key=String(choice.id).replace(/[^a-z0-9_.-]/gi,'')
  return `<svg class="fd-print" viewBox="0 0 128 44" role="presentation" aria-hidden="true" data-evo-branch="${key}" data-evo-art="${kind}">
    <path fill="${side?'#8d402f':'#214a50'}" d="M0 3L64 0 128 3 122 22 128 41 64 44 0 41 6 22Z"/>
    <path fill="#ecba71" d="M12 23L22 18 20 21 46 21V23L20 24 22 27ZM116 23L106 18 108 21 82 21V23L108 24 106 27Z"/>
    <path stroke="#e5ad61" fill="none" d="M5 5Q64 2 123 5M5 39Q64 42 123 39"/>
    <circle cx="64" cy="22" r="20" fill="#122f34" stroke="#eebc77"/>
    <circle cx="64" cy="22" r="17" fill="${cut[kind]?'#244f51':'#ffda90'}"/>
    <g transform="translate(50 8) scale(1.15)" fill="${cut[kind]?'#fff0ba':'#1e4147'}">${shape}</g>
  </svg>`
}
