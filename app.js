const $=s=>document.querySelector(s), esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'), D=$('dialog'), tip=$('aside')
const key=window.personal?'library-v1':'demo-v5'
function currentTheme(){return document.documentElement.dataset.theme==='night'?'night':'day'}
document.documentElement.dataset.theme=(()=>{try{return localStorage.getItem('library-theme')==='night'?'night':'day'}catch{return 'day'}})()
function setTheme(name){
 const theme=name==='night'?'night':'day'
 document.documentElement.dataset.theme=theme
 try{localStorage.setItem('library-theme',theme)}catch{}
 render()
}
function themeSwitch(){
 const theme=currentTheme()
 return `<button type="button" class="theme${theme==='day'?' on':''}" onclick="setTheme('day')">日间</button><button type="button" class="theme${theme==='night'?' on':''}" onclick="setTheme('night')">夜间</button>`
}
function snapMark(s){let t=JSON.stringify([(s.books||[]).map(b=>[b.id,b.status,b.start||'',b.end||'',b.rating??'',b.read??'',b.title,b.tags||'',b.source||'',b.publisher||'',b.language||'',b.author||'']),(s.quotes||[]).map(q=>[q.id,q.body,!!q.fav])]),h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}
function loadData(){
 let saved=null
 try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch(e){}
 if(!window.personal||!window.snapshot)return saved||window.snapshot
 let stamp=snapMark(window.snapshot)
 if(saved&&saved.stamp===stamp)return saved
 let next=JSON.parse(JSON.stringify(window.snapshot))
 if(saved){
  let reviews=new Map((saved.books||[]).filter(b=>b.review).map(b=>[b.id,b.review]))
  next.books.forEach(b=>{if(reviews.has(b.id))b.review=reviews.get(b.id)})
  for(let k of Object.keys(saved))if(k!=='books'&&k!=='quotes'&&k!=='stamp')next[k]=saved[k]
 }
 next.stamp=stamp
 try{localStorage.setItem(key,JSON.stringify(next))}catch(e){}
 return next
}
const data=loadData()
let {books:B,quotes:Q}=data, now=new Date(), y=now.getFullYear(), month=now.getMonth(), year=y, index=0, qi=0, filter='', mode='全部', tape=true, live=false
const plainTitle=s=>String(s??'').replace(/<\/?(?:b|strong|i|em|u|s|code)>/gi,'')
function cleanTitles(list){list.forEach(b=>{if(typeof b.title==='string')b.title=plainTitle(b.title)})}
cleanTitles(B)
const pad=n=>String(n).padStart(2,'0'), date=(d=now)=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-'), done=b=>['已读','笔记'].includes(b.status), when=b=>b.end||b.start||b.year||'', find=id=>B.find(b=>b.id===id), inYear=t=>B.filter(b=>done(b)&&when(b).startsWith(t)).sort((a,b)=>when(a).localeCompare(when(b))), pages=a=>a.reduce((n,b)=>n+(+b.pages||0),0), stats=a=>a.length+' 本 · '+pages(a).toLocaleString()+' 页'
const palette=['#f3eed9','#254446','#eeaa81','#9ebbd1','#efe8e4','#bb4442','#e6c551','#91ae91','#302c40','#f5f0ea','#bfa3b9','#536d9e','#f6dad7','#ddd6bd','#fafafa','#92c7c1']
function paint(b){let n=[...b.id].reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,0),i=n%16;return {n,c:palette[i],ink:[1,5,8,11].includes(i)?'white':'#25221e',accent:palette[(i+5+n%7)%16]}}
function nextCover(img){
 const b=find(img.dataset.book)
 const next=b?.fallbacks?.[Number(img.dataset.at)]
 if(next){img.dataset.at=Number(img.dataset.at)+1;img.src=next}
 else img.remove()
}
const starShape='M0-10 2.9-3.55 10-2.95 4.5 1.9 6.15 9 -0.15 5.23 -6.3 8.8 -4.6 1.6 -9.9-3.35 -2.8-3.9Z'
document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><path id="rating-star" d="${starShape}"/></defs></svg>`)
function ratingStickers(rating,seed){
 const count=Math.max(0,Math.min(5,Math.round(Number(rating)||0)))
 if(!count)return ''
 const points=[
  [[43,44,.96,-14],[22,46,.71,18],[48,23,.77,-23],[29,29,.56,34],[10,35,.52,-8]],
  [[45,43,.9,12],[27,35,.73,-19],[44,19,.81,28],[12,46,.64,7],[29,13,.51,42]],
  [[39,43,.93,-27],[46,24,.73,15],[17,42,.78,-9],[28,23,.6,23],[49,8,.53,-36]]
 ][(seed>>>6)%3]
 const stars=points.slice(0,count).map(([x,y,size,angle],i)=>{
  x+=((seed>>>(i*5))%3)-1
  y+=((seed>>>(i*5+2))%3)-1
  const turn=angle+((seed>>>(i*4))%19)-9
  return `<use href="#rating-star" transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"/>`
 }).join('')
 return `<svg class="rating-stickers" viewBox="0 0 56 56" role="img" aria-label="评分 ${count} 星" focusable="false">${stars}</svg>`
}
function coverRgb(color){
 if(!color)return [214,196,184]
 if(color.startsWith('#'))return color.slice(1).match(/../g).map(v=>parseInt(v,16))
 return (color.match(/\d+/g)||['214','196','184']).slice(0,3).map(Number)
}
function softTone(color,white){
 return 'rgb('+coverRgb(color).map(v=>Math.round(v*(1-white)+255*white)).join(',')+')'
}
function noteDate(b){
 const d=b.end||b.start
 if(!d)return ''
 const [y,m,day]=d.split('-')
 return y+'年'+Number(m)+'月'+Number(day)+'日'
}
function chromaOf(color){
 const [r,g,b]=coverRgb(color)
 return Math.max(r,g,b)-Math.min(r,g,b)
}
function noteTone(color){
 let rgb=coverRgb(color)
 const lum=(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2])/255
 if(lum>.7)rgb=rgb.map(v=>Math.round(v*.48))
 else if(lum>.52)rgb=rgb.map(v=>Math.round(v*.72))
 return 'rgb('+rgb.join(',')+')'
}
function notePalette(sample,b){
 const base=sample?.c||paint(b).c
 const trim=sample?.trim||paint(b).accent||base
 const accent=chromaOf(trim)>=chromaOf(base)+10&&chromaOf(trim)>=26?trim:base
 const paper=chromaOf(base)>=18?base:accent
 return {paper,accent}
}
function noteStarColor(b,color){
 const sw=typeof swatches!=='undefined'?swatches.get(b.id):null
 return noteTone(color||notePalette(sw,b).accent)
}
function noteStars(rating,seed,color){
 const count=Math.max(0,Math.min(5,Math.round(Number(rating)||0)))
 if(!count)return ''
 const spots=[]
 return Array.from({length:count},(_,i)=>{
  const n=Math.imul((seed^(i+3)*0x9e3779b9)>>>0,0x85ebca6b)>>>0
  let x=70+(n%24)
  let y=16+((n>>>7)%66)
  for(const [px,py] of spots){
   if(Math.hypot(x-px,y-py)<14){
    x=Math.min(93,x+8+((n>>>12)%5))
    y=Math.min(84,y+10+((n>>>15)%6))
   }
  }
  spots.push([x,y])
  const size=8+((n>>>18)%3)
  const turn=((n>>>21)%34)-16
  return `<svg class="note-star" viewBox="-12 -12 24 24" style="left:${x}%;top:${y}%;width:${size}px;color:${color};transform:rotate(${turn}deg)" aria-hidden="true"><use href="#rating-star"/></svg>`
 }).join('')
}
function coverNote(b,seed){
 const sample=typeof swatches!=='undefined'?swatches.get(b.id):null
 const {paper,accent}=notePalette(sample,b)
 const tilt=6.4+(seed%3)*.8
 return `<span class="cover-note" style="--note:${softTone(paper,chromaOf(paper)<18?.86:.78)};--tape:${softTone(accent,.46)};--tilt:${tilt}deg"><i class="tape"></i><b>${esc(b.title)}</b>${b.author?'<small>'+esc(b.author)+'</small>':''}${noteDate(b)?'<em>'+noteDate(b)+'</em>':''}${noteStars(b.rating,seed,noteStarColor(b,accent))}</span>`
}
function tintNote(root,b){
 const note=root.querySelector('.cover-note')
 if(!note)return
 const img=root.querySelector('img')
 let sample=typeof swatches!=='undefined'?swatches.get(b.id):null
 if(img?.naturalWidth&&typeof sampleCover==='function'){
  try{sample=sampleCover(img)||sample}catch{}
 }
 const {paper,accent}=notePalette(sample,b)
 note.style.setProperty('--note',softTone(paper,chromaOf(paper)<18?.86:.78))
 note.style.setProperty('--tape',softTone(accent,.46))
 const star=noteStarColor(b,accent)
 note.querySelectorAll('.note-star').forEach(el=>{el.style.color=star})
}
function cover(b,w=90,note=false){if(!b)return '';let src=b.cover||window.personalCovers?.[b.id];let {n,c,ink,accent}=paint(b);return `<span class="cover${note?' with-note':''}" data-seed="${n}" style="--w:${w};--c:${c};--ink:${ink};--accent:${accent};--r:${n%160}deg"><span class="jacket"><i></i><b>${esc(b.title.slice(0,19))}</b><em>${esc((b.author||'文库').slice(0,12))}</em>${src?'<img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-at="0" data-book="'+esc(b.id)+'" alt="'+esc(b.title)+'" src="'+esc(src)+'" onerror="nextCover(this)">':''}</span>${note?coverNote(b,n):ratingStickers(b.rating,n)}</span>`.replace('--w:'+w+';', '--w:'+w+(typeof w==='number'?'px':'')+';')}
const btn=(label,action,title='')=>`<button type="button" onclick="${action}" title="${title}">${label}</button>`, book=(b,html,cls='')=>`<button class="${cls}" data-id="${b.id}" onclick="showBook('${b.id}')">${html}</button>`, line=b=>`<b class="line">${esc(b.title)}</b><small class="line">${esc(b.author)}</small>`, heading=(id,name,tools='')=>`<h2><a href="?${id}${live?location.hash:''}" target="_blank" title="单独打开">${name}</a>${tools}</h2>`, options=(a,v)=>a.map(s=>`<option ${String(v)==s?'selected':''}>${esc(s)}</option>`).join('')
function today(){
let a=B.filter(b=>b.status=='在读').sort((a,b)=>when(b).localeCompare(when(a))),b=a[index%a.length],q=Q[qi%Q.length],t=inYear(y),goal=edition?goals[y]:data.goal||50
return heading('today','what i read',edition?'':btn('◎','goalEdit()','年度目标'))+
`<div class="feature"><div class="row between"><small>quote</small><div>${btn('↻','qi++;render()','下一条')}</div></div>${q?`<div class="quote" onclick="excerpt('${q.id}')">${esc(q.body)}</div><small>${esc(q.books.map(i=>find(i)?.title).filter(Boolean).join(' · '))}</small>`:'还没有摘录'}</div>
<div class="grid trio"><div class="center"><div class="row between"><small>reading now</small><div>${btn('‹','index+='+Math.max(a.length-1,0)+';render()')}${btn('›','index++;render()')}</div></div>
${b?book(b,cover(b,87)+line(b)+`<progress value="${b.read||0}" max="${b.pages||1}"></progress><small>${b.read||0} / ${b.pages||'?'} 页</small>`,'block'):'暂无在读'}</div>
<div><small>wishlist</small>${B.filter(b=>b.status=='想读').slice(0,5).map(b=>book(b,line(b),'list')).join('')}</div>
<div><small>this year</small><div class="stat"><strong>${t.length}</strong>${goal?` / ${goal} 本<progress value="${t.length}" max="${goal}"></progress>`:' 本'}</div>${[['累计阅读',pages(t).toLocaleString()+' 页'],['正在阅读',a.length+' 本'],edition?['书库总计',B.length+' 本']:['关联摘录',Q.length+' 条']].map(([l,v])=>'<div class="stat"><small>'+l+'</small><br><b>'+v+'</b></div>').join('')}</div></div>`}
function rangesForMonth(first,last){
 const lanes=[],ranges=[]
 if(!tape)return ranges
 const finish=b=>b.end||b.start
 for(const b of B.filter(b=>b.start&&finish(b)>=b.start&&b.start<=last&&finish(b)>=first).sort((a,b)=>a.start.localeCompare(b.start)||finish(b).localeCompare(finish(a)))){
  let lane=lanes.findIndex(end=>end<b.start)
  if(lane<0)lane=lanes.length
  lanes[lane]=finish(b)
  ranges.push({b,lane})
 }
 return ranges
}
function barFor({b,lane},s){
 const end=b.end||b.start
 const label=esc(b.title+' · '+b.start+(b.end&&b.end!==b.start?' 至 '+b.end:''))
 return `<button class="bar${s===b.start?' begins':''}${s===end?' ends':''}" data-id="${b.id}" style="--lane:${lane}" aria-label="${label}" onclick="showBook('${b.id}')"></button>`
}
function calendarHighlight(id){
 for(const node of document.querySelectorAll('.day [data-id]'))node.classList.toggle('lit',node.dataset.id===id)
}

