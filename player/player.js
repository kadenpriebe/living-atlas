'use strict'
const el=id=>document.getElementById(id), v=el('film'), cover=el('cover'), nav=el('chapters'), track=el('track'), note=el('message');
const stamp=s=>[Math.floor(s/60),Math.floor(s%60)].map(t=>('0'+t).slice(-2)).join(':');
const slots=[], bars=[];
let part=0,index=-1,pending=null,playRequest=0,prevTime=-1,ready=false,cc=false;
const prefKey='living-atlas-offset-1';
function setCaps(value){
 cc=value;el('cc').setAttribute('aria-pressed',cc?'true':'false');
 if(v.textTracks.length)v.textTracks[0].mode=cc?'showing':'disabled';
 try{localStorage.setItem('living-atlas-cc',cc?'on':'off')}catch{}
}
el('cc').onclick=()=>setCaps(!cc);
v.textTracks.addEventListener('change',()=>{
 if(v.textTracks.length&&v.readyState>0){
  cc=v.textTracks[0].mode==='showing';
  el('cc').setAttribute('aria-pressed',cc?'true':'false')
 }
});
try{if(localStorage.getItem('living-atlas-cc')==='on')setCaps(true)}catch{}
function storeTime(t){try {localStorage.setItem(prefKey,String(t))}catch{}}
function savedTime(){try{return Number(localStorage.getItem(prefKey))||0}catch{return 0}}
function getIndex(t){let n=0;while(n+1<chapters.length&&chapters[n+1].start<=t+.001)n++;return n}
for(let i=0;i<chapters.length;i++){
 const q=chapters[i],b=document.createElement('button'),bar=document.createElement('button');
 b.className='chapter';
 b.innerHTML='<img loading="lazy" alt="" src="still'+i+'.jpg"><span><b>'+q.title+'</b><small><time>'+stamp(q.start)+'</time>'+q.lab+'</small></span>';
 bar.style.flex=String(q.end-q.start);bar.title=stamp(q.start)+'   '+q.title;bar.setAttribute('aria-label',bar.title);
 b.onclick=bar.onclick=()=>jump(i);
 slots.push(b);bars.push(bar);nav.appendChild(b);track.appendChild(bar);
}
function refresh(t){
 const i=getIndex(t), q=chapters[i];
 if(i!==index){
  index=i;el('lead').textContent=q.tag+'  /  '+q.lab;el('title').textContent=q.title;
  el('prev').disabled=i===0;el('next').disabled=i===chapters.length-1;
  slots.forEach((node,n)=>node.setAttribute('aria-current',n===i?'true':'false'));
  const list=nav.getBoundingClientRect(),item=slots[i].getBoundingClientRect();
  if(nav.scrollHeight>nav.clientHeight&&(item.top<list.top||item.bottom>list.bottom))nav.scrollTop+=item.top-list.top-60;
 }
 el('time').textContent=stamp(t);
 bars.forEach((bar,j)=>bar.style.setProperty('--p',(j<i?100:j>i?0:Math.max(0,Math.min(100,100*(t-q.start)/(q.end-q.start))))+'%'));
}
function message(s){note.hidden=!s;note.textContent=s}
function showError(){
 cover.hidden=true;v.controls=true;
 message('Playback stopped. Select “Open this part” to use your device’s video player, or choose a chapter to try again.');
}
function start(){
 const my=++playRequest;cover.hidden=true;v.controls=true;el('resume').hidden=true;message('');
 const p=v.play();
 if(p)p.catch(e=>{
 if(my!==playRequest||e.name==='AbortError')return;
 if(e.name==='NotAllowedError'){message('Tap play to continue.');v.controls=true}
 else showError()
 })
}
function seek(){
 if(pending===null||v.readyState<1)return;
 const target=pending;
 if(Math.abs(v.currentTime-target)>.08)v.currentTime=target;
 pending=null;ready=true;
}
function playAt(time){
 const q=chapters[getIndex(time)],i=q.part, target=Math.max(0,time-offsets[i]);
 if(i!==part||v.error){
  if(v.textTracks.length)cc=v.textTracks[0].mode==='showing';
  const rate=v.playbackRate;
  part=i;ready=false;++playRequest;v.pause();v.removeAttribute('poster');
  v.querySelectorAll('track').forEach(x=>x.remove());
  const sub=document.createElement('track');sub.kind='captions';sub.srclang='en';sub.label='English';sub.src='part'+(i+1)+'.vtt';sub.default=cc;
  v.appendChild(sub);
  el('direct').href='part'+(i+1)+'.mp4';
  el('part').textContent='Part '+(i+1)+' of 5'+(i<4?' · The next part plays automatically.':' · Final part');
  v.src=el('direct').getAttribute('href')+'?v=full';v.load();v.playbackRate=rate;
  if(cc)sub.track.mode='showing';
 }
 pending=target;seek();refresh(time);start()
}
function jump(i){if(i<0||i>=chapters.length)return;playAt(chapters[i].start);if(el('stage').getBoundingClientRect().top<0)el('stage').scrollIntoView({block:'start'})}
v.addEventListener('loadedmetadata',()=>{seek();ready=true});
v.addEventListener('playing',()=>{message('');seek();ready=true;cover.hidden=true;el('resume').hidden=true});
v.addEventListener('timeupdate',()=>{
 if(!ready||pending!==null)return;
 let t=offsets[part]+v.currentTime;
 if(part<4)t=Math.min(t,offsets[part+1]-.01);
 refresh(t);
 if(!v.paused&&Math.floor(t)!==prevTime){prevTime=Math.floor(t);storeTime(t)}
});
v.addEventListener('error',showError);
v.addEventListener('ended',()=>{
 if(part<4)playAt(offsets[part+1]);
 else{storeTime(0);message('End of film. Choose a chapter to watch it again.')}
});
el('prev').onclick=()=>jump(index-1);el('next').onclick=()=>jump(index+1);
refresh(0);
if(!v.error){
 v.controls=false;cover.hidden=false;cover.onclick=()=>playAt(0);
 const saved=savedTime();
 if(saved>5&&saved<offsets[5]-4){
  const replay=el('resume');replay.textContent='Resume at '+stamp(saved);replay.hidden=false;replay.onclick=()=>playAt(saved)
 }
}else showError();
