// One line, once, the first time something the lessons never covered appears.
// The oldest unseen idea wins, so a busy board never explains two at once.
const any=(E,s,test)=>E.alive(s).find(u=>!u.isGeneral&&test(u))
const crew=(E,u)=>E.CH[u.characterId].name
const TIPS=[
 ['frozen',(E,s)=>any(E,s,u=>E.frozen(s,u)),(E,u)=>`${crew(E,u)} is Frozen and can’t Move or Attack. Thaw your own crew for 1 energy.`],
 ['chill',(E,s)=>any(E,s,u=>u.chill>0),(E,u)=>`${crew(E,u)} has Chill. At 3, crew freeze.`],
 ['root',(E,s)=>any(E,s,u=>E.rooted(s,u)),(E,u)=>`${crew(E,u)} is Rooted and can’t walk, but can still Attack.`],
 ['spores',(E,s)=>any(E,s,u=>u.spores>0),(E,u)=>`${crew(E,u)} has Spores. The Bloom spends them for stronger effects. Purge removes them.`],
 ['mark',(E,s)=>any(E,s,u=>u.mark),(E,u)=>`${crew(E,u)} is Marked. Some cards, like Overload, hit Marked crew harder.`],
 ['acorns',(E,s)=>['S','N'].find(t=>s.family?.bramblefolk?.[t]?.acorns>0),()=>'Bramblefolk store Acorns, then spend them to strengthen their orders.'],
 ['building',(E,s)=>E.structures(s)[0],()=>'Buildings start working on their owner’s next turn. Hold one to read what it does.']
]
export function firstTip(E,s,seen){
 for(const [key,find,text] of TIPS){
  if(seen.includes('tip:'+key))continue
  const found=find(E,s)
  if(found)return {key:'tip:'+key,text:text(E,found)}
 }
 return null
}
