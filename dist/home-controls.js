// Home controls share the garden's flat paint, warm paper and rounded ink.
// Keep each silhouette broad enough to read on the small workshop signs.
const drawings={
 battle:`<path d="M24 5 40 11v13c0 9-8 16-16 19C16 40 8 33 8 24V11Z" fill="#e7bc74"/><path d="m24 12 8 3v10c0 5-4 10-8 12-4-2-8-7-8-12V15Z" fill="#f6dfa0"/><path d="m26 14-8 12h7l-3 9 10-14h-8Z" fill="#547c70"/>`,
 friends:`<path d="M5 40v-7c0-5 5-9 11-9s11 4 11 9v7Z" fill="#78a597"/><path d="M23 40v-7c0-5 4-9 10-9s10 4 10 9v7Z" fill="#e7bc74"/><path d="M10 13a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0Z" fill="#b9c4a8"/><path d="M27 14a7 7 0 0 1 14 0v5a7 7 0 0 1-14 0Z" fill="#f6dfa0"/><path d="M15 17h4m13 0h4M12 32v8m26-8v8"/>`,
 learn:`<path d="M24 15c-7-5-13-6-19-4v27c7-2 13-1 19 3 6-4 12-5 19-3V11c-6-2-12-1-19 4Z" fill="#f2dfae"/><path d="M24 15v26M11 19l7 2m-7 6 7 2m12-8 7-2m-7 10 7-2"/><path d="M24 15V8m0 4c-6 0-9-3-8-7 6-1 9 2 8 7Zm0-2c0-5 3-8 8-7 1 5-3 8-8 7Z" fill="#82a579"/>`,
 custom:`<path d="m15 29 14-14c-2-5 0-11 5-12l-1 8 5 4 7-3c0 7-5 11-11 10L21 36Z" fill="#9fb4a2"/><path d="m7 35 9-9 9 9-9 9a6 6 0 0 1-9-9Z" fill="#e7bc74"/><path d="m12 37 6-6" stroke="#f5dfa5"/>`,
 deck:`<path d="m9 10 22-3 5 31-22 3Z" fill="#b3997c"/><rect x="13" y="7" width="27" height="35" rx="4" fill="#f0d899"/><rect x="18" y="12" width="17" height="25" rx="2" fill="#6d9584"/><path d="M26 31V20m0 7c-6 0-8-3-7-7 5 0 8 2 7 7Zm0-4c0-5 3-8 7-7 0 5-2 8-7 7Z" fill="#e9d6a4" stroke-width="2"/>`,
 arena:`<path d="M13 42h25v-6H13Z" fill="#a8aa8b"/><path d="M20 36V6" stroke-width="4"/><path d="M21 7h20l-5 8 5 8H21Z" fill="#e7bc74"/><path d="M26 12h8m-8 6h5" stroke="#f6dfa0"/><path d="M9 42h32"/>`,
 factions:`<path d="M5 14h13v26l-6.5-5L5 40Z" fill="#e7bc74"/><path d="M30 14h13v26l-6.5-5-6.5 5Z" fill="#8eaaa2"/><path d="M17 7h14v29l-7-5-7 5Z" fill="#86a777"/><path d="M3 12h15m12 0h15M15 5h18" stroke-width="3"/><path d="M24 15v8m-3-4h6" stroke="#f3dfac" stroke-width="2.6"/>`,
 info:`<circle cx="24" cy="24" r="18" fill="#f2dfae"/><circle cx="24" cy="14" r="2" fill="#547c70" stroke="none"/><path d="M21 22h4v12m-5 0h10" stroke="#547c70" stroke-width="4"/>`,
 'sound-on':`<path d="M6 18h8L26 8v32L14 30H6Z" fill="#e7bc74"/><path d="M14 18v12" stroke="#f6dfa0" stroke-width="3"/><path d="M33 17q7 7 0 14m5-21q13 14 0 28" stroke="#9fbaaa" stroke-width="3"/>`,
 'sound-off':`<path d="M6 18h8L26 8v32L14 30H6Z" fill="#b2b49a"/><path d="M14 18v12" stroke="#ede0b9" stroke-width="3"/><path d="m33 19 10 10m0-10L33 29" stroke="#e7bc74" stroke-width="4"/>`,
 help:`<path d="M9 7h28v34H9Z" fill="#f2dfae"/><path d="M9 7h5v34H9Z" fill="#aa9478"/><path d="M20 17c0-6 12-6 12 0 0 5-7 4-7 9" fill="none" stroke="#547c70" stroke-width="3.5"/><circle cx="25" cy="33" r="2" fill="#547c70" stroke="none"/>`,
 profile:`<path d="M6 41v-8c0-7 8-11 18-11s18 4 18 11v8Z" fill="#78a597"/><path d="M15 13a9 9 0 0 1 18 0v7a9 9 0 0 1-18 0Z" fill="#f2dfae"/><path d="M20 16h1m6 0h1m-9 17v8m10-8v8" stroke-width="3"/>`,
 resume:`<circle cx="24" cy="24" r="18" fill="#f2dfae"/><path d="M24 12v13l8 5" stroke="#547c70" stroke-width="3.5"/><path d="M8 11V4m0 7h7" fill="none" stroke="#78a597" stroke-width="3"/>`
};

export function homeIcon(name,size=24){
 const s=Math.max(12,Number(size)||24);
 return `<svg class="home-control-icon home-control-${name}" width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke="#273f43" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${drawings[name]||drawings.help}</svg>`;
}
