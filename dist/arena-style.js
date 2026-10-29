// Scoped styles leave the home page and in-match phone board untouched.
export const ARENA_CSS=`
.modal.arena-page{width:min(900px,100%);max-width:900px;padding:28px;background:var(--paper,#fbf4e4);color:var(--ink,#273f43)}
.arena-page h2{margin:5px 0 10px;font-size:clamp(30px,6vw,48px);line-height:1.05}
.arena-page h3{font:400 22px/1.1 var(--display,'Relay Display'),sans-serif;margin:0 0 5px}
.arena-page p{line-height:1.5}
.arena-page .arena-heading{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-right:34px}
.arena-page .arena-heading>div{min-width:0;overflow-wrap:anywhere}
.arena-page .arena-crest{flex:none;display:grid;place-items:center;width:68px;height:76px;border:3px solid var(--ink-deep);border-radius:20px 20px 28px 28px;background:var(--gold-l,#fcebb6);color:var(--ink-deep);box-shadow:0 4px 0 var(--ink-deep);font:400 30px var(--display);transform:rotate(4deg)}
.arena-page .arena-intro{margin:0 0 18px;color:var(--muted)}
.arena-page .arena-progress{padding:15px 18px;background:#e8e0cc;border:2px solid #c4baa3;border-radius:14px;margin:16px 0 22px}
.arena-page .arena-progress-top{display:flex;justify-content:space-between;gap:12px;font-size:13px;font-weight:700}
.arena-page progress{display:block;appearance:none;width:100%;height:9px;margin-top:10px;border:0;border-radius:8px;overflow:hidden;background:#c8bfaa}
.arena-page progress::-webkit-progress-bar{background:#c8bfaa;border-radius:8px}.arena-page progress::-webkit-progress-value{background:var(--teal);border-radius:8px}.arena-page progress::-moz-progress-bar{background:var(--teal)}
.arena-page .arena-path{display:grid;gap:14px;position:relative;margin:0;padding:0;list-style:none}
.arena-page .arena-stop{position:relative;display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:14px;padding:16px;border:2.5px solid var(--ink-deep);border-radius:18px;background:#fffaf0;box-shadow:0 4px 0 #c5baa3}
.arena-page .arena-stop>div,.arena-page .arena-versus>div{min-width:0;overflow-wrap:anywhere}
.arena-page .arena-action{max-width:100%;white-space:normal}
.arena-page .arena-stop.ready{border-color:var(--teal-d);box-shadow:0 4px 0 var(--teal-d)}
.arena-page .arena-stop.cleared{background:#eff5e6}.arena-page .arena-stop.locked{background:#ede6d7;border-color:#a6a89a;box-shadow:none}
.arena-page .arena-node{display:grid;place-items:center;width:44px;height:44px;background:var(--ink-deep);color:var(--paper);border:2px solid var(--ink-deep);border-radius:50%;font:400 24px var(--display)}
.arena-page .cleared .arena-node{background:var(--teal-d)}.arena-page .locked .arena-node{background:#cac7b8;color:#666e64;border-color:#a6a89a}
.arena-page .arena-stop small{display:block;color:var(--muted);font-size:11px;line-height:1.4;margin-bottom:4px}
.arena-page .arena-stop p{font-size:13px;margin:6px 0}.arena-page .arena-stop .arena-action{min-height:44px;margin-top:6px;padding:6px 14px;font-size:13px}
.arena-page .arena-portrait{width:96px;height:96px;display:grid;place-items:center;background:radial-gradient(ellipse,#d9e7d2 45%,transparent 46%)}
.arena-page .arena-portrait svg{width:100%;height:100%}.arena-page .frost .arena-portrait{background:radial-gradient(ellipse,#dceff9 45%,transparent 46%)}.arena-page .aliens .arena-portrait{background:radial-gradient(ellipse,#e8dcf0 45%,transparent 46%)}
.arena-page .arena-status{font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--teal-d)}.arena-page .locked .arena-status{color:#6c7166}
.arena-page .arena-resume{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:16px 0;padding:14px 18px;background:#dceee7;border:2px solid var(--teal-d);border-radius:14px}
.arena-page .arena-resume small{display:block;margin-top:4px;color:var(--muted)}
.arena-page .arena-footer{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}.arena-page .arena-footer button{min-height:44px}
.arena-page .arena-note{font-size:12px;color:var(--muted);margin:16px 0 0}.arena-page .arena-storage{font-size:12px;color:#9a3b26;padding:10px;border:1px solid #b98d70;border-radius:8px}
.arena-page .arena-versus{display:flex;align-items:center;gap:14px;margin:20px 0;padding:16px;border-radius:16px;background:#eee6d6;border:1px solid #c9bea6}
.arena-page .arena-versus .arena-portrait{width:110px;height:110px;flex:none}.arena-page .arena-versus p{margin:6px 0;font-size:14px}
.arena-page .arena-tip{padding:14px 16px;border-left:5px solid var(--teal);border-radius:4px 12px 12px 4px;background:#e6eee2;font-size:14px;line-height:1.5;margin:18px 0}
.arena-page .arena-tip b{display:block;margin-bottom:4px}.arena-page label.arena-deck-label{display:block;font-size:11px;font-weight:700;letter-spacing:.08em;margin-bottom:8px}
.arena-page #arena-deck{width:100%;min-height:46px;max-width:100%;font-size:15px;letter-spacing:0}
.arena-page .arena-team{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 0 0}.arena-page .arena-team svg{width:64px;height:64px;min-width:0}
.arena-page .arena-deck-detail{font-size:12px;text-align:center;color:var(--muted);line-height:1.5}
.arena-page .arena-battle{width:100%;min-height:50px;margin-top:16px;font-size:19px}.arena-page .arena-reward{display:flex;align-items:center;gap:15px;padding:16px 18px;border:2px solid #b99236;background:var(--gold-l);border-radius:14px;margin:18px 0}.arena-page .arena-reward b{display:block}.arena-page .arena-reward p{font-size:13px;margin:4px 0 0}.arena-page .arena-reward>span{font-size:32px}
.arena-page .arena-result-stat{display:flex;justify-content:space-around;gap:10px;border-block:1px solid #c9bea6;padding:15px 0;margin:20px 0}.arena-page .arena-result-stat div{text-align:center;flex:1}.arena-page .arena-result-stat b{display:block;font:400 26px var(--display)}.arena-page .arena-result-stat small{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.arena-page .arena-result-portrait{display:flex;justify-content:center;margin:12px 0}.arena-page .arena-result-portrait svg{width:112px;height:112px}
.arena-page .arena-result-title{text-align:center}.arena-page .arena-result-title h2{font-size:36px}.arena-page .arena-result-title p{font-size:14px}
@media(max-width:700px){.modal.arena-page{padding:22px 16px}.arena-page .arena-heading{gap:10px}.arena-page .arena-crest{width:48px;height:58px;font-size:23px}.arena-page h2{font-size:32px}.arena-page .arena-stop{grid-template-columns:32px minmax(0,1fr) 62px;gap:9px;padding:13px 10px}.arena-page .arena-node{width:32px;height:32px;font-size:18px}.arena-page .arena-portrait{width:66px;height:76px}.arena-page h3{font-size:20px}.arena-page .arena-stop p{font-size:12px}.arena-page .arena-progress{padding:13px}.arena-page .arena-versus{gap:10px;padding:12px}.arena-page .arena-versus .arena-portrait{width:80px;height:90px}.arena-page .arena-team{gap:2px}.arena-page .arena-team svg{width:54px;height:54px}.arena-page .arena-footer>*{flex:1}.arena-page .arena-footer{gap:8px}.arena-page .arena-footer button{font-size:13px;padding:8px 10px}.arena-page .arena-result-title h2{font-size:30px}}
`;
