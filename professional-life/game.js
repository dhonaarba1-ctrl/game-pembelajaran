'use strict';
const $=(s,p=document)=>p.querySelector(s), E=(v='')=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const main=$('#main'),notice=$('#notice'),key='professional-life-progress-v1';
const defaults={name:'',sound:false,volume:.7,subs:true,effects:true,ambient:false,quality:'medium',avatar:'hijab',marks:{},seen:{},exams:[],day:[],daily:null};
let store;
try{store={...defaults,...JSON.parse(localStorage.getItem(key)||'{}')};}catch{store={...defaults};}
let page='home',room=0,chapter=0,stage=0,lesson=0,dem=0,mode='normal',game,quiz,scene,visual,voice='',voiceRole='n',player,speech,timer,hold,ambientNode,audioContext,activeDrag,blocks=0,focusKey;
const TABS=['Materi','Demonstrasi','Perbandingan','Praktik terbimbing','Misi mandiri','Evaluasi'];
const ART=i=>typeof EMBEDDED_ART==='object'?EMBEDDED_ART[i]:'assets/room-'+i+'.webp';
const A=(s,d,v='',cls='')=>'<button type="button" class="'+cls+'" data-'+d+'="'+E(v)+'">'+E(s)+'</button>';
const go=(s,v,cls)=>A(s,'nav',v,cls);
const picture=(i,extras='')=>'<img src="'+ART(i)+'" alt="" '+extras+'>';
const title=(s,p='')=>'<div class="section-head"><h1>'+E(s)+'</h1>'+(p?'<p>'+E(p)+'</p>':'')+'</div>';
const current=()=>CH[chapter][2][lesson];
const percent=(a,n)=>Math.round(100*a/Math.max(1,n));
const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
const now=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(new Date());
const idxChapter=i=>ROOM.findIndex(r=>r[1]===i);
function saved(){try{localStorage.setItem(key,JSON.stringify(store));}catch{toast('Penyimpanan perangkat penuh atau dibatasi. Progres tersedia selama halaman terbuka.');}}
function toast(t){clearTimeout(timer);notice.textContent=t;notice.hidden=false;timer=setTimeout(()=>notice.hidden=true,4100);}
function audioStop(){
  if(player){player.pause();player=null;}window.speechSynthesis?.cancel();speech=null;
}
function audioPlay(){
  audioStop();if(!store.sound||!voice)return;
  const text=voice,role=voiceRole;
  const synth=()=>{
    if(voice!==text||!store.sound||!('speechSynthesis' in window))return;
    const candidate=speechSynthesis.getVoices().filter(x=>/^id[-_]/i.test(x.lang));
    speech=new SpeechSynthesisUtterance(text);speech.lang='id-ID';speech.volume=store.volume;
    speech.pitch=role==='g'?1.13:role==='s'?.88:1;speech.rate=.98;
    if(candidate.length)speech.voice=candidate[role==='g'&&candidate.length>1?1:0];
    speechSynthesis.speak(speech);
  };
  const clip=typeof VOICES==='object'?VOICES[role+'|'+text]:null;
  if(!clip){synth();return;}
  const [file,start,length]=clip;
  const media=new Audio(typeof EMBEDDED_AUDIO==='object'?EMBEDDED_AUDIO[file]:'assets/audio/'+file);
  player=media;media.volume=store.volume;
  const fail=()=>{if(player===media){player=null;synth();}};
  media.addEventListener('loadedmetadata',()=>{
    if(player!==media)return;
    media.currentTime=start;
    media.play().catch(fail);
  },{once:true});
  media.addEventListener('error',fail,{once:true});
  media.addEventListener('timeupdate',()=>{if(media.currentTime>=start+length){media.pause();if(player===media)player=null;}});
  media.load();
}
function narrate(text,role='n'){
  const change=text!==voice||role!==voiceRole;voice=text;voiceRole=role;
  const sub=$('#sub');if(sub){sub.textContent=text;sub.hidden=!store.subs||!text;}
  if(change){if(text)audioPlay();else audioStop();}
}
function startBGM(){
  try{ambientNode?.stop();}catch{}ambientNode=null;
  if(!store.sound||!store.ambient||page!=='lab'||!window.AudioContext)return;
  try{
    audioContext??=new AudioContext();audioContext.resume().catch(()=>{});
    const buffer=audioContext.createBuffer(1,audioContext.sampleRate*2,audioContext.sampleRate),data=buffer.getChannelData(0);
    let x=0;for(let i=0;i<data.length;i++){x=(x+Math.random()*.06-.03)/1.03;data[i]=x;}
    ambientNode=audioContext.createBufferSource();ambientNode.buffer=buffer;ambientNode.loop=true;
    const v=audioContext.createGain();v.gain.value=.105*store.volume;ambientNode.connect(v).connect(audioContext.destination);ambientNode.start();
  }catch{}
}
function effect(kind){
  if(!store.sound||!store.effects||!window.AudioContext)return;
  try{
    audioContext??=new AudioContext();audioContext.resume().catch(()=>{});
    const list=kind==='phone'?[720,910,720]:kind==='glass'?[1050,1450]:kind==='door'?[112,155]:kind==='good'?[428,557]:[171];
    list.forEach((f,i)=>{const o=audioContext.createOscillator(),v=audioContext.createGain(),a=audioContext.currentTime+i*.075;
      o.frequency.value=f;o.type=kind==='door'?'triangle':'sine';v.gain.setValueAtTime(.038*store.volume,a);v.gain.exponentialRampToValueAtTime(.0001,a+.14);
      o.connect(v).connect(audioContext.destination);o.start(a);o.stop(a+.15);});
  }catch{}
}
function reset(next){
  clearInterval(hold);hold=null;audioStop();voice='';voiceRole='n';scene?.dispose();scene=null;visual=null;page=next;main.textContent='';scrollTo(0,0);startBGM();
}
function home(){
  reset('home');
  main.innerHTML='<section class="hero">'+picture(0,'fetchpriority="high"')+'<article><span class="kicker">Akademi Pelayanan Profesional</span><h1>Professional<br>Life</h1><p>Learn to Look, Act, Communicate &amp; Serve Professionally</p><div class="row">'+go(store.last?'Lanjutkan pembelajaran':'Mulai pembelajaran','start','primary')+go('Eksplorasi ruangan','rooms')+'</div></article></section><div class="nav-grid">'+[
    ['Demonstrasi Profesional','demo','Lihat prosedur dan bahasa tubuh.'],['Praktik Keterampilan','practice','Berlatih langsung di ruangan.'],['Misi Harian','daily','Latihan situasi hari ini.'],['Ujian Kompetensi','exam','Evaluasi situasi dunia kerja.'],['One Day as a Professional','day','Jalani 20 kegiatan kerja.'],['Hasil Pembelajaran','results','Nilai, ulasan, dan sertifikat.'],['Pengaturan','settings','Suara, karakter, grafis, dan soal.']
  ].map(([n,k,s])=>'<button data-nav="'+k+'">'+n+'<small>'+s+'</small></button>').join('')+'</div>';
}
function rooms(to){
  reset(to);
  const currentStage=to==='demo'?1:to==='practice'?4:0;
  main.innerHTML=title(to==='demo'?'Demonstrasi Profesional':to==='practice'?'Praktik Keterampilan':'Eksplorasi Ruangan','Pilih ruangan untuk memulai.')+
  '<section class="rooms">'+ROOM.map(([n,c,i,copy],r)=>'<button data-open="'+r+','+currentStage+'">'+picture(i,'loading="lazy"')+'<span><b>'+n+'</b><small>'+copy+'</small></span></button>').join('')+'</section>';
}
function launch(r,s=0,c='normal',config=null,l=0){
  mode=c;room=r;chapter=ROOM[r][1];stage=s;lesson=l;dem=0;
  reset('lab');if(r===1&&l===0&&s<3)lesson=1;
  if(c==='normal'){store.last=[r,s,lesson];saved();}
  game=(s===3||s===4)?{m:config||RULES[r](s===3),step:0,log:[],used:[],layout:{},selected:null,fill:0,tilt:0,position:0,spill:0,answers:{},guestName:choose(['Bu Rani','Pak Fajar','Bu Nisa','Pak Hadi','Bu Ayu','Pak Arif'])}:null;
  main.innerHTML='<header class="scene-head"><div class="between">'+go(c==='day'?'Jadwal hari kerja':'Semua ruangan',c==='day'?'day':'rooms')+
    (c==='day'?'<span class="chip">Kegiatan '+(store.day.length+1)+' / 20</span>':c==='daily'?'<span class="chip">Misi harian</span>':'')+
    '</div><h1>'+E(c==='day'?DAY[store.day.length][1]:ROOM[r][0])+'</h1></header>'+
    (c==='normal'?'<div class="tabs" aria-label="Tahapan pembelajaran">'+TABS.map((n,i)=>'<button data-stage="'+i+'" aria-pressed="'+(i===s)+'">'+n+(store.seen[r+'-'+i]?' ✓':'')+'</button>').join('')+'</div>':'')+
    '<div class="lab"><section class="visual" id="visual"><div class="stage" id="stage">'+picture(ROOM[r][2],'draggable="false"')+'<span id="scene-label" class="scene-label"></span></div><div class="tools no-print" aria-label="Kontrol kamera">'+
    [['−','out','Perkecil'],['+','in','Perbesar'],['‹','left','Geser kiri'],['›','right','Geser kanan'],['▲','up','Kamera ke atas'],['▼','down','Kamera ke bawah'],['Atas','top','Tampak atas'],['Dekat','close','Tampak dekat'],['Reset','reset','Kamera awal'],['Layar penuh','full','Layar penuh']].map(([n,k,a])=>'<button data-camera="'+k+'" aria-label="'+a+'" title="'+a+'">'+n+'</button>').join('')+
    A('Panel materi','panel','toggle')+'</div><p class="sub" id="sub"></p><div class="audio no-print">'+A(store.sound?'Suara aktif':'Aktifkan suara','audio','toggle')+A('Putar','audio','play')+A('Jeda','audio','pause')+A('Ulangi','audio','repeat')+
    '<label>Volume <input type="range" aria-label="Volume" data-pref="volume" min="0" max="1" step=".05" value="'+store.volume+'"></label></div></section><section id="panel" class="panel" aria-label="Panel pembelajaran" tabindex="-1"></section></div>';
  scene=window.PLStage.attach($('#stage'),store);
  draw();
}
function setVisual(spec,art=ROOM[room][2],label=ROOM[room][0]){
  $('#scene-label').textContent=label;
  const bg=$('#stage img');if(bg.getAttribute('src')!==ART(art))bg.setAttribute('src',ART(art));
  visual={...spec,art,room,stage,lesson,demo:dem,task:game?.m.type,step:game?.step};scene?.show(visual);
}
function showLesson(){
  const [heading,body,yes,no,prop,art]=current(), c=CH[chapter];
  const actors=chapter===0||chapter===1||chapter===2;
  const gesture=['stand','guide','give'].includes(prop)?prop:chapter===0?'groom':chapter===2?'phone':'stand';
  let text=body,role='n',example='',content='',spec={prop,pose:gesture};
  if(stage===0){content='<p>'+E(body)+'</p><div class="note"><b>Contoh di tempat kerja</b><br>'+E(yes)+'</div>';}
  if(stage===1){
    const turns=chapter===2?COMM[lesson][2]:chapter===3?QUEUE.slice(0,2).map(x=>x[1]):chapter===9?BIZ[lesson][2]:null;
    const steps=turns?[['Prosedur',yes],['Tamu atau rekan',turns[0].line],['Petugas',turns[0].a],['Tanggapan',turns[0].reply]]:
      [['Peragakan',yes],['Amati akibat',no]];
    [example,text]=steps[dem]||steps[0];role=turns&&dem>0?(dem===2?'s':'g'):'n';
    content='<div class="choices">'+steps.map(([name,line],i)=>'<button data-demo="'+i+'" aria-pressed="'+(dem===i)+'"><b>'+E(name)+'</b><br><small>'+E(line)+'</small></button>').join('')+'</div>';
    spec={...spec,actor:actors||!!turns,pose:dem&&(!turns)?'slouch':gesture,talking:!!turns&&dem>0,animate:chapter===7||chapter===8?'action':true,view:chapter>=7?'close':'front'};
  }
  if(stage===2){
    text=dem?yes:no;content='<div class="choices"><button data-demo="0" aria-pressed="'+(!dem)+'"><b>Kurang tepat</b><br><small>'+E(no)+'</small></button><button data-demo="1" aria-pressed="'+!!dem+'"><b>Profesional</b><br><small>'+E(yes)+'</small></button></div>';
    spec={...spec,actor:actors||chapter===3,pose:dem?gesture:(gesture==='guide'?'point':'slouch'),correctPose:gesture,incorrectPose:gesture==='guide'?'point':gesture==='stand'?'phone':'slouch',parallel:actors,animate:true};
  }
  $('#panel').innerHTML='<div class="kicker">'+E(c[0])+' · '+(lesson+1)+'/'+c[2].length+'</div><h2>'+E(heading)+'</h2>'+content+
    '<div class="row stick">'+(lesson?A('Sebelumnya','lesson','back'):'')+A(lesson+1<c[2].length?'Submateri berikutnya':stage===0?'Lanjut demonstrasi':stage===1?'Lanjut perbandingan':'Mulai praktik','lesson','next','primary')+'</div>';
  setVisual(spec,art,stage===1&&example?example:heading);narrate(text,role);
}
function draw(){if(stage<3)showLesson();else if(stage===5)chapterEval();else renderPractice();}
function saveLesson(dir){
  if(dir==='back'){lesson=Math.max(0,lesson-1);dem=0;}
  else if(lesson+1<CH[chapter][2].length){lesson++;dem=0;}
  else{store.seen[room+'-'+stage]=true;saved();launch(room,stage+1,mode);return;}
  store.last=[room,stage,lesson];saved();showLesson();
}
function scoreLine(label,ok,why){
  game.log.push({label,ok,why});game.last=game.log.at(-1);effect(ok?'good':'click');
}
function finish(){
  if(game.done)return;
  const points=game.log.reduce((n,x)=>n+Number(x.ok),0),count=game.log.length;
  game.done={title:game.m.title,room,chapter,points,count,score:percent(points,count),log:[...game.log]};
  if(mode==='day'){
    game.done.title=DAY[store.day.length][1];store.day.push(game.done);
    if(store.day.length===DAY.length)store.dayComplete={date:now(),entries:[...store.day]};
  }else if(mode==='daily')store.daily={...game.done,date:now()};
  else {store.seen[room+'-'+stage]=true;if(stage===4)store.marks[room]=game.done;}
  saved();
}
function hint(text){return stage===3?'<div class="note"><b>Petunjuk</b><br>'+E(text)+'</div>':'';}
function feedback(){
  if(!game.last||mode==='day')return '';
  const {ok,label,why}=game.last;
  return '<div role="status" class="'+(ok?'good':'wrong')+'"><b>'+E(label)+'</b><br>'+E(why)+'</div>';
}
function oName(x){return PROPS[x]||CLOTH[x]?.[0]||x;}
function items(rows,drag=false){
  return '<div class="objects">'+rows.map(k=>{
    const image=window.PLStage.object?.(k);
    return '<button data-object="'+E(k)+'" aria-pressed="'+(game.selected===k)+'" '+(drag?'draggable="true" ':'')+'>'+
      (image?'<img class="object-thumb" src="'+image+'" alt="" loading="lazy" draggable="false">':'')+E(oName(k))+'</button>';
  }).join('')+'</div>';
}
function slots(pairs){
  return '<div class="slots">'+pairs.map(([id,name])=>'<button data-slot="'+E(id)+'" class="'+(game.layout[id]?'filled':'')+'">'+E(name)+(game.layout[id]?'<small>'+E(oName(game.layout[id]))+'</small>':'')+'</button>').join('')+'</div>';
}
const packName=kind=>kind==='teh'||kind==='kopi'?['tray','cup','saucer','kettle',kind]:['tray','glass',kind==='jus jeruk'?'juice':'water'];
function randomObjects(){
  const {m}=game;
  if(m.type==='dress')return mix(Object.keys(CLOTH));
  if(m.type==='seq')return mix([...new Set([...m.order,...m.extra])]);
  if(m.type==='guest')return mix(['door','calendar','laptop','phone','book','pen','card','sofa','chair','water','cup','tray','glass']);
  if(m.type==='layout')return mix([...m.pairs.map(x=>x[0]),...m.extra]);
  if(m.type==='food')return mix(['tray','glass','cup','saucer','water','tea','coffee','juice','kettle','sugar','napkin','bread']);
  if(m.type==='meal')return mix(MEAL_STEPS.map(x=>x[0]));
  if(m.type==='pose')return mix([...new Set([m.right,'slouch','point','phone','cross'])]);
  return [];
}
function logHTML(list){
  return '<ul class="list">'+list.map(x=>'<li><b>'+E(x.ok?'Tepat · ':'Perlu diperbaiki · ')+E(x.label)+'</b><br>'+E(x.why)+'</li>').join('')+'</ul>';
}
function practiceEnd(){
  const a=game.done;
  $('#panel').innerHTML='<div class="kicker">Sesi selesai</div><h2>'+E(a.title)+'</h2>'+
    (mode==='day'?'<p>Hasil kegiatan tercatat dalam rekap akhir hari.</p>':'<p class="score">'+a.score+' / 100</p><p>'+a.points+' dari '+a.count+' tindakan tepat.</p><details><summary>Ulasan tindakan</summary>'+logHTML(a.log)+'</details>')+
    '<div class="row stick">'+(mode==='day'?A(store.day.length===DAY.length?'Lihat rekap satu hari':'Lanjut kegiatan','job','dayNext','primary'):mode==='daily'?go('Lihat hasil','results','primary'):
    A(stage===3?'Coba misi mandiri':'Evaluasi bab','stage',stage===3?4:5,'primary')+A('Ulangi dengan skenario lain','job','retry'))+'</div>';
  setVisual({actor:true,pose:'stand'},ROOM[room][2],'Sesi selesai');narrate('Kegiatan selesai. Silakan lanjutkan.');
}
const TABLE=[['plate','Tengah alas'],['fork','Kiri piring'],['knife','Kanan piring'],['spoon','Di luar pisau'],['glass','Kanan atas'],['napkin','Posisi serbet']];
const guestActions={
door:'Sambut atau antar tamu',calendar:'Verifikasi jadwal',laptop:'Periksa agenda komputer',phone:'Konfirmasi ke unit tujuan',book:'Catat buku tamu',pen:'Siapkan pulpen',card:'Siapkan kartu pengunjung',sofa:'Arahkan ruang tunggu',chair:'Sediakan kursi yang mudah dijangkau',water:'Ambil air minum',cup:'Siapkan cangkir bersih',tray:'Antar minuman dengan nampan',glass:'Siapkan gelas'
};
function getGuestOrder(){
  return game.m.kind==='tanpa janji'?['door','phone','laptop','pen','book','chair','water','glass','tray','door']:
  ['door','calendar','phone','pen','book','card','sofa','water','cup','tray','door'];
}
function getDining(){return game.m.short?MEAL_STEPS.filter((_,i)=>![1,4,6].includes(i)):MEAL_STEPS;}
const artFood={ayam:'chicken',ikan:'fish','sapi halal':'steak'};
function inspectView(){
  const chosen=game.inspectChoice||['Dinner fork','Garpu hidangan utama','fork'];
  $('#panel').innerHTML='<div class="between"><h2>Bank alat dan hidangan</h2>'+A('Kembali ke jamuan','job','closeBank')+'</div><p><b>'+E(chosen[0])+'</b> · '+E(chosen[1])+'</p>'+
    '<div class="bank-inspect"><h3>Peralatan</h3><div class="objects">'+CUT.map((row,i)=>A(row[0],'inspect','c'+i)).join('')+'</div><h3>Hidangan halal</h3><div class="objects">'+FOOD.map((name,i)=>A(name,'inspect','f'+i)).join('')+'</div></div>';
  setVisual({prop:chosen[2],view:'close',inspect:true,animate:true,tiny:chosen[3],variant:chosen[0]},chosen[1]==='Contoh menu latihan' ?17:15,chosen[0]);
  narrate(chosen[0]+'. '+chosen[1]+'.');
}
const BASE_FOOD=['bread','salad','bowl','bowl','chicken','steak','fish','potato','pasta','salad','cake','dessert','fruit','tea','coffee','juice','water'];
function renderPractice(){
  if(game.done){practiceEnd();return;}
  if(game.inspect){inspectView();return;}
  const m=game.m,s=game.step,guided=stage===3;
  game.objects??=randomObjects();
  let ui='',text=m.prompt,role='n',spec={},art=ROOM[room][2],label=m.title;
  if(m.type==='dress'){
    const picked=game.layout.look||game.selected;
    spec={actor:true,pose:'stand',look:CLOTH[picked]?.[1]===0?picked:game.layout.look,shoeId:game.layout.shoe,idChoice:game.layout.id,view:'front'};
    ui=hint('Pilih pakaian, sepatu, dan identitas sesuai aturan peran.')+'<p class="muted">Ketuk benda lalu tempatnya, atau seret dari lemari.</p>'+slots([['look','Pakaian'],['shoe','Sepatu'],['id','Identitas dan aksesori']])+items(game.objects,true)+A('Periksa pakaian','job','check','primary');
  }
  if(m.type==='seq'){
    spec={prop:game.display||(guided?m.order[s]:room===1?'mirror':'laptop'),animate:!!game.display,view:'first'};
    ui='<p class="muted">Tindakan '+(s+1)+' / '+m.order.length+'</p>'+hint('Gunakan '+oName(m.order[s]).toLowerCase()+'.')+items(game.objects);
    if(game.used.length)ui+='<p class="muted">Sudah dilakukan · '+E(game.used.map(oName).join(' → '))+'</p>';
  }
  if(m.type==='pose'){
    spec={actor:true,pose:game.selected||'stand',view:'front',animate:true};
    ui=hint('Siapkan postur yang menunjukkan perhatian dan sopan.')+
      '<div class="choices">'+game.objects.map(id=>'<button data-object="'+id+'" aria-pressed="'+(game.selected===id)+'">'+POSE_LABEL[id]+'</button>').join('')+'</div>'+A('Tetapkan postur','job','check','primary');
  }
  if(m.type==='talk'||m.type==='queue'){
    const line=m.turns[s],queue=m.type==='queue';
    const called=!queue||game.called;
    const who=line.name||game.guestName;
    spec={actor:true,pair:true,pose:'give',secondary:game.reply&&!game.reply.ok?'cross':'stand',talking:game.reply||called?1:null,view:'front'};
    const satisfaction=Math.max(0,100-game.log.filter(x=>!x.ok).length*19);
    ui=queue?'<div class="chips"><span class="chip">Antrean '+(s+1)+' / '+m.turns.length+'</span><span class="chip">Kepuasan '+satisfaction+'%</span></div>':'';
    if(!called){ui+=A('Panggil nomor '+String(s+1).padStart(2,'0'),'job','call','primary');text='Panggil antrean berikutnya.';}
    else{
      const [voiceText,reply]=game.reply?[game.reply.line,true]:[line.line,false];text=voiceText;role='g';
      ui+='<div class="note"><b>'+E(who)+'</b><br>'+E(line.line)+'</div>';
      if(reply){
        ui+='<small>Respons Anda</small><p>'+E(game.reply.chosen)+'</p><div class="note"><b>Tanggapan</b><br>'+E(voiceText)+'</div>'+A(s+1===m.turns.length?'Akhiri percakapan':'Lanjutkan','job','talkNext','primary');
      }else{
        game.answers[s]??=mix([0,1]);
        ui+=hint('Dengarkan keperluan dan sampaikan bantuan yang dapat dilakukan.')+'<div class="choices">'+game.answers[s].map(i=>A(i?line.b:line.a,'talk',i)).join('')+'</div>';
      }
    }
  }
  if(m.type==='guest'){
    const order=getGuestOrder(),want=order[s];
    const line='Saya '+game.guestName+'. '+(m.kind==='tanpa janji'?'Saya ingin bertemu pimpinan dan belum punya janji.':m.kind==='penting'?'Saya hadir atas undangan panitia.':'Saya punya janji dengan bagian administrasi.');
    spec={prop:game.display||(guided?want:'book'),animate:!!game.display,view:'first'};
    text=game.record?'Isi nama dan unit tujuan di buku tamu.':game.last?.why||line;role=game.last||game.record?'n':'g';
    ui='<div class="note"><b>'+E(game.guestName)+'</b><br>'+E(line)+'</div><p class="muted">Tahap '+(s+1)+' / '+order.length+'</p>';
    if(game.record)ui+='<form id="guest" autocomplete="off"><label>Nama tamu<input required name="guestName" maxlength="60" placeholder="Nama yang disampaikan tamu" enterkeyhint="next"></label><label>Unit tujuan<input required name="unit" maxlength="75" placeholder="Contoh: Administrasi" enterkeyhint="done"></label><button class="primary">Catat kunjungan</button></form>';
    else ui+=hint('Gunakan '+oName(want).toLowerCase()+' pada tahap ini.')+items(game.objects);
    if(game.visitor)ui+='<p class="muted">Buku tamu · '+E(game.visitor.join(' / '))+'</p>';
  }
  if(m.type==='layout'){
    spec={layout:m.layout,placed:m.pairs.map(([id])=>game.layout[id]||null),view:'top'};
    if(s===0)ui=hint('Uji layar dan letakkan perlengkapan dalam jangkauan peserta.')+
      '<p class="muted">Pilih atau seret benda ke posisi pada denah.</p>'+items(game.objects,true)+slots(m.pairs)+A('Periksa ruang','job','check','primary');
    else{
      text='Saya tiba ketika rapat sudah berlangsung. Kapan saya boleh masuk?';role='g';
      ui='<div class="note"><b>Peserta</b><br>'+E(text)+'</div><div class="choices">'+
      (game.answers[s]??=mix([0,1])).map(i=>A(i?'Masuk sekarang dan panggil peserta.':'Tunggu jeda dan arahkan ke kursi.','meeting',i)).join('')+'</div>';
    }
  }
  if(m.type==='food'){
    const vessel=packName(m.kind).includes('cup')?'cup':'glass';
    const color={teh:0xb4824a,kopi:0x613b2e,'jus jeruk':0xe98f29,'air mineral':0x89c1d9}[m.kind];
    const safe=Math.abs(game.tilt)<=18;
    spec={food:true,prop:s===0?'tray':s===1?vessel:'tray',vessel,fill:game.fill,color,pouring:!!game.pouring,tilt:game.tilt,view:s===1?'close':'first'};
    if(s===0){
      spec.placed=game.used;
      ui=hint('Siapkan '+packName(m.kind).map(oName).join(', ')+'.')+'<p class="muted">Ketuk benda untuk memasukkan atau mengeluarkannya.</p>'+items(game.objects)+
      '<div class="note"><b>Perlengkapan di nampan</b><br>'+E(game.used.map(oName).join(', ')||'Kosong')+'</div>'+A('Lanjut menuang','job','check','primary');
    }else if(s===1){
      text='Tuang minuman hingga batas saji.';label='Penuangan minuman';
      ui=hint('Isi sekitar 65–80% agar minuman mudah dibawa.')+
      '<div class="liquid" aria-hidden="true"><i style="width:'+game.fill+'%"></i></div><p><b id="fill">'+game.fill+'%</b></p><div class="row">'+A('Tahan untuk tuang','pour','hold','gesture')+A('Tambah sedikit','job','tap')+A('Kosongkan','job','empty')+A('Periksa isi','job','check','primary')+'</div>';
    }else if(s===2){
      text='Seimbangkan nampan sebelum maju.';label='Keseimbangan nampan';
      ui=hint('Atur penanda agar berada di zona tengah, lalu tekan Maju.')+
      '<div class="meter" aria-hidden="true"><i style="left:'+(50+.9*game.tilt)+'%"></i></div><p><b id="balance">'+(safe?'Seimbang':'Miring')+'</b> · '+game.position+' / '+(m.slow?3:6)+' langkah</p><label>Kemiringan nampan<input class="gesture" data-tilt type="range" min="-45" max="45" value="'+game.tilt+'"></label>'+
      '<div class="row">'+A('Miringkan kiri','job','left')+A('Miringkan kanan','job','right')+A('Maju','job','walk','primary')+'</div>';
    }else{
      const spill=m.spill||game.spill;
      text='Konfirmasi pesanan dan kondisi meja.';
      spec.spill=!!spill;ui='<div class="note"><b>Tamu</b><br>'+E(spill?'Ada minuman tumpah di jalur. Apa tindakan Anda?':'Apakah ini minuman yang saya pesan?')+'</div><div class="choices">'+
      (game.answers[s]??=mix([0,1])).map(i=>A(spill?(i?'Sajikan dan tinggalkan genangan.':'Amankan area, bersihkan, dan ganti sajian.'):(i?'Tinggalkan nampan tanpa verifikasi.':'Konfirmasi dan letakkan minuman secara stabil.'),'serve',i)).join('')+'</div>';
    }
  }
  if(m.type==='meal'){
    art=17;
    if(s===0){
      spec={layout:'dining',placed:TABLE.map(([id])=>game.layout[id]||null),view:'top'};art=15;
      ui='<div class="row">'+A('Bank alat & hidangan','job','openBank')+'</div><p class="muted">Tata satu tempat duduk untuk menu yang dimulai dengan sup.</p>'+
      hint('Garpu di kiri, pisau di kanan, sendok sup di luar pisau, gelas kanan atas.')+items(game.objects.filter(x=>TABLE.some(p=>p[0]===x)),true)+slots(TABLE)+A('Periksa meja','job','check','primary');
    }else{
      const list=getDining(),[id,heading,brief,target,prop]=list[s-1];
      text=brief;label=heading;spec={prop:prop==='mainmeal'?artFood[m.kind]:prop,tool:game.usedTool?id:game.selected,animate:game.usedTool?'action':false,view:'first',dining:true};
      ui='<div class="between"><span class="chip">Hidangan '+s+' / '+list.length+'</span>'+A('Bank alat & hidangan','job','openBank')+'</div><h3 class="stick">'+E(heading)+'</h3><p>'+E(brief)+'</p>'+
        hint('Gunakan '+oName(id).toLowerCase()+'.')+
        (game.usedTool?'<p class="note">Tindakan diperagakan pada meja.</p>'+A(s===list.length?'Akhiri jamuan':'Lanjut tahap','job','mealNext','primary'):
        items(game.objects,true)+'<button data-slot="meal" class="dropzone">Gunakan pada '+E(target)+'</button>');
    }
  }
  $('#panel').innerHTML='<div class="kicker">'+(mode==='day'?'One Day as a Professional':mode==='daily'?'Misi harian':TABS[stage])+'</div><h2>'+E(m.title)+'</h2><p class="brief">'+E(m.prompt)+'</p>'+
    (mode==='day'&&m.spill?'<p class="note"><b>Kejadian mendadak</b><br>Minuman tumpah di jalur pelayanan.</p>':'')+ui+feedback();
  setVisual(spec,art,label);narrate(text,role);
}
function selectObject(id){
  if(!game||game.done)return;
  const {m,step}=game;
  if(m.type==='seq'){
    game.display=id;const ok=m.order[step]===id;scoreLine(oName(id),ok,ok?'Tindakan sesuai tahap.':m.why);effect(id);
    if(ok){game.used.push(id);game.step++;if(game.step===m.order.length)finish();}
  }else if(m.type==='guest'){
    const order=getGuestOrder(),ok=order[step]===id;game.display=id;
    if(ok&&id==='book'){game.record=true;renderPractice();return;}
    scoreLine(oName(id),ok,ok?guestActions[id]+'.':'Periksa urutan sambutan, verifikasi, pencatatan, dan pendampingan.');effect(id);
    if(ok){game.step++;if(game.step===order.length)finish();}
  }else if(m.type==='food'&&step===0){
    const at=game.used.indexOf(id);
    if(at>=0)game.used.splice(at,1);else game.used.push(id);
    game.selected=at<0?id:null;
  }else game.selected=game.selected===id?null:id;
  renderPractice();
}
function slot(id,obj=game?.selected){
  if(!game||game.done||!obj){toast('Pilih benda terlebih dahulu.');return;}
  const {m}=game;
  if(m.type==='dress'){
    const group=['look','shoe','id'].indexOf(id);
    if(group<0||!CLOTH[obj])return;
    if(CLOTH[obj][1]!==group){scoreLine(oName(obj),false,'Perlengkapan ditempatkan pada kategori yang sesuai.');}
    else{game.layout[id]=obj;game.selected=null;toast(oName(obj)+' dipasang.');}
  }else if(m.type==='meal'&&id==='meal'&&game.step>0){
    if(game.usedTool)return;
    const [wanted,label]=getDining()[game.step-1];const ok=obj===wanted;
    scoreLine(label+' · '+oName(obj),ok,ok?'Tindakan sesuai tahap jamuan.':'Cocokkan fungsi alat dengan hidangan atau tahap yang sedang berlangsung.');
    game.usedTool=ok;
    if(ok)effect('glass');
  }else if(m.type==='layout'||m.type==='meal'&&game.step===0){
    const pairs=m.type==='layout'?m.pairs:TABLE;
    if(!pairs.some(p=>p[0]===id)||!pairs.some(p=>p[0]===obj)&&!m.extra?.includes(obj))return;
    for(const k of Object.keys(game.layout))if(game.layout[k]===obj)delete game.layout[k];
    game.layout[id]=obj;game.selected=null;toast(oName(obj)+' ditata.');
  }
  renderPractice();
}
function checkPractice(){
  const {m,step}=game;
  if(m.type==='dress'){
    const slots=['look','shoe','id'];
    if(!slots.every(k=>game.layout[k])){toast('Isi tiga bagian penampilan.');return;}
    slots.forEach((k,i)=>{const id=game.layout[k];scoreLine(oName(id),id===m.right[i],'Untuk skenario ini, perlengkapan yang sesuai adalah '+oName(m.right[i]).toLowerCase()+'.');});finish();
  }else if(m.type==='pose'){
    if(!game.selected){toast('Pilih gerakan yang ingin diperagakan.');return;}
    scoreLine(POSE_LABEL[game.selected],game.selected===m.right,'Gunakan '+POSE_LABEL[m.right].toLowerCase()+' untuk situasi ini.');finish();
  }else if(m.type==='layout'||m.type==='meal'){
    const list=m.type==='layout'?m.pairs:TABLE;
    if(!list.every(([k])=>game.layout[k])){toast('Isi seluruh posisi pada denah.');return;}
    list.forEach(([k,txt])=>scoreLine(txt+' · '+oName(game.layout[k]),game.layout[k]===k,'Posisi ini menggunakan '+oName(k).toLowerCase()+'.'));
    game.step++;
  }else if(m.type==='food'&&step===0){
    if(!game.used.length){toast('Siapkan perlengkapan terlebih dahulu.');return;}
    const wants=packName(m.kind);
    wants.forEach(k=>scoreLine(oName(k),game.used.includes(k),'Cocokkan wadah dan minuman dengan pesanan.'));
    game.used.filter(k=>!wants.includes(k)).forEach(k=>scoreLine(oName(k),false,'Perlengkapan ini tidak diperlukan pada pesanan.'));
    game.step++;
  }else if(m.type==='food'&&step===1){
    if(!game.fill){toast('Isi wadah terlebih dahulu.');return;}
    scoreLine('Isi '+game.fill+'%',game.fill>=60&&game.fill<=82,'Sisakan ruang di bagian atas untuk mengurangi risiko tumpah.');
    if(game.fill>87)game.spill++;
    game.step++;game.tilt=choose([-24,-23,22,26]);
  }
  renderPractice();
}
function onTalk(index){
  if(game.reply)return;
  const t=game.m.turns[game.step],ok=index===0,chosen=ok?t.a:t.b;
  game.reply={ok,chosen,line:ok?t.reply:t.bad};
  scoreLine(chosen,ok,t.why);renderPractice();
}
function job(cmd){
  if(!game)return;
  if(cmd==='retry'){launch(room,stage,mode);return;}
  if(cmd==='dayNext'){if(store.day.length>=DAY.length)results(true);else resumeDay();return;}
  if(game.done)return;
  if(cmd==='check'){checkPractice();return;}
  if(cmd==='call'){game.called=true;effect('phone');}
  if(cmd==='talkNext'){
    game.step++;game.reply=null;game.called=false;if(game.step===game.m.turns.length)finish();
  }
  if(cmd==='tap')game.fill=limit(game.fill+8,0,100);
  if(cmd==='empty')game.fill=0;
  if(cmd==='left')game.tilt=limit(game.tilt-9,-45,45);
  if(cmd==='right')game.tilt=limit(game.tilt+9,-45,45);
  if(cmd==='walk'){
    const ok=Math.abs(game.tilt)<=18;game.position++;
    scoreLine('Langkah '+game.position,ok,ok?'Nampan tetap stabil.':'Kemiringan berlebih membuat cairan tumpah.');
    if(!ok){game.spill++;game.fill=Math.max(20,game.fill-12);effect('glass');}
    if(game.position>=(game.m.slow?3:6))game.step++;else game.tilt=limit(game.tilt+choose([-23,-16,19,25]),-45,45);
  }
  if(cmd==='mealNext'){
    if(!game.usedTool)return;
    game.usedTool=false;game.selected=null;game.step++;if(game.step>getDining().length)finish();
  }
  if(cmd==='openBank')game.inspect=true;
  if(cmd==='closeBank')game.inspect=false;
  renderPractice();
}
function startPour(e){
  if(e.button!==0||!game||game.m.type!=='food'||game.step!==1||hold)return;
  e.target.setPointerCapture?.(e.pointerId);game.pouring=true;
  const tick=()=>{
    if(!game||game.step!==1||!$('#fill')){clearInterval(hold);hold=null;return;}
    game.fill=Math.min(100,game.fill+4);
    $('#fill').textContent=game.fill+'%';$('.liquid i').style.width=game.fill+'%';
    scene?.show({...visual,fill:game.fill,pouring:true});
  };
  tick();hold=setInterval(tick,115);
}
function endPour(){
  if(!hold)return;
  clearInterval(hold);hold=null;
  if(game){game.pouring=false;scene?.show({...visual,fill:game.fill,pouring:false});}
}
function activeBank(){return store.bank||BUILTIN;}
function validatedBank(x){
  const qs=Array.isArray(x)?x:x?.questions;
  if(!Array.isArray(qs)||qs.length<50||qs.length>350)throw Error('Bank soal harus berisi 50–350 soal.');
  if(x.answerIndexBase!==undefined&&x.answerIndexBase!==0)throw Error('Gunakan indeks kunci 0–3.');
  const ids=new Set(),seen=new Set(),chapters=new Set();
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const ok=(s,lim)=>typeof s==='string'&&s.trim().length&&s.length<=lim;
  const questions=qs.map((q,i)=>{
    const p='Soal '+(i+1)+' · ';
    if(!q||!ok(q.id,90)||!ok(q.question,1000)||!ok(q.explanation,1800)||!Number.isInteger(q.chapter)||q.chapter<1||q.chapter>10)throw Error(p+'lengkapi ID, pertanyaan, bab, dan pembahasan.');
    if(!Array.isArray(q.options)||q.options.length!==4||q.options.some(s=>!ok(s,900)||!norm(s))||new Set(q.options.map(norm)).size!==4)throw Error(p+'empat opsi unik diperlukan.');
    if(!Number.isInteger(q.answer)||q.answer<0||q.answer>3)throw Error(p+'kunci harus indeks 0–3.');
    const normalized=norm(q.question),id=q.id.trim().toLowerCase();
    if(!normalized||ids.has(id)||seen.has(normalized))throw Error(p+'ID atau pertanyaan duplikat.');
    ids.add(id);seen.add(normalized);chapters.add(q.chapter);
    return {id:q.id.trim(),chapter:q.chapter,question:q.question.trim(),options:q.options.map(s=>s.trim()),answer:q.answer,explanation:q.explanation.trim()};
  });
  if(chapters.size!==10)throw Error('Bank soal harus mencakup semua 10 bab.');
  return {title:'Professional Life',version:1,answerIndexBase:0,questions};
}
function examMenu(){
  reset('exam');main.innerHTML=title('Ujian Kompetensi','Jawab situasi kerja. Pembahasan terbuka setelah sesi selesai.')+
    '<div class="sheet"><h2>Evaluasi tambahan</h2><p>'+activeBank().questions.length+' soal dalam bank aktif.</p><div class="row">'+A('10 soal · seluruh bab','exam','sample','primary')+A('Seluruh bank soal','exam','all')+'</div><div class="row divider">'+A('Unduh bank JSON','bank','download')+go('Impor bank soal','settings')+'</div></div>';
}
function chapterEval(){
  $('#panel').innerHTML='<div class="kicker">'+E(CH[chapter][0])+'</div><h2>Evaluasi bab</h2><p>Jawab hingga lima soal situasional setelah latihan.</p>'+A('Mulai evaluasi','exam','chapter','primary');
  setVisual({prop:current()[4],view:'close'},current()[5],'Evaluasi bab');narrate('Mulai evaluasi bab '+CH[chapter][0]+'.');
}
function startExam(kind){
  const qs=activeBank().questions;
  const chosen=kind==='all'?mix(qs):kind==='chapter'?mix(qs.filter(q=>q.chapter===chapter+1)).slice(0,5):
    mix(CH.map((_,i)=>choose(qs.filter(q=>q.chapter===i+1))));
  quiz={kind,chapter:kind==='chapter'?chapter:null,at:0,items:chosen.map(q=>({...q,shuffled:mix(q.options.map((label,i)=>({label,ok:i===q.answer})))})),answers:[]};
  if(kind!=='chapter'){reset('testing');main.innerHTML=title('Ujian Kompetensi')+'<section id="quiz" class="sheet"></section>';}
  renderExam();
}
function renderExam(){
  const target=$(quiz.kind==='chapter'?'#panel':'#quiz'), {items,at,answers}=quiz;
  if(items.length===at){
    const score=percent(answers.filter(v=>v.ok).length,items.length);
    target.innerHTML='<h2>Evaluasi selesai</h2><p class="score">'+score+' / 100</p><ol class="list">'+items.map((q,i)=>'<li><b>'+E(q.question)+'</b><br>'+E(answers[i].ok?'Tepat · ':'Perlu diperbaiki · ')+E(answers[i].label)+'<br><b>Kunci</b> '+E(q.options[q.answer])+'<br>'+E(q.explanation)+'</li>').join('')+'</ol>'+go('Hasil pembelajaran','results','primary');
    if(quiz.kind==='chapter')narrate('Evaluasi selesai. Skor '+score+' dari seratus.');
    return;
  }
  const q=items[at];
  target.innerHTML='<p class="muted">Soal '+(at+1)+' / '+items.length+'</p><h2>'+E(q.question)+'</h2><div class="choices">'+q.shuffled.map((x,i)=>A(String.fromCharCode(65+i)+'. '+x.label,'answer',i)).join('')+'</div>';
  if(quiz.kind==='chapter')narrate(q.question);
}
function answer(i){
  if(!quiz||quiz.at>=quiz.items.length)return;
  const chosen=quiz.items[quiz.at].shuffled[i];if(!chosen)return;
  quiz.answers.push(chosen);quiz.at++;
  if(quiz.at===quiz.items.length){
    store.exams.push({chapter:quiz.chapter,score:percent(quiz.answers.filter(x=>x.ok).length,quiz.items.length),date:now(),total:quiz.items.length});
    store.exams=store.exams.slice(-25);
    if(quiz.kind==='chapter')store.seen[room+'-5']=true;
    saved();
  }
  renderExam();
}
function daily(){
  reset('daily');
  const prior=store.daily?.date===now()?store.daily:null;
  const r=prior?.room??((Date.parse(now()+'T00:00:00Z')/86400000)%ROOM.length);
  main.innerHTML=title('Misi Harian','Berlatih melalui skenario yang berganti setiap hari.')+
  '<section class="sheet"><h2>'+E(ROOM[r][0])+'</h2><p>'+E(ROOM[r][3])+'</p>'+
  (prior?'<p>Skor sebelumnya '+prior.score+' / 100</p><details><summary>Ulasan</summary>'+logHTML(prior.log)+'</details>':'')+A(prior?'Ulangi misi':'Mulai misi','daily',r,'primary')+'</section>';
}
function day(){
  reset('day');const length=store.day.length;
  main.innerHTML=title('One Day as a Professional','Jalani kegiatan dari pagi sampai pulang. Keputusan setiap tahap membentuk hasil akhir.')+
    '<section class="sheet"><div class="between"><h2>Jadwal hari kerja</h2><div class="row">'+
    (length>0&&length<DAY.length?A('Lanjut dari kegiatan '+(length+1),'day','resume','primary'):'')+A('Mulai hari baru','day','start',length>0&&length<DAY.length?'':'primary')+
    (store.dayComplete?A('Lihat hasil satu hari','day','results'):'')+'</div></div><ol class="list">'+DAY.map(([time,n],i)=>'<li>'+time+' · '+E(n)+(i<length?' ✓':'')+'</li>').join('')+'</ol></section>';
}
function resumeDay(){
  const next=DAY[store.day.length];
  if(next)launch(next[2],4,'day',next[3]());else results(true);
}
const category=s=>s>=90?'Sangat Kompeten':s>=80?'Kompeten':s>=70?'Cukup Kompeten':'Perlu Latihan Kembali';
function grades(logs){
  const parts=CH.map((_,i)=>{
    const m=logs.filter(x=>x.chapter===i);
    return m.length?percent(m.reduce((n,x)=>n+x.points,0),m.reduce((n,x)=>n+x.count,0)):null;
  });
  const total=Number(parts.reduce((n,k,i)=>n+(k??0)*CH[i][1]/100,0).toFixed(2));
  return {parts,total,done:parts.filter(p=>p!==null).length,passed:parts.filter(x=>x>=70).length*10};
}
function results(useDay=!!store.dayComplete){
  reset('results');const dailyView=useDay&&store.dayComplete;
  const marks=dailyView?store.dayComplete.entries:Object.values(store.marks),g=grades(marks);
  const recommendation=CH.map(([name],i)=>g.parts[i]===null||g.parts[i]<70?A(name,'open',idxChapter(i)+',0'):null).filter(Boolean);
  const meters=[['Kepuasan pelanggan',[3,4,7]],['Kepercayaan pimpinan',[5,6,9]],['Kerapian',[0]],['Ketepatan pelayanan',[4,6,7,8]],['Kedisiplinan',[5]],['Komunikasi',[1,2]],['Profesionalisme',[]]];
  main.innerHTML=title('Hasil Pembelajaran')+'<section class="sheet"><div class="between"><label>Nama siswa<input id="student" data-pref="name" maxlength="80" placeholder="Nama lengkap" value="'+E(store.name)+'"></label>'+
    '<div class="row no-print">'+(store.dayComplete?A('Rekap praktik','summary','practice')+A('Rekap satu hari','summary','day')+A('Sertifikat','cert','open','primary'):'')+A('Cetak laporan','print','report')+'</div></div>'+
    (g.done?'<p class="score">'+g.total+' / 100</p><p><b>'+category(g.total)+'</b> · '+g.done+' kompetensi dinilai · '+g.passed+'% ketuntasan</p>':'<p>Nilai keterampilan muncul setelah misi mandiri selesai.</p>')+
    '<table class="tbl"><thead><tr><th scope="col">Kompetensi</th><th scope="col">Bobot</th><th scope="col">Skor</th></tr></thead><tbody>'+CH.map(([n,w],i)=>'<tr><th scope="row">'+E(n)+'</th><td>'+w+'%</td><td>'+(g.parts[i]??'—')+'</td></tr>').join('')+'</tbody></table>'+
    '<p class="muted">Skor akhir menggunakan bobot kompetensi. Ketuntasan tiap kompetensi dimulai dari skor 70.</p>'+
    (dailyView?'<div class="chips">'+meters.map(([name,ind])=>'<span class="chip">'+E(name)+' '+(ind.length?Math.round(ind.reduce((x,i)=>x+g.parts[i],0)/ind.length):g.total)+'</span>').join('')+'</div>':'')+
    (g.done?'<div class="divider"><h3>Materi untuk ditinjau</h3><div class="row">'+(recommendation.join('')||'<p>Semua kompetensi pada laporan telah mencapai ketuntasan.</p>')+'</div></div>':'')+
    (marks.length?'<div class="divider"><h3>Tindakan dan pembahasan</h3>'+marks.map(m=>'<details><summary>'+E(m.title)+' · '+m.score+'</summary>'+logHTML(m.log)+'</details>').join('')+'</div>':'')+
    (store.daily?'<div class="divider"><h3>Misi harian</h3><p>'+E(store.daily.title)+' · '+store.daily.score+'/100</p></div>':'')+
    (store.exams.length?'<div class="divider"><h3>Evaluasi tambahan</h3><ul class="list">'+store.exams.slice(-6).reverse().map(x=>'<li>'+E(x.date)+' · '+E(x.chapter===null?'Ujian kompetensi':CH[x.chapter][0])+' · '+x.score+'/100</li>').join('')+'</ul></div>':'')+'</section>';
}
function cert(){
  if(!store.dayComplete)return;
  if(!store.name.trim()){toast('Masukkan nama siswa sebelum membuka sertifikat.');$('#student')?.focus();return;}
  reset('certificate');
  const g=grades(store.dayComplete.entries);
  const date=new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'UTC'}).format(new Date(store.dayComplete.date+'T12:00:00Z'));
  main.innerHTML='<div class="row no-print">'+go('Kembali ke hasil','results')+A('Cetak / simpan PDF','print','cert','primary')+'</div>'+
    '<article class="cert"><p class="kicker">Professional Life · Laboratorium Keterampilan SMK</p><h2>Sertifikat Penyelesaian Simulasi</h2><p>Diberikan kepada</p><strong>'+E(store.name.trim())+'</strong><p>Telah menyelesaikan 20 kegiatan <em>One Day as a Professional</em>.</p><p>Nilai '+g.total+' / 100 · '+category(g.total)+'</p><p>'+E(date)+'</p></article>';
}
function settings(){
  reset('settings');
  const opts=(n,arr)=>'<select data-pref="'+n+'">'+arr.map(([k,v])=>'<option value="'+k+'" '+(store[n]===k?'selected':'')+'>'+v+'</option>').join('')+'</select>';
  const check=(k,n)=>'<label><span><input type="checkbox" data-pref="'+k+'" '+(store[k]?'checked':'')+'> '+n+'</span></label>';
  main.innerHTML=title('Pengaturan')+'<section class="sheet"><label>Nama siswa<input data-pref="name" maxlength="80" value="'+E(store.name)+'" autocomplete="name"></label>'+
    '<label>Karakter'+opts('avatar',[['hijab','Perempuan berhijab'],['female','Perempuan tanpa hijab'],['male','Laki-laki']])+'</label><label>Kualitas grafis'+opts('quality',[['low','Rendah'],['medium','Sedang'],['high','Tinggi']])+'</label>'+
    check('sound','Narasi aktif')+check('subs','Tampilkan subtitle')+check('effects','Efek suara tindakan')+check('ambient','Suara lingkungan halus')+
    '<label>Volume narasi<input data-pref="volume" type="range" min="0" max="1" step=".05" value="'+store.volume+'"></label>'+
    '<section class="divider"><h2>Bank soal</h2><p>Bank '+(store.bank?'impor':'bawaan')+' aktif · '+activeBank().questions.length+' soal</p><label>Impor bank JSON<input id="upload" type="file" accept=".json,application/json"></label><div class="row">'+A('Unduh bank aktif','bank','download')+(store.bank?A('Pakai bank bawaan','bank','reset'):'')+'</div><p class="muted">Gunakan empat opsi, kunci berindeks 0–3, pembahasan, dan 10 bab.</p></section>'+
    '<section class="divider"><h2>Rujukan</h2><ul class="list"><li><a href="https://peraturan.bpk.go.id/Details/38518/uu-no-9-tahun-2010" target="_blank" rel="noopener">UU 9/2010 tentang Keprotokolan</a></li><li><a href="https://www.who.int/publications/i/item/9789241594639" target="_blank" rel="noopener">WHO · Five Keys to Safer Food</a></li><li><a href="https://sunnah.com/bukhari:5376" target="_blank" rel="noopener">Sahih al-Bukhari 5376 · Adab makan</a></li><li><a href="https://sunnah.com/bukhari:5409" target="_blank" rel="noopener">Sahih al-Bukhari 5409 · Menghormati makanan</a></li></ul></section></section>';
}
function saveBank(){
  const blob=new Blob([JSON.stringify(activeBank(),null,2)],{type:'application/json'}),link=document.createElement('a');
  link.href=URL.createObjectURL(blob);link.download='Bank_Soal_Professional_Life.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2500);
}
function route(which){
  if(which==='start'){
    const [r,s,l]=store.last||[0,0,0];launch(r,s,'normal',null,l);return;
  }
  if(['rooms','demo','practice'].includes(which))rooms(which);
  else ({home,daily,day,exam:examMenu,results,settings})[which]?.();
}
function audioControl(k){
  if(k==='pause'){player?.pause();if(speech)speechSynthesis.pause();return;}
  if(k==='toggle'){
    store.sound=!store.sound;saved();$('[data-audio=toggle]').textContent=store.sound?'Suara aktif':'Aktifkan suara';
    if(store.sound)audioPlay();else audioStop();startBGM();return;
  }
  if(!store.sound){store.sound=true;saved();$('[data-audio=toggle]').textContent='Suara aktif';startBGM();}
  if(k==='play'&&player?.paused){player.play().catch(()=>{});return;}
  if(k==='play'&&speech&&speechSynthesis.paused){speechSynthesis.resume();return;}
  audioPlay();
}
async function full(){
  const el=$('#visual');
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  if(el.classList.contains('expanded')){el.classList.remove('expanded');return;}
  try{if(el.requestFullscreen)await el.requestFullscreen();else el.classList.add('expanded');}
  catch{el.classList.add('expanded');}
}
function restoreFocus(source){
  if(!source)return;
  const val=[...source.attributes].find(a=>a.name.startsWith('data-'));
  if(!val||source.isConnected)return;
  const target=[...document.querySelectorAll('button')].find(b=>b.getAttribute(val.name)===val.value);
  (target||$('#panel')||main).focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const keyboard=e.detail===0;
  const d=b.dataset;
  if(d.nav)route(d.nav);
  else if(d.open){const [r,s]=d.open.split(',').map(Number);launch(r,s);}
  else if(d.stage!==undefined)launch(room,Number(d.stage),'normal',null,lesson);
  else if(d.lesson)saveLesson(d.lesson);
  else if(d.demo!==undefined){dem=Number(d.demo);showLesson();}
  else if(d.camera){if(d.camera==='full')full();else scene?.camera(d.camera);}
  else if(d.panel){const panel=$('#panel');panel.hidden=!panel.hidden;$('.lab').classList.toggle('only-scene',panel.hidden);b.setAttribute('aria-expanded',String(!panel.hidden));}
  else if(d.audio)audioControl(d.audio);
  else if(d.object&&Date.now()>=blocks)selectObject(d.object);
  else if(d.slot)slot(d.slot);
  else if(d.job)job(d.job);
  else if(d.talk!==undefined)onTalk(Number(d.talk));
  else if(d.meeting!==undefined){scoreLine('Menerima peserta rapat',d.meeting==='0','Gunakan jeda dan jaga jalur masuk.');finish();renderPractice();}
  else if(d.serve!==undefined){scoreLine('Penyajian',d.serve==='0','Konfirmasi pesanan dan amankan jalur sebelum menyajikan.');finish();renderPractice();}
  else if(d.inspect){const i=Number(d.inspect.slice(1));game.inspectChoice=d.inspect[0]==='c'?[...CUT[i],[3,4,6,7,8,9,11,13].includes(i)]:[FOOD[i],'Contoh menu latihan',BASE_FOOD[i]];inspectView();}
  else if(d.pour&&keyboard)job('tap');
  else if(d.daily!==undefined)launch(Number(d.daily),4,'daily');
  else if(d.day){
    if(d.day==='results')results(true);
    if(d.day==='start'){store.day=[];saved();resumeDay();}
    if(d.day==='resume')resumeDay();
  }else if(d.exam)startExam(d.exam);
  else if(d.answer!==undefined)answer(Number(d.answer));
  else if(d.bank==='download')saveBank();
  else if(d.bank==='reset'){delete store.bank;saved();settings();toast('Bank bawaan aktif.');}
  else if(d.summary)results(d.summary==='day');
  else if(d.cert)cert();
  else if(d.print)window.print();
  if(keyboard)restoreFocus(b);
});
document.addEventListener('input',e=>{
  const t=e.target,p=t.dataset.pref;
  if(p){
    store[p]=t.type==='checkbox'?t.checked:t.type==='range'?Number(t.value):t.value;saved();
    if(p==='volume'&&player)player.volume=store.volume;
    if(p==='sound'&&!store.sound)audioStop();
  }else if(t.hasAttribute('data-tilt')&&game){
    game.tilt=Number(t.value);
    $('.meter i').style.left=(50+.9*game.tilt)+'%';$('#balance').textContent=Math.abs(game.tilt)<=18?'Seimbang':'Miring';
    scene?.show({...visual,tilt:game.tilt});
  }
});
document.addEventListener('change',async e=>{
  if(e.target.id!=='upload')return;
  const file=e.target.files?.[0];if(!file)return;
  try{if(file.size>1e6)throw Error('Ukuran file maksimum 1 MB.');
    store.bank=validatedBank(JSON.parse(await file.text()));saved();settings();toast(store.bank.questions.length+' soal berhasil diimpor.');
  }catch(err){e.target.value='';toast(err instanceof SyntaxError?'File JSON tidak dapat dibaca.':err.message);}
});
document.addEventListener('submit',e=>{
  if(e.target.id!=='guest')return;
  e.preventDefault();const values=new FormData(e.target);const name=String(values.get('guestName')).trim(),unit=String(values.get('unit')).trim();
  if(!name||!unit){toast('Nama dan unit tujuan wajib diisi.');return;}
  game.visitor=[name,unit];game.record=false;
  scoreLine('Isi buku tamu',true,'Nama dan unit tujuan telah dicatat.');game.step++;renderPractice();
});
let htmlDrag;
document.addEventListener('dragstart',e=>{
  const b=e.target.closest('[draggable=true][data-object]');if(!b)return;
  htmlDrag=b.dataset.object;e.dataTransfer.setData('text/plain',htmlDrag);e.dataTransfer.effectAllowed='move';
});
document.addEventListener('dragover',e=>{if(htmlDrag&&e.target.closest('[data-slot]'))e.preventDefault();});
document.addEventListener('drop',e=>{
  const b=e.target.closest('[data-slot]');if(!htmlDrag||!b)return;
  e.preventDefault();const item=htmlDrag;htmlDrag=null;slot(b.dataset.slot,item);
});
document.addEventListener('dragend',()=>htmlDrag=null);
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('[data-pour]')){startPour(e);return;}
  const b=e.target.closest('[draggable=true][data-object]');
  if(e.pointerType==='mouse'||!b||activeDrag)return;
  b.setPointerCapture?.(e.pointerId);activeDrag={id:e.pointerId,obj:b.dataset.object,x:e.clientX,y:e.clientY,move:false};
});
document.addEventListener('pointermove',e=>{
  if(activeDrag?.id!==e.pointerId)return;
  activeDrag.move ||= Math.hypot(e.clientX-activeDrag.x,e.clientY-activeDrag.y)>9;
  if(!activeDrag.move)return;
  $('.target')?.classList.remove('target');
  document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]')?.classList.add('target');
});
document.addEventListener('pointerup',e=>{
  endPour();
  if(activeDrag?.id!==e.pointerId)return;
  const move=activeDrag;activeDrag=null;$('.target')?.classList.remove('target');
  if(!move.move)return;
  const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
  if(dest){blocks=Date.now()+330;slot(dest.dataset.slot,move.obj);}
});
document.addEventListener('pointercancel',()=>{activeDrag=null;endPour();$('.target')?.classList.remove('target');});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){activeDrag=null;htmlDrag=null;$('.target')?.classList.remove('target');$('#visual.expanded')?.classList.remove('expanded');}});
window.addEventListener('pagehide',()=>{audioStop();try{ambientNode?.stop();}catch{}});
home();
