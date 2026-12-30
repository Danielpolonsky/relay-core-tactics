import test from 'node:test'
import assert from 'node:assert/strict'
import {gatehouse} from '../dist/ferry/print.js'

const side=team=>({name:'General',hp:12,max:12,shield:0,team})
const hud={
  north:side('N'),south:side('S'),round:1,paid:true,human:true,
  ability:{name:'Winter’s Grasp',energy:2},
}
const count=(svg,pattern)=>svg.match(pattern)?.length||0

// Test what actually gets painted, even in a browser with SVG filters disabled.
for(const [view,options] of Object.entries({
  ready:{},heist:{paid:false,heist:true,ability:null},
  targeting:{selected:true,slip:true,cost:2},
  confirming:{selected:true,confirm:{title:'Deploy',effect:'Here',extra:''},cost:3}
})){
  test(view+' shows exactly the spendable energy at every turn allowance',()=>{
    for(let budget=1;budget<=6;budget++)for(let energy=0;energy<=budget;energy++){
      const {dock}=gatehouse({...hud,...options,budget,energy})
      const label=view+' '+energy+'/'+budget
      assert.match(dock,new RegExp('class="f-energy-count"[^>]*>'+energy+'/'+budget+'</text>'),label)
      // At rest the number stands alone. Lanterns show what an order would use.
      if(!options.selected){assert.equal(count(dock,/f-lamp/g),0,label);continue}
      assert.equal(count(dock,/class="f-lamp /g),6,label)
      assert.equal(count(dock,/class="f-lamp (burning|marked)"/g),energy,label)
      assert.equal(count(dock,/class="f-lamp spent"/g),budget-energy,label)
      assert.equal(count(dock,/class="f-lamp sealed"/g),6-budget,label)
      assert.equal(count(dock,/fill="#fff8ba"/g),energy,label+' wicks')
      assert.equal(count(dock,/fill="#ffd3800b"/g),energy,label+' glows')
    }
  })
}
