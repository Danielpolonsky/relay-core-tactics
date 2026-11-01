import {robot} from './art.js';

// A quiet home base, drawn with the same flat colour and ink as RELAY's crew.
// The actual game portraits are reused unchanged so the neighbours belong here.
export function homeGarden(){return `<svg class="home-garden-art" viewBox="0 0 1200 900" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
 <rect width="1200" height="900" fill="#193b45"/>
 <path d="M0 475c165-44 267-34 403-8 134-53 288-44 421-6 143-29 254-30 376 1v438H0Z" fill="#294c4d"/>
 <path d="M0 553c189-32 329-9 469 12 191-35 374-29 731 11v324H0Z" fill="#24484a"/>

 <!-- A low fence and broad shrubs frame the little yard. -->
 <g fill="#405c53" stroke="#273f43" stroke-width="3" stroke-linejoin="round">
  <path d="M281 507v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63m14 0v-63l20-10 20 10v63"/>
  <path d="M272 465h596v12H272Zm0 35h596v12H272Z" fill="#567367"/>
 </g>
 <path d="M58 552c-17-43 10-80 50-78 5-48 78-58 99-10 44-9 77 28 63 65 23-7 47 8 50 27Z" fill="#386456" stroke="#273f43" stroke-width="3"/>
 <path d="M885 558c-16-34 0-67 34-68-6-42 58-66 84-24 43-15 88 16 77 53 36-3 63 21 63 42Z" fill="#365e53" stroke="#273f43" stroke-width="3"/>

 <!-- The workshop is a small shed, with one welcoming window and an open door. -->
 <ellipse cx="536" cy="539" rx="137" ry="19" fill="#173a3f" opacity=".5"/>
 <g stroke="#273f43" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M437 346h200v182H437Z" fill="#72928a"/>
  <path d="M437 346h18v182h-18Z" fill="#9bb0a0"/>
  <path d="M624 346h13v182h-13Z" fill="#54766e"/>
  <path d="m418 348 119-61 119 61v12H418Z" fill="#294f55"/>
  <path d="m418 348 119-61 119 61Z" fill="#527b78"/>
  <path d="M424 351h226v10H424Z" fill="#a0b19b"/>
  <path d="M471 388h62v65h-62Z" fill="#e5b76e"/>
  <path d="M477 394h50v53h-50Z" fill="#f6df9c" stroke-width="2"/>
  <path d="M502 394v53M477 422h50" stroke="#889078" stroke-width="3"/>
  <path d="M466 455h72v9h-72Z" fill="#a6ac8d"/>
  <path d="M560 387h46v141h-46Z" fill="#29474a"/>
  <path d="M566 393h34v132h-34Z" fill="#4d6156" stroke-width="2"/>
  <path d="m566 393 26 9v124l-26-1Z" fill="#8e9778"/>
  <circle cx="585" cy="463" r="2" fill="#ead296" stroke="none"/>
  <path d="M431 529h212v10H431Z" fill="#a5aa8d"/>
 </g>
 <path d="m477 449-29 79h103l-24-79Z" fill="#f3d390" opacity=".08"/>

 <!-- Six warm bulbs, with plenty of still sky above the scene. -->
 <path d="M353 286q247 79 488 0" stroke="#273f43" stroke-width="3" stroke-linecap="round"/>
 <g fill="#f0d18b" stroke="#273f43" stroke-width="2">
  <path d="M381 295v8"/><ellipse cx="381" cy="308" rx="4.5" ry="6"/>
  <path d="M463 313v8"/><ellipse cx="463" cy="326" rx="4.5" ry="6"/>
  <path d="M548 323v8"/><ellipse cx="548" cy="336" rx="4.5" ry="6"/>
  <path d="M637 323v8"/><ellipse cx="637" cy="336" rx="4.5" ry="6"/>
  <path d="M724 313v8"/><ellipse cx="724" cy="326" rx="4.5" ry="6"/>
  <path d="M810 295v8"/><ellipse cx="810" cy="308" rx="4.5" ry="6"/>
 </g>

 <!-- A garden table, a tiny core lantern, and a couple of pots. -->
 <ellipse cx="698" cy="556" rx="96" ry="13" fill="#173a3f" opacity=".5"/>
 <g stroke="#273f43" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M635 499h120v13H635Z" fill="#b3a281"/>
  <path d="M645 512v39h10v-39m80 0v39h10v-39" fill="#8d8c72"/>
  <path d="M650 536h90" stroke="#727a65" stroke-width="6"/>
  <path d="m686 491 4 9h27l4-9Z" fill="#8d9073"/>
  <path d="M693 489v-26q10-15 20 0v26Z" fill="#bca77b"/>
  <path d="m703 463 9 6v13l-9 6-9-6v-13Z" fill="#f3d892" stroke-width="2"/>
  <path d="m703 463 9 6-9 7-9-7Z" fill="#fff0b9" stroke="none"/>
  <path d="M696 459q7-12 14 0" fill="none" stroke="#c7b081" stroke-width="2"/>
  <path d="m613 520 4 20h19l4-20Z" fill="#aa8e82"/>
  <path d="M626 519v-18" stroke="#527c5c"/>
  <path d="M626 511q-17 1-17-12 16-3 17 12Zm0-6q0-15 15-15 3 13-15 15Z" fill="#86a777"/>
  <path d="m438 527 4 18h18l4-18Z" fill="#8e8192"/>
  <path d="M451 527v-16m0 9q-16 0-14-12 12-2 14 12Zm0-5q0-14 13-14 2 11-13 14Z" fill="#7ca886"/>
 </g>
 <ellipse cx="703" cy="481" rx="28" ry="24" fill="#f3d892" opacity=".055"/>

 <!-- Familiar neighbours use their real game art, without redrawing their style. -->
 <g transform="translate(465 483)">${robot('patch','S',86)}</g>
 <g transform="translate(641 505)">${robot('mycel','S',76)}</g>
 <g transform="translate(731 506)">${robot('pip','S',80)}</g>

 <!-- A quiet foreground leaves the menu its own space. -->
 <path d="M0 673c245-24 380-18 583-3 232-27 409-15 617 8v222H0Z" fill="#214348"/>
 <path d="M0 620c34-41 91-35 109 10 39-11 75 11 75 46H0Zm1200 1c-33-40-90-34-108 11-39-11-75 11-75 46h183Z" fill="#2d524d"/>
 </svg>`;}