function calendar(){
let m=new Date(year,month,1),offset=(m.getDay()+6)%7,days=Math.ceil((offset+new Date(year,month+1,0).getDate())/7)*7
const ranges=rangesForMonth(date(new Date(year,month,1-offset)),date(new Date(year,month,days-offset)))
const laneCount=Math.max(0,...ranges.map(r=>r.lane+1))
return heading('calendar',m.toLocaleDateString('en-US',{month:'short'})+"' "+m.getFullYear(),btn(tape?'━':'▫','tape=!tape;render()','阅读时段')+btn('今天','month=now.getMonth();year=y;render()')+btn('‹','month--;render()')+btn('›','month++;render()'))+
(edition&&!B.some(b=>b.start)?'<p>在图书库填写「阅读时间」后刷新即可点亮日历。旧版副本请先添加同名日期属性。</p>':'')+'<div class="week">'+ 'MON TUE WED THU FRI SAT SUN'.split(' ').map(d=>'<small>'+d+'</small>').join('')+Array.from({length:days},(_,i)=>{
let d=new Date(year,month,i-offset+1),s=date(d),a=B.filter(b=>done(b)&&when(b)==s),r=ranges.filter(({b})=>b.start<=s&&(b.end||b.start)>=s)
return `<div style="--lanes:${laneCount}" class="day ${s==date()?'today':''} ${d.getMonth()!=m.getMonth()?'muted':''}"><b>${pad(d.getDate())}</b><br>${r.map(item=>barFor(item,s)).join('')}${a.map(b=>book(b,cover(b,32))).join('')}</div>`}).join('')+'</div>'}
function gallery(){return B.filter(b=>(mode=='全部'||(mode=='五星'?b.rating==5:mode=='未标日期'?done(b)&&!when(b):mode==b.status))&&[b.title,b.author,b.tags].join(' ').toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>b.rating-a.rating).map(b=>book(b,cover(b,'100%')+line(b)+(b.rating?'':'<small>'+esc(b.status)+'</small>'))).join('')||'暂无匹配'}
function quoteList(){return Q.filter(q=>(!data.star||q.fav)&&[q.body,...q.books.map(i=>find(i)?.title)].join(' ').includes(filter)).map(q=>`<button class="excerpt" onclick="excerpt('${q.id}')"><b>${q.fav?'★ ':''}${esc(q.books.map(i=>find(i)?.title).filter(Boolean).join(' / '))}</b><span>${esc(q.body)}</span></button>`).join('')||'暂无匹配'}
function favorites(){return heading('favorites',edition?'my books':'favorites & quotes',edition?'':btn(data.star?'★':'☆','data.star=!data.star;render()','仅收藏摘录'))+`<div class="row between tools"><select onchange="mode=this.value;render()">${options(['全部','五星','在读','想读','已读','笔记','放弃','未标日期'],mode)}</select><input placeholder="搜索书名、作者或分类" value="${esc(filter)}" oninput="filter=this.value;$('.gallery').innerHTML=gallery();$('.quotes').innerHTML=quoteList()"></div><br><div class="grid split"><div class="scroll"><div class="grid gallery">${gallery()}</div></div><div class="scroll quotes">${quoteList()}</div></div>`}

