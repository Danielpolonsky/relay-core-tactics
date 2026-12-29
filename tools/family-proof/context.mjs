import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

export const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex')
export const copy=x=>JSON.parse(JSON.stringify(x))
export const pos=(q,r)=>({q,r})
export async function context(candidate) {
 const root=resolve(candidate), load=p=>import(pathToFileURL(resolve(root,p)))
 const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'))
 const content=read('dist/content.json'),design=read('dist/campaign/catalog.private.json')
 const evidence=read('server/progression-evidence.json')
 const E=await load('dist/engine.js')
 const {getRarity}=await load('dist/rarity.js')
 const {legacyContent}=await load('dist/family/catalog.js')
 const {familyCatalog}=await load('dist/progression/family-economy.js')
 const {compileRelease,compileStagingCatalog}=await load('dist/progression/release.js')
 const {composeMatch}=await load('dist/progression/match.js')
 const {verifyProgressionCases}=await load('tools/verify-progression-cases.mjs')
 const {rows,rules}=design
 const rarities=Object.fromEntries(rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))
 const input={content,rows,rules,rarities,evidence}
 const base=compileRelease({...input,content:legacyContent(content)})
 assert.equal(base.releaseChecked,true)
 assert.equal(content.familyVersion,1)
 const catalog=familyCatalog({base,content})
 assert.equal(catalog.releaseChecked,false)
 E.configure(content)
 return {root,load,read,E,input,base,catalog,content,design,composeMatch,compileRelease,compileStagingCatalog,verifyProgressionCases}
}

const formations={
 robots:['patch','bastion','loom','spark','relay'],
 aliens:['mycel','gulper','prism','leech','oracle'],
 squirrels:['hazel','oak','pip','tuck','scout'],
 frost:['glaze','permafrost','flurry','sleet','icicle']
}
export function deck(E,faction,first,order){
 const ids=formations[faction]
 const characters=first?[first,...ids.filter(x=>x!==first)].slice(0,4):ids.slice(0,4)
 const generalId=E.C.generals.find(g=>g.faction===faction).id
 const d=E.completeDeck({characters,generalId,commonCards:order?[order]:[]})
 E.validateDeck(d,{size:4})
 return d
}
export function hand(s,id,team='S'){
 const p=s.players[team], k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===id)
 assert.ok(k,'Undealt '+id)
 if(!p.hand.includes(k)){
  const i=p.drawPile.indexOf(k)
  assert.ok(i>=0,'Missing '+id)
  ;[p.hand[0],p.drawPile[i]]=[k,p.hand[0]]
 }
 return k
}
export function snapshot(ctx,south,north,row,level,choice){
 const {catalog,composeMatch}=ctx
 const profile={items:{},generals:{}}
 const grant=(id,n,ids=[])=>{
  const bag=catalog.byId[id].kind==='general'?profile.generals:profile.items
  bag[id]={level:n,unlockedEvolutions:ids}
 }
 if(choice)for(const g of choice.requires||[])grant(g.id,g.level)
 grant(row.id,level,choice?[choice.id]:[])
 const tr=composeMatch(catalog,{kind:'solo',south,north,allOwned:true,profiles:{S:profile}})
 const item=tr.teams.S[row.id]
 assert.deepEqual(item?.evolutions??[],choice?[choice.id]:[])
 if(choice)assert.ok(Object.hasOwn(item.hooks,choice.hook),'Missing equipped hook '+choice.id)
 return tr
}
export function replay(E,s,commands){
 assert.ok(commands.length)
 const initial=JSON.stringify(s)
 let a=s,b=copy(s)
 assert.equal(E.invariants(a),true)
 assert.equal(E.compatibleContent(a),true)
 for(const cmd of commands){
  const saved=JSON.stringify(a),wire=JSON.stringify(cmd)
  const next=E.apply(a,cmd)
  assert.equal(JSON.stringify(a),saved)
  assert.equal(JSON.stringify(cmd),wire)
  a=next
  b=E.apply(copy(b),copy(cmd))
  assert.equal(E.invariants(a),true)
  assert.equal(E.invariants(b),true)
  assert.notEqual(a.nextCommandSequence,JSON.parse(saved).nextCommandSequence)
  assert.deepEqual(a,b,'JSON replay differs')
 }
 assert.equal(JSON.stringify(s),initial)
 return a
}
