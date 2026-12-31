import React,{memo} from 'react'
// Original vector backdrop. Deterministic scenery for both the light and dark palettes.
function meadow(){
 let seed=6392
 const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646
 function ridge(points,rough){
  const a=[]
  function draw(x,y,u,v,amp){
   if(u-x<4){a.push([Math.round(x),Math.round(y)]);return}
   const m=(x+u)/2,h=(y+v)/2+(rand()-.5)*amp
   draw(x,y,m,h,amp*.6);draw(m,h,u,v,amp*.6)
  }
  for(let n=0;n<points.length-1;n++)draw(...points[n],...points[n+1],rough)
  a.push(points.at(-1))
  return 'M'+a.map(p=>p.join(' ')).join('L')+'L1600 1100H0Z'
 }
 const hills=[
  [[0,503],[80,520],[180,454],[258,488],[425,423],[518,493],[650,478],[809,530],[977,490],[1117,533],[1294,503],[1346,465],[1391,479],[1522,379],[1600,410]],
  [[0,445],[98,505],[153,551],[245,526],[347,576],[470,524],[518,550],[727,568],[910,545],[1050,596],[1180,558],[1300,582],[1379,521],[1480,490],[1600,425]],
  [[0,418],[95,508],[127,575],[243,607],[280,595],[508,615],[732,592],[817,637],[941,640],[1077,614],[1169,639],[1339,604],[1444,563],[1492,584],[1600,484]],
  [[0,509],[147,643],[295,683],[433,665],[586,689],[702,671],[838,700],[1030,658],[1243,683],[1392,645],[1469,611],[1600,585]]
 ].map((x,i)=>ridge(x,35-i*2))
 const glints=Array.from({length:164},(_,i)=>{
  const x=1150+(rand()-.5)*(80+300*rand())+(rand()-.5)*50,y=743+rand()*249
  return <path key={i} d={'M'+x.toFixed(1)+' '+y.toFixed(1)+'h'+(4+rand()*34).toFixed(1)} opacity={(.1+rand()*.72).toFixed(2)} strokeWidth={rand()*2+1}/>
 })
 const water=Array.from({length:100},(_,i)=><path key={i} strokeWidth={1+rand()*2} opacity={.1+rand()*.35} d={'M'+~~(rand()*1530)+' '+~~(738+rand()*260)+'h'+~~(8+rand()*176)}/>)
 const stars=Array.from({length:81},(_,i)=><circle key={i} cx={~~(rand()*1600)} cy={~~(rand()*425)} r={.45+rand()*1.5} opacity={.24+rand()*.71}/>)
 function trees(x1,x2,y1,y2,step,height){
  const a=[]
  for(let x=x1;x<x2;x+=step+rand()*step){
   const y=y1+(y2-y1)*(x-x1)/(x2-x1)+rand()*8,h=height*(.24+rand()*.84)
   a.push('M'+[x,y,x+h*.13,y-h*.62,x+h*.08,y-h*.56,x+h*.22,y-h,x+h*.32,y-h*.52,x+h*.27,y-h*.60,x+h*.42,y,x+h*.42,1090,x,1090].map(Math.round).join(' ')+'Z')
  }
  return a.join(' ')
 }
 return {hills,glints,water,stars,woods:[trees(-20,270,637,743,2,48)+trees(270,506,743,764,1.5,30),trees(1320,1600,797,684,1.9,49),trees(-25,400,694,903,5,95)+trees(397,620,903,950,3,41),trees(1252,1600,980,764,5,110)]}
}
const v=meadow()
export default memo(function Lake(){
 return <div className="lake" aria-hidden="true"><svg viewBox="0 0 1600 1000" preserveAspectRatio="none">
  <defs>
   <linearGradient id="sky26" x2="0" y2="1"><stop stopColor="var(--sky)"/><stop offset=".44" stopColor="var(--sky2)"/><stop offset=".72" stopColor="var(--haze)"/><stop offset="1" stopColor="var(--water)"/></linearGradient>
   <linearGradient id="tide" x2=".05" y2="1"><stop stopColor="var(--haze)"/><stop offset=".34" stopColor="var(--tide)"/><stop offset="1" stopColor="var(--water)"/></linearGradient>
   <radialGradient id="sunrise"><stop stopColor="var(--sun)" stopOpacity=".85"/><stop offset=".35" stopColor="var(--sun)" stopOpacity=".40"/><stop offset="1" stopColor="var(--sun)" stopOpacity="0"/></radialGradient>
   <linearGradient id="hush" x2="1" y2=".2"><stop stopColor="var(--cloud)" stopOpacity=".05"/><stop offset=".65" stopColor="var(--cloud)" stopOpacity=".49"/><stop offset="1" stopColor="var(--cloud)" stopOpacity="0"/></linearGradient>
   <filter id="cloudBlur" x="-20%" y="-70%" width="150%" height="240%"><feGaussianBlur stdDeviation="9"/></filter>
   <g id="ridgeline">{v.hills.map((d,i)=><path key={i} d={d} fill={'var(--hill'+i+')'}/>)}</g>
   <clipPath id="bays"><path d="M0 0H1600V730H0Z"/></clipPath>
   <clipPath id="shores"><path d="M0 0H1600V803H1316V688H519V770H0Z"/></clipPath>
  </defs>
  <rect width="1600" height="1000" fill="url(#sky26)"/>
  <g className="stardust" fill="#fff">{v.stars}</g>
  <ellipse cx="1130" cy="455" rx="588" ry="442" fill="url(#sunrise)"/>
  <g filter="url(#cloudBlur)" fill="url(#hush)" className="wisps">
   <path d="M-100 224 Q168 173 374 258 Q523 282 739 309 Q196 282 -100 224Z"/>
   <path d="M640 360 C999 343 1356 230 1450 262 Q1500 252 1720 222 Q1440 321 640 360"/>
   <path d="M1020 119 Q1100 82 1190 100 Q1360 124 1720 89 Q1550 156 1020 119"/>
   <path d="M-200 421 Q140 374 332 420 Q674 434 764 458 Q120 484 -200 421"/>
  </g>
  <circle cx="1150" cy="446" r="53" fill="var(--sun)" opacity=".95"/>
  <g clipPath="url(#bays)"><use href="#ridgeline"/></g>
  <rect y="729" width="1600" height="280" fill="url(#tide)"/>
  <use href="#ridgeline" transform="translate(0 1459) scale(1 -1)" opacity=".23" clipPath="url(#bays)"/>
  <g stroke="var(--sun)" strokeLinecap="round">{v.glints}</g>
  <g stroke="var(--haze)" strokeLinecap="round">{v.water}</g>
  <g clipPath="url(#shores)" fill="var(--hill4)"><path d={v.woods[0]+v.woods[1]}/></g>
  <g fill="var(--hill5)"><path d="M0 635Q230 847 583 913L873 1000H0ZM1600 748Q1410 901 1166 1000H1600Z"/><path d={v.woods[2]+v.woods[3]}/></g>
  <g className="swifts" stroke="var(--hill4)" strokeWidth="2.1" fill="none" strokeLinecap="round"><path d="M1340 357q8 -2 13 6q5 -10 15 -11m22 -28q5 0 9 4q5 -7 10 -7m-104 19q5 0 9 4q5 -7 11 -7"/></g>
 </svg></div>
})
