// A beveled lightning bolt, shared by the energy counter and card costs.
// Keep the displayed resource named energy: this module changes its presentation only.
export function energyBolt(){return `<svg class="mana-emblem" viewBox="0 0 64 72" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="energy-rim" x1="14" y1="4" x2="46" y2="66" gradientUnits="userSpaceOnUse"><stop stop-color="#fff6c5"/><stop offset=".4" stop-color="#ffe49a"/><stop offset=".75" stop-color="#e6b251"/><stop offset="1" stop-color="#aa691e"/></linearGradient>
  <linearGradient id="energy-core" x1="22" y1="9" x2="42" y2="57" gradientUnits="userSpaceOnUse"><stop stop-color="#e9bf69"/><stop offset=".48" stop-color="#d6a34d"/><stop offset="1" stop-color="#b57b2d"/></linearGradient>
 </defs>
 <path d="M30 3H58L42 27H62L18 69L23 49H3Z" transform="translate(0 1.2)" fill="#71491e" stroke="#102f38" stroke-width="2.2" stroke-linejoin="round"/>
 <path d="M30 3H58L42 27H62L18 69L23 49H3Z" fill="url(#energy-rim)" stroke="#18343a" stroke-width="1.4" stroke-linejoin="round"/>
 <path d="M31.5 7H51.5L35.5 31H53L25 58.5L29 45H10Z" fill="url(#energy-core)"/>
 <path d="M30 3L31.5 7L10 45L3 49Z" fill="#fff0b5"/>
 <path d="M58 3L51.5 7L35.5 31L42 27Z" fill="#c18c36"/>
 <path d="M42 27H62L53 31H35.5Z" fill="#f8d98c"/>
 <path d="M53 31L25 58.5L18 69L62 27Z" fill="#c58f37"/>
 <path d="M29 45L23 49L18 69L25 58.5Z" fill="#f5d17a"/>
 <path d="M31.5 7H51.5M11 43L30 10" stroke="#fff7d3" stroke-width="1.2" stroke-linecap="round"/>
 </svg>`;}

export function manaCounter(current,allowance){
 const number=value=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0;
 const available=number(current),maximum=number(allowance);
 return `<b class="energy-count mana-counter${available===0?' depleted':''}" role="img" aria-label="${available} of ${maximum} energy available">${energyBolt()}<strong class="mana-current" aria-hidden="true">${available}</strong></b>`;
}
