import React,{useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {BookOpen,Bookmark,BookMarked,Sun,Moon,ArrowRight,Check,RotateCcw,ChevronRight,AudioLines,Layers3} from 'lucide-react'
import Lake from './Lake'
import {WordLens,Words,normalize} from './WordLens'
import {SyntaxReview,SyntaxHint} from './Syntax'
import grammar from '../data/grammar.json'
import texts from '../data/reading.json'
import dictionary from '../data/lexicon.json'
import {schedule} from './review.mjs'
import './app.css'

const all=[...grammar,...texts.flatMap(d=>d.items.map(q=>({...q,doc:d})))]
const tabs=[['syntax','语法精练',Layers3],['read','阅读精练',BookOpen],['saved','复习本',Bookmark]]
const number=n=>String(n).padStart(2,'0')
function useLocal(key,initial){
 const [v,update]=useState(()=>{try{return JSON.parse(localStorage.getItem('sg33-'+key))??initial}catch{return initial}})
 useEffect(()=>{try{localStorage.setItem('sg33-'+key,JSON.stringify(v))}catch{document.body.dataset.storage='blocked'}},[v])
 return [v,update]
}
function speak(s,fail){
 const engine=window.speechSynthesis
 const voice=engine?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
 if(!voice)return fail('设备上暂未找到离线英语声音。请先安装系统英语语音。')
 engine.cancel()
 const u=new SpeechSynthesisUtterance(s)
 u.lang=voice.lang;u.voice=voice;u.rate=.9
 u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))fail('暂时无法播放，请检查设备语音设置。')}
 engine.speak(u)
}
function Exercise({q,submit,done,next,name,mark,known,save}){
 const [pick,set]=useState(''),[used,hint]=useState(false),[evidence,choose]=useState(0)
 const doc=q.doc,ok=pick===q.answer,r=useRef(null),feedback=useRef(null)
 const flag=used||!!(doc&&evidence&&evidence!==q.paragraph)
 function help(){if(!pick)hint(true)}
 function answer(k){
  if(pick||r.current||!Object.hasOwn(q.options,k))return
  r.current=true
  set(k);submit(q.id,k===q.answer&&!flag)
  requestAnimationFrame(()=>feedback.current?.scrollIntoView({block:'nearest',behavior:'auto'}))
 }
 useEffect(()=>{
  const key=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||document.querySelector('dialog[open]')||e.target.tagName==='SELECT')return
   if(/^[a-d]$/i.test(e.key))answer(e.key.toUpperCase())
  }
  window.addEventListener('keydown',key)
  return()=>window.removeEventListener('keydown',key)
 })
 return <WordLens entries={dictionary} onOpen={help} onSpeak={speak} onStop={()=>window.speechSynthesis?.cancel()}
  find={(k,l)=>Object.hasOwn(known,l)||Object.hasOwn(known,k)?{saved:true}:null} onSave={entry=>save(entry)}>
  <div className={'workspace '+(doc?'isReading':'isGrammar')}>
  {doc&&<article className="panel article">
    <div className="meta"><BookOpen size={16}/>阅读原文<span>点词查义</span></div>
    <h2><Words text={doc.title}/></h2>
    {doc.text.map((p,i)=><div className={'paragraph '+(pick&&q.paragraph===i+1?'proof':'')} key={i}>
     <button type="button" aria-label={'标记第 '+(i+1)+' 段'} disabled={!!pick} aria-pressed={evidence===i+1} onClick={()=>choose(evidence===i+1?0:i+1)}>{i+1}</button>
     <p><Words text={p}/></p></div>)}
    <span className="fine">{evidence?'已选第 '+evidence+' 段作为依据':'可先点段号标记依据，再核对定位。'}</span>
  </article>}
  <article className="panel question">
   <div className="meta"><span className="flag">{name}</span><span>{pick?(ok?'答对了':'待巩固'):used?'已用提示':'单项选择'}</span></div>
   <div className="ask" lang="en"><Words text={q.stem}/></div>
   {!pick&&q.lesson&&<SyntaxHint lesson={q.lesson} onHelp={help}/>}
   {doc&&<p className="fine">点英文查词，点左侧字母作答</p>}
   <div className="answers">
    {Object.entries(q.options).map(([k,t])=>{
     const tone=pick?(k===q.answer?'pass':pick===k?'miss':'other'):''
     return doc?<div className={'answer '+tone} key={k}>
      <button aria-label={'选择 '+k} className="choose" disabled={!!pick} onClick={()=>answer(k)}>{k}</button><div className="long"><Words text={t}/></div>
     </div>:<button type="button" key={k} className={'answer '+tone} onClick={()=>answer(k)} disabled={!!pick}><span>{k}</span>{t}{pick&&k===q.answer&&<Check size={17}/>}</button>
    })}
   </div>
   {pick?<div className="feedback" ref={feedback}>
     <div className="result"><b>{ok?'回答正确':'选了 '+pick+'，答案是 '+q.answer}</b><small>{!ok||flag?'10 分钟后复习':'独立答对'}</small></div>
     {doc?<div className="readingWhy"><b>依据在第 {q.paragraph} 段</b>{!!evidence&&evidence!==q.paragraph&&'，你标记了第 '+evidence+' 段'}<p>{q.why}</p></div>
     :<SyntaxReview lesson={q.lesson} question={q} pick={pick}/>}
     <button className="primary" onClick={next}>{done?'完成本轮':'下一题'}<ArrowRight size={17}/></button>
    </div>:<div className="pre"><button className="light" aria-pressed={used} disabled={used} onClick={help}>{used?<Check size={15}/>:null}{used?'本题稍后复习':'没把握'}</button><span>也可用 A – D 作答</span></div>}
  </article>
  </div>
 </WordLens>
}
function App(){
 const [tab,go]=useState('syntax'),[topic,setTopic]=useState('全部'),[article,open]=useState(texts[0].id)
 const [dark,toggle]=useLocal('dark',matchMedia('(prefers-color-scheme:dark)').matches)
 const [rec,write]=useLocal('progress',{}),[saved,star]=useLocal('stars',{})
 const [position,change]=useState(0),[round,review]=useState([]),[ended,end]=useState(false),[now,tick]=useState(Date.now)
 const [error,show]=useState(''),[hide,hideWords]=useState(false)
 useEffect(()=>{document.documentElement.classList.toggle('dark',dark)},[dark])
 useEffect(()=>{window.speechSynthesis?.getVoices();const t=setInterval(()=>tick(Date.now()),15000);return()=>clearInterval(t)},[])
 const due=all.filter(q=>rec[q.id]?.due<=now), weak=all.filter(q=>rec[q.id]?.weak)
 const list=tab==='saved'?round:tab==='syntax'?grammar.filter(q=>topic==='全部'||q.board===topic):all.filter(q=>q.doc?.id===article)
 const q=list[position],done=list.filter(q=>rec[q.id]).length
 const words=Object.values(saved)
 function top(){window.scrollTo(0,0)}
 function start(){change(0);end(false);review([]);show('');top()}
 function navigate(t){start();go(t)}
 function next(){if(position+1>=list.length)end(true);else change(position+1);top()}
 function submit(id,ok){write(r=>({...r,[id]:schedule(r[id],ok,Date.now())}))}
 function save(x){star(r=>({...r,[normalize(x.word)]:x}));return '已加入复习本'}
 function revisit(items){start();review(items)}
 return <><Lake/><div className="wrap"><header className="top">
   <div className="brand"><span><BookOpen size={23}/></span><div>拾光自习室<small>英语四级 · CET-4</small></div></div>
   <nav>{tabs.map(([id,t,Icon])=><button key={id} aria-pressed={tab===id} onClick={()=>navigate(id)}><Icon size={17}/>{t}</button>)}</nav>
   <button className="theme" onClick={()=>toggle(!dark)} aria-label={dark?'浅色模式':'深色模式'}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
  </header>
  <div className="storage">当前无法持久保存数据，关闭网页后本轮记录可能丢失。</div>
  <main className={tab==='syntax'?'compact':''}>
  <div className="heading"><h1>{tabs.find(x=>x[0]===tab)[1]}</h1>
   {tab==='syntax'?<select aria-label="语法方向" value={topic} onChange={e=>{setTopic(e.target.value);start()}}>{['全部',...new Set(grammar.map(x=>x.board))].map(t=><option key={t} value={t}>{t==='全部'?'全部考点':t}</option>)}</select>
    :tab==='read'?<select aria-label="选择文章" value={article} onChange={e=>{open(e.target.value);start()}}>{texts.map((d,i)=><option key={d.id} value={d.id}>阅读 {i+1} · {d.title}</option>)}</select>
    :round.length?<button className="light" onClick={start}>返回复习本</button>:null}</div>
  {tab==='saved'&&!round.length?<div className="collection">
   <div className="panel"><h2>错题与复习</h2><p>答错、查过词或没把握的题会在 10 分钟后到期。到期后独立答对，间隔逐步延长到 1、3、7、14、30 天。</p>
    <div className="bar"><button className="primary" disabled={!due.length} onClick={()=>revisit(due)}>到期复习 · {due.length}</button>
    <button className="light" disabled={!weak.length} onClick={()=>revisit(weak)}>重练易错题 · {weak.length}</button></div>
   </div>
   <div className="panel"><div className="bar"><h2>生词本 · {words.length}</h2>{words.length>0&&<button className="light" onClick={()=>hideWords(!hide)}>{hide?'显示释义':'遮住释义'}</button>}</div>
   {!words.length&&<p>阅读时点单词，再点「加入生词本」。</p>}
   {words.map(w=><div className="savedWord" key={w.word}><button aria-label={'朗读 '+w.word} onClick={()=>speak(w.word,show)}><AudioLines size={17}/></button><b>{w.word}</b><span>{hide?'••••••':w.cn}</span>
   <button aria-label={'移除 '+w.word} onClick={()=>star(v=>{const a={...v};delete a[normalize(w.word)];return a})}><BookMarked size={16}/></button></div>)}{error&&<p role="status">{error}</p>}</div>
  </div>:ended?<article className="panel finish"><div><Check size={24}/></div><h2>本轮完成</h2><p>本组共 {list.length} 题，{list.filter(x=>rec[x.id]?.weak).length} 题需要巩固。</p>
   <div className="bar"><button className="light" onClick={()=>{change(0);end(false)}}><RotateCcw size={16}/>再练一轮</button><button className="primary" onClick={()=>navigate('saved')}>查看复习本<ChevronRight size={16}/></button></div></article>:q&&<>
   <div className="progress"><span>{number(position+1)} / {number(list.length)}</span><div>{list.map((r,i)=><i key={r.id} className={r===q?'now':rec[r.id]?.weak?'warn':rec[r.id]?'finished':''}/>)}</div><span>已练 {done} 题</span></div>
   <Exercise key={q.id} q={q} name={q.board||'仔细阅读'} done={position===list.length-1} next={next} submit={submit} save={save} known={saved}/>
  </>}
  </main></div></>
}
createRoot(document.getElementById('root')).render(<App/>)
