const swatches=new Map()
function binding(b){
 const {n,c,accent}=paint(b),seed=Math.imul(n^(n>>>16),0x45d9f3b)>>>0
 const w=Math.round(Math.min(18,11+Math.sqrt(b.pages||220)*.22+seed%3-1))
 const rgb=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16))
 const base=rgb(c),detail=rgb(accent)
 return {w,h:146+(seed>>>6)%43,kind:(seed>>>14)%24,c,ink:legible(base,detail),trim:accent,stamp:legible(detail,base),share:.24,...swatches.get(b.id)}
}
// Group nearby colours in OKLab, counting each opaque pixel equally.
const linear=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
function lab(rgb){
 const [r,g,b]=rgb.map(v=>linear[v])
 const l=Math.cbrt(.41222*r+.53633*g+.05145*b)
 const m=Math.cbrt(.21190*r+.68070*g+.10740*b)
 const s=Math.cbrt(.08830*r+.28172*g+.62998*b)
 return [.21045*l+.79362*m-.00407*s,1.978*l-2.429*m+.451*s,.0259*l+.7828*m-.8087*s]
}
function luminance([r,g,b]){return .2126*linear[r]+.7152*linear[g]+.0722*linear[b]}
function coverInk(base,preferred,palette=[],px=[]){
 const x=luminance(base)
 const contrast=color=>{
  const y=luminance(color)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
 }
 // Try the second colour, then the remaining cover colours by area.
 for(const color of [preferred,...palette]){
  if(contrast(color)>=4.5)return {color:'rgb('+color+')',adjusted:false}
 }
 // Thin lettering may occupy too little area to survive clustering.
 let best=preferred,score=contrast(best)
 for(let i=0;i<px.length;i+=4){
  if(px[i+3]<128)continue
  const color=[px[i],px[i+1],px[i+2]],ratio=contrast(color)
  if(ratio>score){best=color;score=ratio}
 }
 if(score>=4.5)return {color:'rgb('+best+')',adjusted:false}
 // Keep the sampled hue and change brightness only as far as needed.
 const target=x>.179?0:255
 for(let step=1;step<=100;step++){
  const color=best.map(v=>Math.round(v+(target-v)*step/100))
  if(contrast(color)>=4.5)return {color:'rgb('+color+')',adjusted:true}
 }
}
function legible(base,preferred){return coverInk(base,preferred).color}
function dominantPair(px){
 const bins=new Map()
 for(let i=0;i<px.length;i+=4){
  if(px[i+3]<128)continue
  const r=px[i],g=px[i+1],b=px[i+2],key=(r>>4)*256+(g>>4)*16+(b>>4)
  let v=bins.get(key)
  if(!v){v={sum:[0,0,0],count:0};bins.set(key,v)}
  v.sum[0]+=r;v.sum[1]+=g;v.sum[2]+=b;v.count++
 }
 const sorted=(a,b)=>b.count-a.count
 const mean=v=>v.sum.map(n=>Math.round(n/v.count))
 const groups=[]
 for(const bin of [...bins.values()].sort(sorted)){
  const p=lab(mean(bin))
  let near,dist=.105**2
  for(const v of groups){
   const d=(v.p[0]-p[0])**2+(v.p[1]-p[1])**2+(v.p[2]-p[2])**2
   if(d<dist){near=v;dist=d}
  }
  if(!near){groups.push({...bin,p});continue}
  near.count+=bin.count
  for(let j=0;j<3;j++)near.sum[j]+=bin.sum[j]
  near.p=lab(mean(near))
 }
 const [first,second]=groups.sort(sorted)
 if(!first)return
 const base=mean(first)
 const other=second?mean(second):base.map(x=>Math.round(x*.55+(luminance(base)>.35?0:114)))
 const titleInk=coverInk(base,second?other:base,groups.slice(2).map(mean),px)
 return {c:'rgb('+base+')',trim:'rgb('+other+')',ink:titleInk.color,adjusted:titleInk.adjusted,stamp:legible(other,base),
  share:second?second.count/(first.count+second.count):.15,paired:!!second,tones:groups.slice(2,9).map(mean)}
}
function sampleCover(img){
 const el=document.createElement('canvas');el.width=96;el.height=128
 const ctx=el.getContext('2d');ctx.imageSmoothingEnabled=false
 ctx.drawImage(img,0,0,el.width,el.height)
 return dominantPair(ctx.getImageData(0,0,el.width,el.height).data)
}
function parseColor(color){
 if(!color)return [180,180,180]
 if(color.startsWith('#'))return color.slice(1).match(/../g).map(v=>parseInt(v,16))
 return (color.match(/\d+/g)||['180','180','180']).slice(0,3).map(Number)
}
function rgbToHsl([r,g,b]){
 r/=255;g/=255;b/=255
 const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2
 if(max===min)return [0,0,l]
 const d=max-min,s=l>.5?d/(2-max-min):d/(max+min)
 const h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4
 return [h*60,s,l]
}
function hslToRgb(h,s,l){
 h=((h%360)+360)%360
 const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h/60%2-1)),m=l-c/2
 const p=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x]
 return p.map(v=>Math.round((v+m)*255))
}
function contrastRatio(a,b){
 const x=luminance(a),y=luminance(b)
 return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
// Hue windows and relative frequencies for a whole displayed shelf.
const schemes=[[0,30,.4],[30,60,.3],[90,150,.2],[150,180,.1]]
const shelfColors=new Map()
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const hueDelta=(a,b)=>(b-a+540)%360-180
const paperSwatches=['#B65348','#D7AD50','#526F91','#638474','#C78794','#897795'].map(c=>rgbToHsl(parseColor(c)))
function paperColor(rgb){
 const [h,s,l]=rgbToHsl(rgb)
 if(l>.93||l<.08||s<.07){
  const t=clamp((l-.04)/.92,0,1)
  return [41,43,43].map((v,i)=>Math.round(v+([243,237,225][i]-v)*t))
 }
 const ref=paperSwatches.reduce((a,b)=>Math.abs(hueDelta(h,a[0]))<Math.abs(hueDelta(h,b[0]))?a:b)
 const f=.15+.48*Math.max(0,s-.28)
 return hslToRgb(h+hueDelta(h,ref[0])*.22,s*(1-f)*.83+ref[1]*f,clamp(l*.73+ref[2]*.27,.19,.88))
}
function coverTraits(b){
 const {c,trim,ink,tones=[]}=binding(b)
 const base=paperColor(parseColor(c)),[h,s,l]=rgbToHsl(base)
 const second=rgbToHsl(parseColor(trim))
 const neutral=Math.max(...base)-Math.min(...base)<18
 const sourceHue=neutral?(second[1]>.12?second[0]:34):h
 const delta=hueDelta(sourceHue,second[0])
 return {id:b.id,base,h:sourceHue,s,l,second,delta,angle:Math.abs(delta),neutral,tones:[parseColor(ink),...tones]}
}
function bookColors(t,k){
 const [lo,hi]=schemes[k]
 const angle=clamp(t.angle,lo+3,hi-3)
 const h=t.h+(t.delta<0?-angle:angle)
 const light=t.l>.55
 const depth=clamp(t.second[2],light?.26:.63,light?.47:.81)
 const sat=clamp(t.second[1]*.34+t.s*.19,.14,t.neutral?.23:k<2?.36:.41)
 const band=hslToRgb(h,sat,depth)
 const shades=t.tones.map(paperColor).map(rgb=>{
  const [h,s,l]=rgbToHsl(rgb)
  return hslToRgb(h,Math.min(s,.35),l)
 })
 const ink=[band,...shades].find(v=>contrastRatio(t.base,v)>=5.25)||
  parseColor(coverInk(t.base,shades[0]).color)
 const limit=luminance(t.base)>.179?0:255
 for(let i=0;i<20&&contrastRatio(t.base,ink)<5.25;i++){
  for(let j=0;j<3;j++)ink[j]=Math.round(ink[j]*.88+limit*.12)
 }
 const stamp=parseColor(legible(band,t.base))
 return {base:t.base,band,ink,stamp,k}
}
let harmony=true
try{harmony=localStorage.getItem('fishbook.shelfHarmony')!=='off'}catch{}
function toggleHarmony(control){
 harmony=!harmony
 control.setAttribute('aria-checked',String(harmony))
 try{localStorage.setItem('fishbook.shelfHarmony',harmony?'on':'off')}catch{}
 coordinateShelves()
 for(const btn of document.querySelectorAll('.spine')){
  const g=btn.firstChild.getContext('2d')
  g.setTransform(2,0,0,2,0,0)
  drawSpine(g,find(btn.dataset.id))
 }
}
function harmonize(rows,books){
 // Pick the least chromatic candidate in each 4–7 book interval.
 const quiet=new Set()
 for(let prev=-1;prev+4<rows.length;){
  let pick=prev+4
  for(let i=pick+1;i<=Math.min(prev+7,rows.length-1);i++)
   if(rows[i].s<rows[pick].s)pick=i
  quiet.add(pick);prev=pick
 }
 const vivid=rows.map(t=>t.s>.38&&t.l>.17&&t.l<.87)
 const result=[]
 rows.forEach((t,i)=>{
  const a=result[i-1],b=result[i-2],calm=quiet.has(i)
  const middle=vivid[i-1]&&vivid[i]&&vivid[i+1]
  let style=calm?0:1+binding(books[i]).kind%3
  if(a&&b&&a.style===style&&b.style===style)style=1+style%3
  let [h,s,l]=rgbToHsl(t.base)
  const factor=calm?.55:middle?.66:1
  s*=factor
  const change=a?Math.hypot(...lab(a.base).map((v,j)=>v-lab(t.base)[j])):1
  const streak=b&&[a.l,b.l,l].every(v=>v>.65)?-1:b&&[a.l,b.l,l].every(v=>v<.38)?1:0
  if(change<.105||streak){
   const direction=change<.105?(a.l>.8?-1:a.l<.24?1:a.l>.57?1:-1):streak
   const target=change<.105?a.l+direction*.13:Math.abs(l-a.l)>.16?l:l+direction*.095
   l=clamp(l+clamp(target-l,-.145,.145),.11,.955)
  }
  const base=hslToRgb(h,s,l)
  result.push({...t,base,s,l,style,calm,middle,factor})
 })
 return result
}
// Allocate accents to books whose covers support them, keeping adjacent ink quiet.
const press=['#292824','#F3EBDD','#513D32','#293E50','#30483C','#713B40','#49394F','#CEAA68'].map(parseColor)
function printTitles(rows){
 const selected=new Map()
 function choose(candidates,limit){
  for(const v of candidates.sort((a,b)=>b.score-a.score)){
   if(!limit)break
   if([v.i-1,v.i,v.i+1].some(j=>selected.has(j)))continue
   selected.set(v.i,v);limit--
  }
 }
 const gold=[],colors=[],accent=[]
 rows.forEach((t,i)=>{
  const ratio=ink=>contrastRatio(t.base,ink)
  if(ratio(press[7])>=4.8)gold.push({i,ink:press[7],type:'gold',score:ratio(press[7])})
  if(t.calm)return
  const tones=[...t.tones,hslToRgb(...t.second),t.base]
  const source=tones.find(v=>rgbToHsl(v)[1]>.19&&ratio(v)>3)||tones.find(v=>rgbToHsl(v)[1]>.2)
  const hue=source?rgbToHsl(source)[0]:t.h
  const strength=source?rgbToHsl(source)[1]:0
  const d=v=>Math.abs(hueDelta(hue,rgbToHsl(v)[0]))
  const closest=press.slice(2,7).sort((a,b)=>d(a)-d(b))[0]
  if(ratio(closest)>=5)colors.push({i,ink:closest,type:'classic',score:strength+ratio(closest)/20-d(closest)/90})
  if(source){
   const ink=hslToRgb(hue,.47,luminance(t.base)>.18?.29:.84)
   if(ratio(ink)>=5)accent.push({i,ink,type:'cover',score:strength+ratio(ink)/20})
  }
 })
 choose(gold,Math.round(rows.length*.03))
 choose(accent,Math.round(rows.length*.07))
 choose(colors,Math.round(rows.length*.20))
 rows.forEach((t,i)=>{
  const item=shelfColors.get(t.id)
  const dark=luminance(t.base)<.179
  const pick=selected.get(i)
  const preferred=pick?.ink||press[dark?1:0]
  let ink=preferred
  for(let n=1;n<=20&&contrastRatio(t.base,ink)<5;n++){
   ink=preferred.map(v=>Math.round(v+(dark?255-v:-v)*n/20))
  }
  item.ink=ink
  item.print=pick?.type||(dark?'ivory':'charcoal')
 })
}
function planColors(books){
 const rows=books.map(coverTraits)
 const exact=schemes.map(s=>s[2]*rows.length),left=exact.map(Math.floor)
 const order=[0,1,2,3].sort((a,b)=>(exact[b]-left[b])-(exact[a]-left[a]))
 for(let j=0,n=rows.length-left.reduce((a,b)=>a+b,0);j<n;j++)left[order[j]]++
 // Reserve rare accents for the closest cover pairs. Discourage consecutive vivid bindings.
 const chosen=new Map()
 for(const k of [3,2,1,0]){
  const [lo,hi]=schemes[k]
  while(left[k]-->0){
   let score=Infinity,index=-1
   rows.forEach((t,i)=>{
    if(chosen.has(i))return
    const adjacent=[chosen.get(i-1),chosen.get(i+1)]
    const cost=Math.max(0,lo-t.angle,t.angle-hi)+
     (k>=2?((t.neutral?48:0)+30*(1-t.second[1])+60*adjacent.filter(x=>x>=2).length):0)
    if(cost<score){score=cost;index=i}
   })
   chosen.set(index,k)
  }
 }
 const adjusted=harmony?harmonize(rows,books):rows
 adjusted.forEach((t,i)=>{
  const colors=bookColors(t,chosen.get(i))
  if(harmony)Object.assign(colors,{style:t.style,calm:t.calm,middle:t.middle,factor:t.factor})
  shelfColors.set(t.id,colors)
 })
 if(harmony)printTitles(adjusted)
}
function coordinateShelves(){
 shelfColors.clear()
 for(const row of document.querySelectorAll('.shelf')){
  planColors([...row.querySelectorAll('.spine')].map(btn=>find(btn.dataset.id)).filter(Boolean))
 }
}
const spineFonts=['"Songti SC"','"Kaiti SC"','"STKaiti"','"Heiti SC"','"PingFang SC"','"Hiragino Sans GB"','"Yuanti SC"','"STFangsong"','"Hannotate SC"','"Weibei SC"','"Libian SC"','"Xingkai SC"','"Wawati SC"','"Yuppy SC"','"HanziPen SC"','"Baoli SC"']
function spineFont(b){
 const n=[...String(b.id)].reduce((v,c)=>(v*33+c.charCodeAt(0))>>>0,0)
 return spineFonts[n%spineFonts.length]
}
const spineImages=new Map()
function spine(b){
 const {w,h}=binding(b)
 return `<div class="volume" style="--w:${w}px;--h:${h}px;--face:${Math.round(h*.68)}px"><button class="spine" data-id="${esc(b.id)}" aria-label="${esc(b.title)}" aria-expanded="false" onclick="turnBook(this)"><canvas width="${w*2}" height="${h*2}"></canvas></button></div>`
}
function foldBook(volume){
 if(!volume)return
 volume.classList.remove('unfold')
 volume.querySelector('.spine').setAttribute('aria-expanded','false')
 clearTimeout(volume.cleanup)
 volume.cleanup=setTimeout(()=>volume.querySelector('.book-face')?.remove(),500)
}
function shelfBookInfo(b){
 const date=String(b.end||b.start||b.year||'').replaceAll('-','.')
 const facts=[b.pages&&b.pages+' 页',date].filter(Boolean)
 const rating=Math.min(5,Math.max(0,Math.round(b.rating||0)))
 const stars=rating?Array.from({length:5},(_,i)=>`<svg viewBox="-11 -11 22 22" opacity="${i<rating?1:.16}"><use href="#rating-star"/></svg>`).join(''):''
 return `<span class="book-info">
  <span class="book-byline">
   <strong>${esc(b.title)}</strong>
   ${b.author?`<span class="book-writer">${esc(b.author)}</span>`:''}
  </span>
  <span class="book-facts">
   ${b.publisher?`<span class="book-press">${esc(b.publisher)}</span>`:''}
   ${facts.map(f=>`<span>${esc(f)}</span>`).join('')}
  </span>
  <span class="book-actions">
   ${stars?`<span class="book-score" role="img" aria-label="${rating} 星">${stars}</span>`:''}
   <span class="book-more">详情<svg width="17" height="14" viewBox="0 0 17 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1 7h14m-5-5 5 5-5 5"/></svg></span>
  </span>
 </span>`
}
function turnBook(button){
 const volume=button.parentElement,row=volume.parentElement,b=find(button.dataset.id)
 if(volume.classList.contains('unfold')){foldBook(volume);return}
 foldBook(row.querySelector('.unfold'))
 clearTimeout(volume.cleanup)
 if(!volume.querySelector('.book-face')){
  volume.insertAdjacentHTML('beforeend',`<button class="book-face" aria-label="查看详情 · ${esc(b.title)}" onclick="showBook(this.previousElementSibling.dataset.id)">${cover(b,'var(--face)')}${shelfBookInfo(b)}</button>`)
 }
 const face=volume.querySelector('.book-face')
 face.tabIndex=0
 const width=Math.min(row.clientWidth-10,parseFloat(volume.style.getPropertyValue('--face'))+198)
 volume.style.setProperty('--spread',width+'px')
 const left=volume.getBoundingClientRect().left-row.getBoundingClientRect().left
 volume.classList.add('unfold')
 button.setAttribute('aria-expanded','true')
 if(left<0||left+width>row.clientWidth){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const start=performance.now()
  function reveal(now){
   if(!volume.isConnected||!volume.classList.contains('unfold'))return
   const x=volume.getBoundingClientRect().left-row.getBoundingClientRect().left
   row.scrollLeft+=Math.min(0,x-4)+Math.max(0,x+volume.offsetWidth+4-row.clientWidth)
   if(!reduced&&now-start<530)requestAnimationFrame(reveal)
  }
  requestAnimationFrame(reveal)
 }
}
document.addEventListener('click',e=>{
 if(e.target.closest('dialog,.volume')||document.querySelector('dialog[open]'))return
 document.querySelectorAll('.volume.unfold').forEach(foldBook)
})
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return
 const v=e.target.closest('.volume')
 if(e.key==='Escape'){
  document.querySelectorAll('.volume.unfold').forEach(foldBook)
  v?.querySelector('.spine').focus({preventScroll:true})
 }
 if(!v||!['ArrowLeft','ArrowRight'].includes(e.key))return
 const next=(e.key==='ArrowLeft'?v.previousElementSibling:v.nextElementSibling)?.querySelector('.spine')
 if(next){e.preventDefault();next.focus({preventScroll:true});turnBook(next)}
})
// Find a narrow slice with broad shapes at the ends, away from dense type.
const crops=new WeakMap()
function coverSlice(img){
 if(crops.has(img))return crops.get(img)
 const canvas=document.createElement('canvas')
 canvas.width=24;canvas.height=32
 const ctx=canvas.getContext('2d')
 ctx.drawImage(img,0,0,24,32)
 const data=ctx.getImageData(0,0,24,32).data
 let best=-Infinity,offset=0
 for(let x=0;x<=19;x++){
  let score=0
  for(let y=0;y<29;y++){
   const a=(24*y+x)*4,outer=y<8||y>20
   for(let c=0;c<3;c++){
    const dy=Math.abs(data[a+c]-data[a+288+c])
    const dx=Math.abs(data[a+c]-data[a+16+c])
    score+=(outer?1:-.18)*Math.min(100,dy+dx*.4)
   }
  }
  if(score>best){best=score;offset=x/24}
 }
 crops.set(img,offset)
 return offset
}
function drawSpine(g,b){
 const {w,h}=binding(b),m=w/2,img=spineImages.get(b.id)
 const {base,ink,style,factor=1}=shelfColors.get(b.id)||bookColors(coverTraits(b),0)
 const color=v=>'rgb('+v+')'
 const title=(b.title||'').replace(/\s*[（(].*?[）)]$/,'').trim()||b.title||'',top=10,space=h-20
 g.save();g.beginPath();g.rect(0,0,w,h);g.clip()
 g.fillStyle=color(base);g.fillRect(0,0,w,h)
 if(img?.naturalWidth){
  g.save()
  const width=img.naturalWidth,scale=Math.hypot(g.getTransform().a,g.getTransform().b)
  g.globalAlpha=[.32,.78,.68,.73][style]??.78
  g.filter='blur('+Math.max(.6,scale*1.25)+'px) saturate('+82*factor+'%)'
  g.drawImage(img,width*coverSlice(img),0,width*5/24,img.naturalHeight,-4,-4,w+8,h+8)
  g.restore()
  const veil=g.createLinearGradient(0,0,0,h)
  const half=Math.min(.39,Math.max(.09,title.length*(/^[ -~]+$/.test(title)?5:11)/(2*h)))
  for(const [pos,alpha] of [[0,0],[Math.max(.01,.5-half-.13),.03],[.5-half,.65],[.5,.75],[.5+half,.65],[Math.min(.99,.5+half+.13),.03],[1,0]])
   veil.addColorStop(pos,'rgba('+base+','+alpha+')')
  g.fillStyle=veil;g.fillRect(0,0,w,h)
 }
 // Alternate plain paper, edge piping and a fine pair of end rules.
 if(style===2||style===3){
  g.save();g.fillStyle=color(ink);g.globalAlpha=.32
  if(style===2)g.fillRect(1.4,0,.7,h)
  else for(const y of [4,h-5])g.fillRect(1.5,y,w-3,.75)
  g.restore()
 }
 const shade=g.createLinearGradient(0,0,w,0)
 shade.addColorStop(0,'#241a1330');shade.addColorStop(.15,'#ffffff21');shade.addColorStop(.32,'#ffffff00');shade.addColorStop(.77,'#ffffff00');shade.addColorStop(1,'#24160835')
 g.fillStyle=shade;g.fillRect(0,0,w,h)
 g.fillStyle='#3e231508';for(let j=1;j<h;j+=2.5)g.fillRect(0,j,w,.5)
 g.fillStyle=color(ink);g.textAlign='center';g.textBaseline='middle'
 g.shadowColor=color(base);g.shadowBlur=harmony?.55:1.5
 const normal=Math.max(7,Math.min(9,w-4))
 const long=harmony&&!/^[ -~]+$/.test(title)&&Array.from(title).length*(normal+1)>space
 const size=long?Math.max(7.5,space/Array.from(title).length-.65):normal
 const weight=harmony&&luminance(base)>.38?500:600
 g.font=weight+' '+size+'px '+spineFont(b)+',"Songti SC",serif'
 if(/^[ -~]+$/.test(title)){
  g.save();g.translate(m,top+Math.max(0,(space-g.measureText(title).width)/2));g.rotate(Math.PI/2);g.textAlign='left';g.fillText(title,0,0,space);g.restore()
 }else{
  const letters=Array.from(title),cap=Math.max(1,Math.floor(space/(size+(long?.5:1)))),chars=letters.length>cap?letters.slice(0,cap-1).concat('…'):letters
  const step=Math.min(size+2,space/chars.length),start=top+Math.max(0,(space-chars.length*step)/2)
  chars.forEach((ch,i)=>g.fillText(ch,m,start+step/2+i*step,w-2))
 }
 g.restore()
}
const sampled=new Map()
function bindShelves(){
 coordinateShelves()
 const jobs=[],targets=new Map()
 for(const node of document.querySelectorAll('.bar,.spine')){
  const id=node.dataset.id
  if(!targets.has(id))targets.set(id,[])
  targets.get(id).push(node)
 }
 for(const [id,nodes] of targets){
  const book=find(id),src=book.cover||window.personalCovers?.[id]
  const redraw=()=>{
   const {c,trim,ink}=binding(book)
   const brightness=color=>luminance(color.startsWith('#')?color.slice(1).match(/../g).map(v=>parseInt(v,16)):color.match(/\d+/g).map(Number))
   const tone=brightness(c)<.66?c:brightness(trim)<.66?trim:ink
   for(const btn of nodes){
    if(btn.classList.contains('bar'))btn.style.setProperty('--tone',tone)
    else{const g=btn.firstChild.getContext('2d');g.setTransform(2,0,0,2,0,0);drawSpine(g,book)}
   }
  }
  redraw()
  if(!src)continue
  const key=src.split('?',1)[0].slice(0,150)
  if(sampled.get(book.id)===key&&spineImages.has(book.id))continue
  jobs.push(async()=>{
   const im=new Image();im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';im.src=src
   try{
    await Promise.race([im.decode(),new Promise((_,reject)=>setTimeout(reject,6500))])
    spineImages.set(book.id,im)
    const colors=sampleCover(im)
    if(colors){sampled.set(book.id,key);swatches.set(book.id,colors)}
    redraw()
   }catch{/* Keep the two-colour fallback for unavailable images. */}
  })
 }
 const ready=Promise.all(Array.from({length:5},async()=>{while(jobs.length)await jobs.shift()()}))
 const fonts=document.fonts?Promise.all(spineFonts.map(f=>document.fonts.load('600 8px '+f).catch(()=>{}))):Promise.resolve()
 return Promise.all([ready,fonts]).then(()=>{
  coordinateShelves()
  for(const btn of document.querySelectorAll('.spine')){
   const book=find(btn.dataset.id)
   if(!book)continue
   const g=btn.firstChild.getContext('2d');g.setTransform(2,0,0,2,0,0);drawSpine(g,book)
  }
 })
}
