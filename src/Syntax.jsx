import React,{useState} from 'react'
import {Lightbulb,ChevronDown,Check,RotateCcw,CornerDownRight,Layers3} from 'lucide-react'
import {Words} from './WordLens'
import './syntax.css'

export function SyntaxHint({lesson,onHelp}){
 const [open,set]=useState(false)
 if(!lesson)return null
 return <div className="syntaxHint syntaxUI">
  <button className="synPrompt" type="button" aria-expanded={open} onClick={()=>{if(!open)onHelp?.();set(!open)}}><Lightbulb size={16}/>{open?'收起思路':'先想一步'}<ChevronDown size={15}/></button>
  {open&&<div className="synCue">{lesson.cue}</div>}
 </div>
}
const letter=i=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i]
function Filled({stem,answer}){
 const bits=stem.split(/_{2,}/)
 return bits.length===2?<span lang="en"><Words text={bits[0]}/><mark>{answer}</mark><Words text={bits[1]}/></span>:<span>{stem} · <mark>{answer}</mark></span>
}
export function SyntaxReview({lesson,question,pick,onTransfer}){
 const [selected,select]=useState(''),[repeated,again]=useState(false)
 if(!lesson)return null
 const {stem,answer,options}=question,check=lesson.transfer
 const list=Object.keys(options).sort((a,b)=>priority(a)-priority(b))
 function priority(k){return k===pick?0:k===answer?1:2}
 return <div className="syntaxUI synReview">
  <div className="synLabel"><Layers3 size={16}/>{lesson.skill}</div>
  <div className="synFilled"><Filled stem={stem} answer={options[answer]}/></div>
  <div className="synExplain"><div><b>1</b><div><span>拆句子</span>{lesson.structure}</div></div>
   <div><b>2</b><div><span>看依据</span>{lesson.rule}</div></div></div>
  <div className="synRows">
   {list.map(k=><details key={k} open={k===pick||k===answer||undefined} data-tone={k===answer?'yes':k===pick?'no':'plain'}>
    <summary><b>{k}</b><span lang="en">{options[k]}</span><small>{k===pick?(k===answer?'选对了':'你的选择'):k===answer?'参考答案':'排除理由'}</small><ChevronDown size={15}/></summary>
    <div>{lesson.options[k]}</div>
   </details>)}
  </div>
  {check&&<div className="synCheck">
   <div className="synLabel"><CornerDownRight size={17}/>换句试试<small>巩固练习 · 单独自测</small></div>
   <div className="synTest" lang="en">{selected?<Filled stem={check.stem} answer={check.choices[check.answer.charCodeAt(0)-65]}/>:check.stem}</div>
   <div className="synPicks">{check.choices.map((s,i)=>{
    const k=letter(i)
    return <button type="button" disabled={!!selected} key={k} data-tone={!selected?'':k===check.answer?'yes':k===selected?'no':'plain'}
      onClick={()=>{select(k);onTransfer?.({correct:k===check.answer,choice:k,repeated})}}>
     <b>{k}</b>{s}{selected&&k===check.answer&&<Check size={14}/>}</button>
   })}</div>
   {selected&&<div className="synVerdict" role="status"><b>{selected===check.answer?'这次选对了':'再想一步，答案是 '+check.answer}</b>　{check.why}
    <button type="button" onClick={()=>{again(true);select('')}}><RotateCcw size={14}/>重试这句</button></div>}
  </div>}
 </div>
}