let ay=y
const tracked=b=>['已读','笔记','在读','想读'].includes(b.status), bookYear=b=>when(b).slice(0,4)||'未标日期'
const peakPick=new Map()
function peakLabels(counts,unit,limit,pickOne=false){
 const top=Math.max(0,...counts.values())
 if(!top)return '暂无'
 const names=[...counts].filter(([,n])=>n===top).map(([name])=>name)
 if(pickOne&&names.length>limit){
  const key=unit+'|'+top+'|'+names.slice().sort().join('|')
  if(!peakPick.has(key))peakPick.set(key,names[Math.floor(Math.random()*names.length)])
  return peakPick.get(key)+' · '+top+' 本'
 }
 return (names.length<=limit?names.join('、'):'多个'+unit)+' · '+top+' 本'
}
const shelfViews=[
 ['year','年份','shelf of years'],
 ['source','来源','shelf of sources'],
 ['status','状态','shelf of status'],
 ['rating','评分','shelf of ratings'],
 ['language','语言','shelf of languages']
]
let shelfGroup=(()=>{try{return localStorage.getItem('shelf-group')||'year'}catch{return 'year'}})()
if(!shelfViews.some(([id])=>id===shelfGroup))shelfGroup='year'
let shelfGroups=[]
function bookTags(b){
 const out=[]
 for(const raw of String(b.tags||'').split(/[,，]/)){
  const tag=raw.trim()
  if(tag&&tag!=='无'&&!out.includes(tag))out.push(tag)
 }
 return out
}
function groupKeys(b,dim){
 if(dim==='year')return [bookYear(b)]
 if(dim==='category'){const tags=bookTags(b);return tags.length?tags:['未标类别']}
 if(dim==='source')return [String(b.source||'').trim()||'未标来源']
 if(dim==='status')return [b.status||'未标状态']
 if(dim==='rating')return [Number(b.rating)?Number(b.rating)+' 星':'未评分']
 if(dim==='publisher')return [String(b.publisher||'').trim()||'未标出版社']
 if(dim==='language')return [String(b.language||'').trim()||'未标语言']
 if(dim==='author')return [String(b.author||'').trim()||'佚名']
 return ['全部']
}
function byDate(a,b){return (when(a)||'9999').localeCompare(when(b)||'9999')||String(a.title).localeCompare(String(b.title),'zh')}
function shelfGroupList(dim=shelfGroup){
 const books=dim==='status'?B.slice():B.filter(done)
 const groups=new Map()
 for(const b of books){
  for(const name of groupKeys(b,dim)){
   if(!groups.has(name))groups.set(name,[])
   groups.get(name).push(b)
  }
 }
 const unlabeled=name=>name.startsWith('未标')||name==='佚名'||name==='未评分'
 let names=[...groups.keys()]
 if(dim==='year')names=names.sort().reverse().sort((a,b)=>Number(unlabeled(a))-Number(unlabeled(b)))
 else if(dim==='status'){
  const order=['在读','想读','已读','笔记','放弃']
  names.sort((a,b)=>(order.indexOf(a)<0?99:order.indexOf(a))-(order.indexOf(b)<0?99:order.indexOf(b)))
 }else if(dim==='rating'){
  names.sort((a,b)=>(parseInt(b)||0)-(parseInt(a)||0))
 }else{
  names.sort((a,b)=>Number(unlabeled(a))-Number(unlabeled(b))||groups.get(b).length-groups.get(a).length||a.localeCompare(b,'zh'))
 }
 return names.map(name=>({name,books:groups.get(name).sort(byDate)}))
}
function shelfSummary(t,a,dim='year'){
 const pool=dim==='status'?a:B.filter(b=>tracked(b)&&groupKeys(b,dim).includes(t))
 const months=new Map(), tags=new Map(), years=new Map(), sources=new Map()
 for(const b of a){
  const month=when(b).slice(5,7)
  if(month)months.set(+month+'月',(months.get(+month+'月')||0)+1)
  const yr=when(b).slice(0,4)
  if(yr)years.set(yr,(years.get(yr)||0)+1)
  const source=String(b.source||'').trim()
  if(source)sources.set(source,(sources.get(source)||0)+1)
  for(const tag of bookTags(b))tags.set(tag,(tags.get(tag)||0)+1)
 }
 const finished=a.filter(done).length
 const total=dim==='status'?a.length:pool.length
 const completed=dim==='status'?finished:a.length
 return {
  total,pct:total?Math.round(completed/total*100):0,
  month:peakLabels(months,'月份',3),
  kind:peakLabels(tags,'类别',2,true),
  year:peakLabels(years,'年份',3),
  source:peakLabels(sources,'来源',2),
  stars:a.filter(b=>b.rating==5).length
 }
}
function setShelfGroup(dim){
 if(!shelfViews.some(([id])=>id===dim))return
 shelfGroup=dim
 try{localStorage.setItem('shelf-group',dim)}catch{}
 render()
}
function shelves(){
 const view=shelfViews.find(([id])=>id===shelfGroup)||shelfViews[0]
 shelfGroups=shelfGroupList(view[0])
 const tabs=`<div class="shelf-switch" role="tablist" aria-label="书架分组">${shelfViews.filter(([id])=>id!=="language"||edition!=="douban250").map(([id,label])=>`<button type="button" role="tab" class="${id===view[0]?'on':''}" aria-selected="${id===view[0]}" onclick="setShelfGroup('${id}')">${label}</button>`).join('')}</div>`
 const switcher=`<button class="harmony" type="button" role="switch" aria-checked="${harmony}" onclick="toggleHarmony(this)">书架配色协调<span aria-hidden="true"></span></button>`
 return heading('shelf',view[2],tabs+switcher+btn('⇩','poster(false)','分享书架'))+shelfGroups.map((group,i)=>{
  const t=group.name,a=group.books,s=shelfSummary(t,a,view[0])
  const focus=view[0]==='year'?`<span>读得最多 <b>${esc(s.month)}</b></span><span>最多类别 <b>${esc(s.kind)}</b></span>`
   :view[0]==='source'?`<span>读得最多 <b>${esc(s.year)}</b></span><span>最多类别 <b>${esc(s.kind)}</b></span>`
   :`<span>读得最多 <b>${esc(s.year)}</b></span><span>最多类别 <b>${esc(s.kind)}</b></span>`
  return `<h3>${esc(t)}</h3><div class="shelf">${a.map(spine).join('')}</div><footer><span class="year-progress"><b>${a.length}</b> 本${view[0]==='status'?'':` <small>(${s.total} 本 · ${s.pct}%)</small>`}</span><span class="year-stats"><span><b>${pages(a).toLocaleString()}</b> 页</span>${focus}<span>五星 <b>${s.stars}</b> 本</span>${btn('⇩','poster(false,'+i+')')}</span></footer>`
 }).join('')||''
}
const names=['年度之书','最美封面','年度摘录','年度作者']
function candidates(t){let a=inYear(t).sort((a,b)=>b.rating-a.rating),q=Q.filter(q=>q.books.some(i=>a.some(b=>b.id==i))),pick=data['award'+t]||[]
return names.map((name,i)=>{let list=i==2?(edition?[...a].sort((m,n)=>(n.pages||0)-(m.pages||0)):q):a,x=list.find(b=>b.id==pick[i]?.id)||list[i==1&&list.length>1?1:0];return {name,list,x,note:pick[i]?.note||'',chosen:!!pick[i]}})}
function awards(){return heading('awards',ay+' awards',`<select onchange="ay=this.value;render()">${options([...new Set([String(y),...B.filter(done).map(b=>when(b).slice(0,4)).filter(Boolean)])].sort().reverse(),ay)}</select>`+btn('⇩','poster(true)'))+'<div class="grid awards">'+candidates(ay).map(({name,x,note,chosen},i)=>`<div class="award"><b>${name}</b><div class="stage">${!x?'暂无候选':i==2&&!edition?'<p>'+esc(x.body.slice(0,110))+'</p>':i==3?'<strong>'+esc(x.author||'佚名')+'</strong>':book(x,cover(x,110))}</div><b>${esc(i==2&&!edition?find(x?.books[0])?.title:x?.title)}</b><p>${esc(note)}</p>${x?btn(chosen?'编辑评语':'确认或更换候选','award('+i+')'):''}</div>`).join('')+'</div>'}
function modal(title,html,save,cls=''){
tip.style.display='none';D.className=cls||'detail';D.innerHTML='<div class="row between"><strong style="font-size:21px">'+title+'</strong>'+btn('×','D.close()')+'</div><form>'+html+'<p role="alert"></p>'+(save?'<button class="primary block">保存</button>':'')+'</form>'
D.querySelector('form').onsubmit=async e=>{e.preventDefault();if(!save)return;let button=e.submitter;button.disabled=true;try{await save(Object.fromEntries(new FormData(e.target)));persist();D.close();render()}catch(err){D.querySelector('[role=alert]').textContent=err.message}finally{button.disabled=false}}
D.showModal()}
function persist(){if(!live)localStorage.setItem(key,JSON.stringify(data))}
function field(label,n,v='',type='text',more=''){return `<label>${label}${type=='area'?`<textarea name="${n}" ${more}>${esc(v)}</textarea>`:`<input type="${type}" name="${n}" value="${esc(v)}" ${more}>`}</label>`}
function notionLink(path,label='在 Notion 中打开'){
 return `<a class="notion-link" target="_blank" rel="noopener noreferrer" href="https://www.notion.so/${encodeURIComponent(path)}">${label}<svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12L12 4M5 4h7v7"/></svg></a>`
}
const link=x=>(live||window.personal)&&x.id?notionLink(x.id):''
function bookIntro(b){
 if(!b.id)return ''
 const dates=[b.start,b.end].filter(Boolean).join(' – ')
 return `<div class="book-intro">${cover(b,70)}<div><strong>${esc(b.title)}</strong><small>${esc([b.author,b.status].filter(Boolean).join(' · '))}</small>${dates?'<small>'+esc(dates)+'</small>':''}${link(b)}</div></div>`
}
function showBook(id){
 const b=find(id)
 if(!b)return
 const rows=[['阅读进度',b.pages?(b.read??'—')+' / '+b.pages+' 页':null],['评分',b.rating?'★'.repeat(Math.min(5,b.rating)):null],['分类',b.tags],['出版社',b.publisher],['书评',b.review]]
 const info=rows.filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')
 modal('图书详情',bookIntro(b)+(info?'<dl>'+info+'</dl>':''))
}
function excerpt(id){
 const q=Q.find(item=>item.id===id)
 if(!q)return
 modal('摘录',`<div class="passage">${esc(q.body)}</div><small>${esc(q.books.map(i=>find(i)?.title).filter(Boolean).join(' · '))}</small>${link(q)}`)
}
function goalEdit(){modal('年度目标',field('计划读完几本','goal',data.goal||50,'number','min=1 required'),x=>prefs('goal',+x.goal))}
function award(i){let a=candidates(ay)[i],k='award'+ay;modal(names[i],'<select name="id">'+a.list.map(b=>`<option value="${b.id}" ${b==a.x?'selected':''}>${esc((b.body||b.title).slice(0,42))}</option>`).join('')+'</select>'+field('获奖理由','note',a.note,'area'),x=>{let arr=[...(data[k]||[])];arr[i]=x;return prefs(k,arr)})}
async function prefs(k,v){if(live)await api({kind:'prefs',k,v});data[k]=v}
const exportColors=['#e9ddcf','#eeecd0','#f3eee7','#e9e8e4','#e9eae5','#e6eaed','#242424']
const exportState={bg:'#e9e8e4',font:'serif',year:String(ay),label:'',books:[],custom:false,canvases:[]}
function exportYears(){
 return [...new Set([String(y),...B.filter(done).map(b=>when(b).slice(0,4)).filter(Boolean)])].sort().reverse()
}
function exportFont(){
 return exportState.font==='serif'?'"Songti SC","STSong","宋体-简","Noto Serif CJK SC",serif':'"Helvetica Neue",Helvetica,Arial,"PingFang SC","Hiragino Sans GB",sans-serif'
}
function exportInk(){
 const rgb=coverRgb(exportState.bg)
 const lum=(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2])/255
 return lum<.45?'#f3f2ef':'#4b4945'
}
function splitExportBooks(books){
 const scale=3.45,left=72,limit=1080-24
 const cards=[]
 let row=[],used=left
 for(const b of books){
  const w=binding(b).w*scale
  if(row.length&&used+w>limit){cards.push(row);row=[];used=left}
  row.push(b);used+=w
 }
 if(row.length||!cards.length)cards.push(row)
 return cards
}
function drawExportCard(canvas,books,index,total){
 const g=canvas.getContext('2d'),W=1080,H=1350,scale=3.45,baseline=803
 const ink=exportInk(),font=exportFont()
 g.setTransform(1,0,0,1,0,0)
 g.fillStyle=exportState.bg
 g.fillRect(0,0,W,H)
 g.fillStyle=ink==='#f3f2ef'?'#8d8d8d':'#676762'
 g.fillRect(28,baseline,W-56,4)
 let x=72
 for(const b of books){
  const {w,h}=binding(b)
  g.save();g.translate(x,baseline-h*scale);g.scale(scale,scale);drawSpine(g,b);g.restore()
  x+=w*scale
 }
 g.fillStyle=ink
 g.textAlign='left'
 g.textBaseline='alphabetic'
 const label=exportState.label
 if(index===0){
  g.font='700 54px '+font
  g.fillText('shelf of '+label,76,906)
 }
 if(index===total-1){
  const s=shelfSummary(label,exportState.books,exportState.custom?'source':'year')
  const kind=String(s.kind).replace(/ · \d+ 本$/,'')
  const top=index===0?985:902
  g.font='500 40px '+font
  g.fillText((/^\d{4}$/.test(label)?label+'年 ':'')+'共读完 '+exportState.books.length+' 本',76,top)
  g.font='500 38px '+font
  g.fillText('五星 ',76,top+92)
  const fiveWidth=g.measureText('五星 ').width
  g.font='700 38px '+font
  g.fillText(s.stars+' 本',76+fiveWidth,top+92)
  g.font='500 38px '+font
  g.fillText('读得最多的类别 ',76,top+145)
  const kindWidth=g.measureText('读得最多的类别 ').width
  g.font='700 38px '+font
  g.fillText(kind,76+kindWidth,top+145,W-150-kindWidth)
 }
}
function renderExport(){
 if(!D.open||!D.classList.contains('export'))return
 const cards=splitExportBooks(exportState.books)
 const holder=D.querySelector('.export-cards')
 holder.innerHTML=''
 exportState.canvases=[]
 cards.forEach((books,i)=>{
  const item=document.createElement('div')
  item.className='export-card'
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1350
  drawExportCard(canvas,books,i,cards.length)
  const img=document.createElement('img')
  img.alt='shelf of '+exportState.label+' '+(i+1)+' / '+cards.length
  img.src=canvas.toDataURL('image/png')
  item.append(img)
  const foot=document.createElement('div')
  foot.className='export-card-foot'
  foot.innerHTML=`<span>${i+1} / ${cards.length}</span><button type="button" onclick="saveExportCard(${i})">保存</button>`
  item.append(foot)
  holder.append(item)
  exportState.canvases.push(canvas)
 })
 D.querySelectorAll('.export-color').forEach(el=>el.classList.toggle('on',el.dataset.color===exportState.bg))
 D.querySelectorAll('.export-font').forEach(el=>el.classList.toggle('on',el.dataset.font===exportState.font))
 const year=D.querySelector('.export-year')
 if(year)year.value=exportState.year
}
function setExportColor(color){exportState.bg=color;renderExport()}
function setExportFont(font){exportState.font=font;renderExport()}
function setExportYear(year){
 const years=exportYears()
 if(!years.includes(String(year)))return
 exportState.year=String(year)
 exportState.custom=false
 exportState.label=String(year)
 exportState.books=String(year)==='未标日期'?B.filter(b=>done(b)&&!when(b)):inYear(String(year))
 renderExport()
}
function shiftExportYear(step){
 const years=exportYears()
 const i=years.indexOf(exportState.year)
 const next=years[Math.min(years.length-1,Math.max(0,(i<0?0:i)+step))]
 setExportYear(next)
}
function downloadCanvas(canvas,name){
 const a=document.createElement('a')
 a.download=name
 a.href=canvas.toDataURL('image/png')
 document.body.append(a)
 a.click()
 a.remove()
}
function exportFileName(suffix){
 return 'my-book-shelf-'+String(exportState.label).replace(/[\\/:*?"<>|]/g,'')+suffix+'.png'
}
function saveExportCard(i){
 const canvas=exportState.canvases[i]
 if(canvas)downloadCanvas(canvas,exportFileName('-'+(i+1)))
}
async function saveAllExportCards(){
 for(let i=0;i<exportState.canvases.length;i++){
  saveExportCard(i)
  await new Promise(r=>setTimeout(r,350))
 }
}
function saveJoinedExport(){
 const list=exportState.canvases
 if(!list.length)return
 const canvas=document.createElement('canvas')
 canvas.width=1080
 canvas.height=1350*list.length
 const g=canvas.getContext('2d')
 list.forEach((c,i)=>g.drawImage(c,0,i*1350))
 downloadCanvas(canvas,exportFileName('-long'))
}
function openShelfExport(){
 tip.style.display='none'
 D.className='export'
 const years=exportYears()
 D.innerHTML=`<div class="export-head">
  <strong>my book shelf</strong>
  <div class="export-tools">
   <div class="export-colors" aria-label="背景颜色">${exportColors.map(c=>`<button type="button" class="export-color" data-color="${c}" style="--swatch:${c}" aria-label="背景 ${c}" onclick="setExportColor('${c}')"></button>`).join('')}</div>
   <button type="button" class="export-font" data-font="simple" onclick="setExportFont('simple')">simple</button>
   <button type="button" class="export-font" data-font="serif" onclick="setExportFont('serif')">serif</button>
   <div class="export-years"><button type="button" onclick="shiftExportYear(1)" aria-label="上一年">‹</button><select class="export-year" aria-label="年份" onchange="setExportYear(this.value)">${years.map(v=>`<option value="${v}">${v}</option>`).join('')}</select><button type="button" onclick="shiftExportYear(-1)" aria-label="下一年">›</button></div>
  </div>
 </div>
 <div class="export-cards"></div>
 <div class="export-bottom">
  <p>在手机上，可以长按每张卡片逐张保存。</p>
  <div><button type="button" onclick="saveAllExportCards()">全部保存</button><button type="button" onclick="saveJoinedExport()">连接成一张保存</button></div>
 </div>`
 D.onclick=e=>{if(e.target===D)D.close()}
 D.showModal()
 renderExport()
 const current=renderExport
 window.shelfReady?.then(()=>{if(D.open&&D.classList.contains('export'))current()})
}
function themeVar(name,fallback){
 const value=getComputedStyle(document.documentElement).getPropertyValue(name).trim()
 return value||fallback
}
function loadCoverImage(b){
 const src=b?.cover||window.personalCovers?.[b.id]
 if(!src)return Promise.resolve(null)
 return new Promise(resolve=>{
  const img=new Image()
  img.onload=()=>resolve(img)
  img.onerror=()=>resolve(null)
  img.src=src
 })
}
function wrapCanvasText(g,text,maxWidth){
 const lines=[]
 const keep=/^[。，、；：！？）》」』】,.!?;:]$/
 let line=''
 for(const ch of String(text||'')){
  const next=line+ch
  if(line&&g.measureText(next).width>maxWidth&&!keep.test(ch)){lines.push(line);line=ch===' '?'':ch}
  else line=next
 }
 if(line)lines.push(line)
 return lines
}
function fillTracked(g,text,x,y,tracking){
 let cx=x
 for(const ch of String(text||'')){
  g.fillText(ch,cx,y)
  cx+=g.measureText(ch).width+tracking
 }
 return cx-x
}
function fillStrong(g,text,x,y,maxWidth){
 g.fillText(text,x,y,maxWidth)
 g.save()
 g.lineWidth=Math.max(0.6,g.lineWidth||1)
 g.strokeStyle=g.fillStyle
 g.strokeText(text,x,y,maxWidth)
 g.restore()
}
function drawShareCover(g,b,img,x,y,w){
 const h=w/0.68,{c,ink,accent}=paint(b)
 g.save()
 g.shadowColor='rgba(0,0,0,.14)'
 g.shadowBlur=6
 g.shadowOffsetX=1
 g.shadowOffsetY=3
 g.fillStyle=c
 g.fillRect(x,y,w,h)
 g.restore()
 g.save()
 g.beginPath()
 g.rect(x,y,w,h)
 g.clip()
 if(img){
  const ratio=img.naturalWidth/img.naturalHeight, box=w/h
  let dw=w,dh=h,dx=x,dy=y
  if(ratio>box){dw=h*ratio;dx=x-(dw-w)/2}
  else{dh=w/ratio;dy=y-(dh-h)/2}
  g.drawImage(img,dx,dy,dw,dh)
 }else{
  g.fillStyle=accent
  g.beginPath()
  g.ellipse(x+w*0.5,y+h*0.78,w*0.7,h*0.38,Math.PI/8,0,Math.PI*2)
  g.fill()
  g.fillStyle=ink
  g.textAlign='left'
  g.font='900 '+Math.round(w*0.13)+'px "Songti SC","STSong","宋体-简",serif'
  wrapCanvasText(g,b.title.slice(0,19),w*0.82).slice(0,3).forEach((row,i)=>g.fillText(row,x+w*0.1,y+h*0.16+i*w*0.16))
  g.font=Math.round(w*0.06)+'px "Songti SC","STSong","宋体-简",serif'
  const author=(b.author||'文库').slice(0,12)
  const aw=Math.min(w*0.62,g.measureText(author).width+w*0.08)
  g.fillStyle='#fff'
  g.fillRect(x+w*0.09,y+h*0.86,aw,h*0.08)
  g.fillStyle='#292820'
  g.fillText(author,x+w*0.11,y+h*0.92)
 }
 g.restore()
 return h
}
async function drawAwardsShare(canvas,year){
 const items=candidates(year)
 const covers=await Promise.all(items.map((item,i)=>i<2?loadCoverImage(item.x):null))
 const S=2, font='"Songti SC","STSong","宋体-简","SimSun",serif'
 const bg=themeVar('--bg','#FFFFFF'), heading=themeVar('--heading','#22221f'), text=themeVar('--text','#22221f'), muted=themeVar('--muted','#797973'), rule=themeVar('--line','#aaa')
 const padX=40*S, padTop=28*S, padBottom=28*S, contentW=1244*S, gap=24*S, inset=8*S
 const colW=(contentW-gap*3)/4, innerW=colW-inset*2
 const probe=document.createElement('canvas').getContext('2d')
 const titles=items.map(({x},i)=>!x?'暂无候选':i==2&&!edition?(find(x.books?.[0])?.title||''):(x.title||''))
 const notes=items.map(({note})=>note||'')
 probe.font='700 '+(13*S)+'px '+font
 const titleLines=titles.map(title=>wrapCanvasText(probe,title,innerW))
 probe.font=(13*S)+'px '+font
 const noteLines=notes.map(note=>note?wrapCanvasText(probe,note,innerW):[])
 const titleH=Math.max(1,...titleLines.map(lines=>lines.length))*(21.45*S)
 const noteH=Math.max(0,...noteLines.map(lines=>lines.length))*(21.45*S)
 const headH=26*S+16*S+12*S
 const cardH=9*S+21.45*S+200*S+12*S+titleH+(noteH?8*S+noteH:0)
 const W=contentW+padX*2, H=padTop+headH+cardH+padBottom
 canvas.width=W
 canvas.height=H
 const g=canvas.getContext('2d')
 g.fillStyle=bg
 g.fillRect(0,0,W,H)
 g.fillStyle=heading
 g.font='700 '+(26*S)+'px '+font
 g.textAlign='left'
 g.textBaseline='alphabetic'
 g.lineWidth=1.15*S
 const title=year+' awards'
 fillTracked(g,title,padX,padTop+26*S,-1.3*S)
 g.save()
 g.strokeStyle=heading
 g.lineWidth=0.9*S
 let hx=padX
 for(const ch of title){g.strokeText(ch,hx,padTop+26*S);hx+=g.measureText(ch).width-1.3*S}
 g.restore()
 g.strokeStyle=rule
 g.lineWidth=S
 g.beginPath()
 g.moveTo(padX,padTop+26*S+16*S)
 g.lineTo(padX+contentW,padTop+26*S+16*S)
 g.stroke()
 const top=padTop+headH
 items.forEach((item,i)=>{
  const x=padX+i*(colW+gap), innerX=x+inset
  g.strokeStyle=rule
  g.beginPath()
  g.moveTo(x,top)
  g.lineTo(x+colW,top)
  g.stroke()
  g.fillStyle=text
  g.font='700 '+(13*S)+'px '+font
  g.textAlign='center'
  fillStrong(g,item.name,x+colW/2,top+9*S+13*S)
  const stageTop=top+9*S+21.45*S
  const stageH=200*S
  if(!item.x){
   g.fillStyle=muted
   g.font=(13*S)+'px '+font
   g.fillText('暂无候选',x+colW/2,stageTop+stageH/2)
  }else if(i==2&&!edition){
   g.fillStyle=text
   g.font=(13*S)+'px '+font
   g.textAlign='left'
   const quote=String(item.x.body||'').slice(0,110)
   const lines=wrapCanvasText(g,quote,innerW)
   const lineH=21.45*S
   const shown=lines.slice(0,Math.floor(stageH/lineH))
   const block=shown.length*lineH
   let y=stageTop+(stageH-block)/2+13*S
   shown.forEach(row=>{g.fillText(row,innerX,y);y+=lineH})
  }else if(i==3){
   g.fillStyle=heading
   g.font='700 '+(33*S)+'px '+font
   g.textAlign='center'
   fillStrong(g,item.x.author||'佚名',x+colW/2,stageTop+stageH/2+10*S,innerW)
  }else{
   const coverW=100*S
   const coverH=coverW/0.68
   drawShareCover(g,item.x,covers[i],x+(colW-coverW)/2,stageTop+(stageH-coverH)/2,coverW)
  }
  g.fillStyle=text
  g.font='700 '+(13*S)+'px '+font
  g.textAlign='center'
  let y=stageTop+stageH+12*S+13*S
  titleLines[i].forEach(row=>{fillStrong(g,row,x+colW/2,y,innerW);y+=21.45*S})
  if(noteLines[i].length){
   g.fillStyle=muted
   g.font=(13*S)+'px '+font
   g.textAlign='left'
   y+=8*S
   noteLines[i].forEach(row=>{g.fillText(row,innerX,y);y+=21.45*S})
  }
 })
 return canvas
}
const awardsShareState={year:'',full:null,squares:[]}
function awardShareTitle(item,i){
 if(!item?.x)return '暂无候选'
 if(i==2&&!edition)return find(item.x.books?.[0])?.title||''
 return item.x.title||''
}
function drawAwardSquare(canvas,year,index,item,cover){
 const font='"Songti SC","STSong","宋体-简","SimSun",serif'
 const bg=themeVar('--bg','#FFFFFF'), heading=themeVar('--heading','#22221f'), text=themeVar('--text','#22221f'), muted=themeVar('--muted','#797973'), rule=themeVar('--line','#aaa')
 const size=1080, pad=88, inner=size-pad*2
 canvas.width=size
 canvas.height=size
 const g=canvas.getContext('2d')
 g.fillStyle=bg
 g.fillRect(0,0,size,size)
 g.strokeStyle=rule
 g.lineWidth=2
 g.beginPath()
 g.moveTo(pad,pad)
 g.lineTo(size-pad,pad)
 g.stroke()
 g.fillStyle=text
 g.font='700 28px '+font
 g.textAlign='center'
 g.textBaseline='alphabetic'
 fillStrong(g,item.name,size/2,pad+42)
 const stageTop=pad+72, stageH=620
 if(!item.x){
  g.fillStyle=muted
  g.font='28px '+font
  g.fillText('暂无候选',size/2,stageTop+stageH/2)
 }else if(index==2&&!edition){
  g.fillStyle=text
  g.font='30px '+font
  g.textAlign='left'
  const quote=String(item.x.body||'').slice(0,110)
  const lines=wrapCanvasText(g,quote,inner-24)
  const lineH=52
  const shown=lines.slice(0,Math.floor(stageH/lineH))
  let y=stageTop+(stageH-shown.length*lineH)/2+30
  shown.forEach(row=>{g.fillText(row,pad+12,y);y+=lineH})
 }else if(index==3){
  g.fillStyle=heading
  g.font='700 72px '+font
  g.textAlign='center'
  fillStrong(g,item.x.author||'佚名',size/2,stageTop+stageH/2+18,inner)
 }else{
  const coverW=280
  const coverH=coverW/0.68
  drawShareCover(g,item.x,cover, (size-coverW)/2, stageTop+(stageH-coverH)/2, coverW)
 }
 g.fillStyle=text
 g.font='700 30px '+font
 g.textAlign='center'
 const title=awardShareTitle(item,index)
 const titleLines=wrapCanvasText(g,title,inner)
 let y=stageTop+stageH+48
 titleLines.slice(0,2).forEach(row=>{fillStrong(g,row,size/2,y,inner);y+=42})
 if(item.note){
  g.fillStyle=muted
  g.font='26px '+font
  g.textAlign='left'
  wrapCanvasText(g,item.note,inner).slice(0,3).forEach(row=>{g.fillText(row,pad,y+8);y+=38})
 }
 g.fillStyle=muted
 g.font='24px '+font
 g.textAlign='center'
 g.fillText(year+' awards',size/2,size-52)
 return canvas
}
function awardSquareName(year,index){
 return String(year)+'-awards-'+(index+1)+'-'+names[index]+'.png'
}
function saveAwardsShare(){
 if(awardsShareState.full)downloadCanvas(awardsShareState.full,String(awardsShareState.year||ay)+'-awards.png')
}
function saveAwardSquare(i){
 const canvas=awardsShareState.squares[i]
 if(canvas)downloadCanvas(canvas,awardSquareName(awardsShareState.year||ay,i))
}
async function saveAllAwardSquares(){
 for(let i=0;i<awardsShareState.squares.length;i++){
  saveAwardSquare(i)
  await new Promise(r=>setTimeout(r,350))
 }
}
async function openAwardsShare(year=ay){
 tip.style.display='none'
 D.className='export awards-share'
 D.innerHTML=`<div class="export-head"><strong>${esc(year)} awards</strong><button type="button" onclick="D.close()">×</button></div>
 <div class="awards-share-preview">正在生成分享图…</div>
 <div class="export-cards awards-share-cards"></div>
 <div class="export-bottom"><p>整图按奖项页样式生成，每一块另存为 1:1 图片。手机上可以长按保存。</p><div><button type="button" onclick="saveAwardsShare()">下载整图</button><button type="button" onclick="saveAllAwardSquares()">保存全部方图</button></div></div>`
 D.onclick=e=>{if(e.target===D)D.close()}
 D.showModal()
 const items=candidates(year)
 const covers=await Promise.all(items.map((item,i)=>i<2?loadCoverImage(item.x):null))
 const canvas=document.createElement('canvas')
 await drawAwardsShare(canvas,year)
 if(!D.open||!D.classList.contains('awards-share'))return
 awardsShareState.year=String(year)
 awardsShareState.full=canvas
 awardsShareState.squares=[]
 const preview=D.querySelector('.awards-share-preview')
 const img=document.createElement('img')
 img.alt=year+' awards'
 img.src=canvas.toDataURL('image/png')
 preview.replaceChildren(img)
 const holder=D.querySelector('.awards-share-cards')
 items.forEach((item,i)=>{
  const square=document.createElement('canvas')
  drawAwardSquare(square,year,i,item,covers[i])
  awardsShareState.squares.push(square)
  const card=document.createElement('div')
  card.className='export-card awards-share-card'
  const shot=document.createElement('img')
  shot.alt=year+' '+item.name
  shot.src=square.toDataURL('image/png')
  card.append(shot)
  const foot=document.createElement('div')
  foot.className='export-card-foot'
  foot.innerHTML=`<span>${esc(item.name)}</span><button type="button" onclick="saveAwardSquare(${i})">保存</button>`
  card.append(foot)
  holder.append(card)
 })
}
function poster(award,t=ay){
if(award){
 openAwardsShare(t)
 return
}
const group=typeof t==='number'?shelfGroups[t]:null
exportState.custom=false
if(group){
 exportState.label=group.name
 exportState.books=group.books
 exportState.custom=shelfGroup!=='year'
 if(/^\d{4}$/.test(group.name))exportState.year=group.name
}else if(t===ay&&shelfGroup!=='year'&&(!single||single==='shelf')){
 exportState.label=(shelfViews.find(([id])=>id===shelfGroup)||[])[1]||String(t)
 exportState.books=[...new Map(shelfGroups.flatMap(g=>g.books).map(b=>[b.id,b])).values()].sort(byDate)
 exportState.custom=true
}else{
 exportState.label=String(t)
 exportState.books=t=='未标日期'?B.filter(b=>done(b)&&!when(b)):inYear(t)
 if(/^\d{4}$/.test(String(t)))exportState.year=String(t)
}
openShelfExport()
}

const views={today,calendar,favorites,awards,shelf:shelves}, params=new URLSearchParams(location.search),single=Object.keys(views).find(k=>params.has(k)),secret=location.hash.slice(1)
let initial=true,edition='',goals={}
function render(){
hidePreview()
if(initial){
 initial=false
 let recent=B.filter(done).map(when).filter(d=>d.length===10).sort().pop()
 if(recent&&recent.slice(0,7)<date().slice(0,7)){year=+recent.slice(0,4);month=+recent.slice(5,7)-1}
}
document.body.className=(single?'single':'')+(edition?' connected':'')
$('nav').innerHTML='<small>'+(live?(edition||'Notion')+' · 只读':window.personal?'我的图书馆 · 只读':'节选书单 · 只读预览')+'</small>'+themeSwitch()+(window.personal&&!live?'':btn(live?'组件链接':'连接 Notion','setup()')+(live?btn('↻','sync()','刷新'):''))
$('main').innerHTML=Object.entries(views).filter(([k])=>!single||k==single).map(([k,v])=>'<section id="'+k+'">'+v()+'</section>').join('')
window.shelfReady=bindShelves()
}
function hidePreview(){
 tip.style.display='none'
 calendarHighlight(null)
}
function previewBook(target,x,y){
 const b=find(target?.dataset.id)
 if(!b||D.open){hidePreview();return}
 const calendar=target.closest('.day')
 calendarHighlight(calendar?b.id:null)
 tip.classList.add('cover-only')
 tip.innerHTML=cover(b,'100%',true)
 tip.style.display='block'
 tintNote(tip,b)
 const img=tip.querySelector('img')
 if(img&&!img.complete)img.addEventListener('load',()=>tintNote(tip,b),{once:true})
 const tw=tip.offsetWidth, th=tip.offsetHeight
 tip.style.left=Math.max(6,Math.min(innerWidth-tw-22,x+tw+16>innerWidth?x-tw-12:x+18))+'px'
 tip.style.top=Math.max(6,Math.min(innerHeight-th-18,y-60))+'px'
}
document.addEventListener('pointerover',e=>{
 const item=e.target.closest('[data-id]')
 if(e.pointerType==='touch'||!item||item.matches('.spine'))return
 if(item.contains(e.relatedTarget))return
 if(item.classList.contains('bar')&&e.relatedTarget?.closest?.('.bar')?.dataset.id===item.dataset.id)return
 previewBook(item,e.clientX,e.clientY)
})
document.addEventListener('pointerout',e=>{
 const item=e.target.closest('[data-id]')
 if(!item||item.contains(e.relatedTarget))return
 if(item.classList.contains('bar')&&e.relatedTarget?.closest?.('.bar')?.dataset.id===item.dataset.id)return
 hidePreview()
})
document.addEventListener('focusin',e=>{
 if(!e.target.matches('.bar:focus-visible'))return
 const r=e.target.getBoundingClientRect();previewBook(e.target,r.left+r.width/2,r.top)
})
document.addEventListener('focusout',e=>{if(e.target.matches('.bar'))hidePreview()})
document.addEventListener('scroll',hidePreview,true)
window.addEventListener('blur',hidePreview)
async function api(payload){let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,secret})});if(!r.ok)throw Error((await r.json()).error||'连接失败');return r.json()}
function setup(){
if(location.protocol=='file:'){window.open('https://fishbook-library.steady-ridge-5335.chatgpt.site/?setup');return}

if(live){
 const labels=['总览','今日阅读','阅读日历',edition?'我的藏书':'收藏与摘录','年度奖项','历年书架']
 modal('嵌入我的图书馆',`<p>${edition?esc(edition)+' · '+B.length+' 本 · '+B.filter(b=>b.start).length+' 本有阅读时间':'已连接图书与摘录'}</p>
 <p>复制下方链接，在自己的 Notion 私密页面输入 /embed，粘贴并确认。</p>
 <small>请勿公开链接。持有者可查看阅读数据、设置组件偏好或注销连接。</small>`+
 labels.map((s,i)=>'<div class="copyrow">'+field(s,'url',location.origin+'/'+(i?'?'+Object.keys(views)[i-1]:'')+location.hash,'text','readonly onclick="this.select()"')+btn('复制','copyWidget(this)')+'</div>').join('')+btn('注销全部组件链接','disconnect()'),null,'connect')
 return
}
modal('连接我的图书馆',`<small>bookshelf　·　bookshelf2025　·　douban250</small>
<p><b>01　复制模板</b><br>在自己的工作区打开副本。旧版请在图书库添加日期属性「阅读时间」。</p>
<p><b>02　授权两个原数据库</b><br>创建内部集成，仅开启读取内容，关闭插入和更新权限。然后在「所有图书」和「读书统计」原库右上角的 ••• → 连接，分别添加它。<br>${notionLink("my-integrations","Notion 开发者设置")}</p>
<p><b>03　生成专属链接</b><br>自动识别版本。网站加密保存密钥用于同步，请使用仅授权这两个库的专用密钥。</p>`+field('内部集成密钥','token','','password','required autocomplete=off')+field('连接多套时填写「所有图书」原库链接','source','','url'),async x=>{let r=await api({kind:'connect',...x});location.replace('/?links#'+r.secret)},'connect')
D.querySelector('.primary').textContent='连接并生成组件链接'
}
async function copyWidget(button){
 const input=button.parentElement.querySelector('input')
 input.select()
 try{await navigator.clipboard.writeText(input.value);button.textContent='已复制'}catch{button.textContent='请手动复制'}
}
async function disconnect(){if(confirm('所有设备的链接将失效，Notion 内容保留。')){await api({kind:'delete'});location.replace('/')}}
async function sync(){try{let r=await api({kind:'load'});if(D.open)return;B=r.books;cleanTitles(B);Q=r.quotes;live=true;edition=r.edition||'';goals=r.goals||{}
 if(edition){names[2]='年度长篇';if(edition==='douban250'&&shelfGroup==='language')shelfGroup='year'}
 for(const k of Object.keys(data))if(/^award|^goal$/.test(k))delete data[k]
 Object.assign(data,r.prefs,{review:r.review});if(!edition&&!r.review)B.forEach(b=>b.review=localStorage.getItem('review'+b.id)||'');render()}catch(e){$('main').textContent='同步失败 · '+e.message+'。请刷新重试或重新连接。';$('nav').innerHTML=themeSwitch()+'<a href="/?setup">重新连接</a>'}}
if(/^[a-f0-9]{64}$/.test(secret)){$('main').textContent='正在读取你的 Notion 图书馆…';sync().then(()=>{if(live&&params.has('links'))setup()});let last=Date.now()
 const refresh=()=>{if(live&&!document.hidden&&!D.open&&Date.now()-last>=300000){last=Date.now();sync()}}
 setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh)}else{render();if(params.has('setup'))setup()}

