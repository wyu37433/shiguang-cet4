import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {schedule} from './src/review.mjs'

const load=name=>JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const grammar=load('grammar'),reading=load('reading'),lexicon=load('lexicon')
const words=new Set(),ids=new Set()
function verify(s){
 for(const [token] of s.matchAll(/(?:[A-Za-z]\.){2,}|[A-Za-z]+(?:[’'‐‑-][A-Za-z]+)*/g)){
  const k=token.toLowerCase().replace(/’/g,"'").replace(/[‐‑]/g,'-').replace(/\.$/,'')
  assert.ok(lexicon[k]?.cn&&lexicon[k]?.lemma,'Missing entry for '+k)
  words.add(k)
 }
}
function item(q){
 assert.ok(q.id&&!ids.has(q.id))
 ids.add(q.id)
 assert.ok(q.options[q.answer])
 assert.equal(Object.keys(q.options).length,new Set(Object.values(q.options)).size)
 verify(q.stem)
 Object.values(q.options).forEach(verify)
}
for(const q of grammar){
 item(q)
 const a=q.lesson,t=a.transfer
 assert.ok(a.skill&&a.cue&&a.structure&&a.rule&&t.why)
 for(const c in q.options)assert.ok(a.options[c])
 assert.equal(t.stem.split(/_{2,}/g).length,2)
 assert.ok(t.choices[t.answer.charCodeAt(0)-65])
 verify(t.stem);t.choices.forEach(verify)
}
for(const doc of reading){
 verify(doc.title);doc.text.forEach(verify)
 for(const q of doc.items){item(q);assert.ok(q.why&&doc.text[q.paragraph-1])}
}
const miss=schedule(null,false,500)
assert.equal(miss.due,600500)
assert.deepEqual(schedule(miss,true,600499),miss)
let record=miss
for(const days of [1,3,7,14,30,30]){
 const old=record.due;record=schedule(record,true,old)
 assert.equal(record.due-old,days*86400000)
}
assert.equal(schedule(record,false,0).stage,0)
console.log('OK',ids.size,'questions,',words.size,'distinct word forms, answer keys, explanations and review intervals')
