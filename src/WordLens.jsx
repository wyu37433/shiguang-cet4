import React,{createContext,useState,useRef,useContext,useEffect,useMemo} from 'react'
import {Volume2,X,BookOpen,Check,Plus,ArrowUpRight,ChevronRight,ChevronLeft} from 'lucide-react'
import './lens.css'

// Keep the same tokenizer at build time and in both reading panes.
export const tokenPattern=/(?:[A-Za-z]\.){2,}|[A-Za-z]+(?:[’'‐‑-][A-Za-z]+)*/g
export const normalize=s=>s.toLowerCase().replace(/’/g,"'").replace(/[‐‑]/g,'-').replace(/\.$/,'')
const Lens=createContext(null)
export function Words({text,highlight}){
 const open=useContext(Lens)
 if(!text||typeof text!=='string'||!open)return text||null
 const chunks=[],tokens=[...text.matchAll(tokenPattern)],hl=highlight?.trim().toLowerCase().replace(/’/g,"'")
 const ranges=[]
 if(hl?.includes(' ')){
  const normalized=text.toLowerCase().replace(/’/g,"'")
  let p=0
  while((p=normalized.indexOf(hl,p))!==-1){ranges.push([p,p+hl.length]);p+=hl.length}
 }
 let end=0
 tokens.forEach((m,i)=>{
  const term=m[0],start=m.index
  if(start>end)chunks.push(text.slice(end,start))
  end=start+term.length
  const marked=hl&&(normalize(term)===hl||ranges.some(([a,b])=>start>=a&&end<=b))
  chunks.push(<button type="button" key={start} className="inlineWord lensWord" tabIndex={i===0?0:-1} lang="en"
   onKeyDown={e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
    e.stopPropagation();e.preventDefault()
    const all=e.currentTarget.parentElement.querySelectorAll('.lensWord')
    all[Array.from(all).indexOf(e.currentTarget)+(e.key==='ArrowLeft'?-1:1)]?.focus()
   }}
   onClick={e=>{e.stopPropagation();open({text,tokens,index:i,trigger:e.currentTarget})}}>{marked?<mark>{term}</mark>:term}</button>)
 })
 if(end<text.length)chunks.push(text.slice(end))
 return <>{chunks}</>
}
function contextOf(text,m){
 const before=text.slice(0,m.index),after=text.slice(m.index+m[0].length)
 let a=before.split(/[.?!。！？]\s+/).pop(),b=after.match(/^[\s\S]*?(?:[.?!。！？](?=\s|$)|$)/)?.[0]||''
 if(a.length>92)a='…'+a.slice(-92).replace(/^\S+\s+/,'')
 if(b.length>118)b=b.slice(0,118).replace(/\s+\S*$/,'')+'…'
 return <>{a}<mark>{m[0]}</mark>{b}</>
}
export function WordLens({entries,find=()=>null,onOpen,onMore,onSave,onSpeak,onStop,children}){
 const [focus,set]=useState(null),[feedback,msg]=useState(''),[busy,lock]=useState(false)
 const ref=useRef(),rev=useRef(0)
 const open=useMemo(()=>choice=>{onOpen?.();msg('');set(choice)},[onOpen])
 const shown=!!focus
 function dismiss(){onStop?.();set(null);msg('');rev.current++}
 useEffect(()=>{
  if(!shown)return
  const d=ref.current,t=focus.trigger
  d.showModal()
  const reposition=()=>{
   d.style.left=d.style.top=''
   if(window.innerWidth<700)return
   const r=t.getBoundingClientRect(),w=d.offsetWidth,h=d.offsetHeight
   d.style.left=Math.max(14,Math.min(window.innerWidth-14-w,r.x+r.width/2-w/2))+'px'
   d.style.top=Math.max(12,Math.min(window.innerHeight-14-h,r.bottom+h+22<window.innerHeight?r.bottom+10:r.top-h-10))+'px'
  }
  const observer=new ResizeObserver(reposition)
  observer.observe(d);reposition()
  window.addEventListener('resize',reposition)
  t.dataset.looking='yes'
  return ()=>{observer.disconnect();window.removeEventListener('resize',reposition);d.close();delete t.dataset.looking;if(t.isConnected)t.focus({preventScroll:true})}
 },[shown])
 const m=focus?.tokens[focus.index],term=m?.[0]||'',key=normalize(term)
 const entry=Object.hasOwn(entries,key)?entries[key]:null
 const lemma=entry?.lemma||key.replace(/'s$/,'')
 const linked=focus?find(key,lemma):null
 const cn=entry?.cn||linked?.cn||''
 const ipa=entry?.ipa||linked?.ipa
 function step(by){
  if(busy||!focus.tokens[focus.index+by])return
  onStop?.();msg('');set({...focus,index:focus.index+by});rev.current++
  ref.current.scrollTop=0
 }
 async function save(){
  const tick=rev.current
  lock(true)
  try{const base=Object.hasOwn(entries,lemma)?entries[lemma]:null
   const result=await onSave({word:lemma,cn:base?.cn||cn,ipa:base?.ipa||ipa},linked);if(tick===rev.current)msg(result||'已保存')}
  catch(err){if(tick===rev.current)msg(err.message||'保存失败，请重试')}
  finally{lock(false)}
 }
 function speak(s){
  const tick=rev.current
  msg('')
  onSpeak?.(s,err=>{if(tick===rev.current)msg(err)},linked)
 }
 return <Lens.Provider value={open}>
 {children}
 {shown&&<dialog className="lensSheet" aria-label={'单词详情 '+term} ref={ref}
  onCancel={e=>{e.preventDefault();dismiss()}} onKeyDown={e=>{if(/^Arrow(Left|Right)$/.test(e.key)){e.preventDefault();e.stopPropagation();step(e.key==='ArrowLeft'?-1:1)}}}
  onClick={e=>{if(e.target===ref.current){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}}}>
  <div className="lensTop"><span><BookOpen size={15}/>阅读词典</span>
   <div><button aria-label="上一个词" onClick={()=>step(-1)} disabled={busy||!focus.index}><ChevronLeft size={17}/></button>
    <button aria-label="下一个词" onClick={()=>step(1)} disabled={busy||focus.index===focus.tokens.length-1}><ChevronRight size={17}/></button>
    <button aria-label="关闭词义" onClick={dismiss} autoFocus><X size={18}/></button></div></div>
  <div className="lensBody" key={focus.index} aria-live="polite">
   <div className="lensTerm"><b lang="en">{term}</b>{onSpeak&&<button aria-label="朗读这个词" onClick={()=>speak(term)}><Volume2 size={19}/></button>}</div>
   {(ipa||entry?.form||lemma!==key)&&<div className="lensForms">{ipa&&<span lang="en">/{ipa.replace(/^[/[]|[/\]]$/g,'')}/</span>}{lemma!==key&&<span>原形 <b lang="en">{lemma}</b></span>}{entry?.form&&<span>{entry.form}</span>}</div>}
   <div className="lensMean">{cn||'词典暂缺此词。请结合下方原句确认拼写和用法。'}</div>
   {linked?.cn&&linked.cn!==cn&&<div className="lensSource">词库释义　{linked.cn}</div>}
   <div className="lensUse" lang="en">{contextOf(focus.text,m)}</div>
   <div className="lensBottom">
    {onSave&&cn&&/^[a-z]+(?:[- '][a-z]+)*$/.test(lemma)&&<button disabled={busy||linked?.saved} onClick={save}>{linked?.saved?<Check size={15}/>:<Plus size={15}/>}{linked?.saved?'已收藏':linked?'收藏单词':'加入生词本'}</button>}
    {onMore&&linked&&<button onClick={()=>{dismiss();onMore(linked)}}>查看词卡<ArrowUpRight size={15}/></button>}
   </div>
  </div>
  {feedback&&<div className="lensMsg" role="status">{feedback}</div>}
 </dialog>}
 </Lens.Provider>
}
