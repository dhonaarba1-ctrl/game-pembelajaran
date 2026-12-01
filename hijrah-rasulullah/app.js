(() => {
'use strict';
const {scenes,questions,refs,audioVersion}=window.HIJRAH_DATA;
const main=document.querySelector('#utama');
const panel=document.querySelector('#panel');
const $=selector=>document.querySelector(selector);
const key='hijrah-learning-1';
const defaults={seen:[],point:0,best:{},errors:[],last:[1,0],extra:[],size:1,subtitles:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,volume:.8,speed:1};
function readState(){
  try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}')};}
  catch{return {...defaults};}
}
let state=readState(), sceneIndex=0, partIndex=0, view='', game=null, autoplay=false;
let player=null, utterance=null, talkToken=0, speechIndex=0, progressFrame=0, speaking=false, suspended=false;
const chapters=[
  {title:'Dakwah di Makkah',dates:'Sebelum 610 M – sekitar 620 M',first:1,last:10,image:'s01',body:'Wahyu pertama, seruan tauhid, dan keteguhan menghadapi tekanan.'},
  {title:'Dari Aqabah ke Madinah',dates:'Sekitar 620–622 M',first:11,last:22,image:'s20',body:'Janji perlindungan, persiapan, dan perjalanan menyeberangi Hijaz.'},
  {title:'Membangun Madinah',dates:'Sejak 622 M',first:23,last:27,image:'s26',body:'Masjid, persaudaraan, dan kehidupan bersama setelah hijrah.'},
];
const paths={
  book:'M4 19a2 2 0 0 1 2-2h14M6 3h14v19H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 7h8m-8 4h7',
  pin:'M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  play:'m8 5 12 7-12 7V5Z',
  star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9L12 3Z',
  list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';}
const escapeHTML=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image=(name,alt='',extra='')=>'<img src="assets/'+name+'.webp" alt="'+escapeHTML(alt)+'" decoding="async" '+extra+'>';
const num=n=>String(n).padStart(2,'0');
const idLink=(id,part=1)=>'#adegan/'+id+'/'+part;
const percent=()=>Math.round(state.seen.length*100/totalParts);
const totalParts=scenes.reduce((a,s)=>a+s.parts.length,0);
const chapterOf=id=>chapters.find(c=>id>=c.first&&id<=c.last);
const qFor=id=>[...questions,...state.extra].filter(q=>q.scene===id);
const isSceneDone=s=>s.parts.every(p=>state.seen.includes(p.id));
function storeState(){
  try{localStorage.setItem(key,JSON.stringify(state));}catch{}
  $('#header-progress').innerHTML=percent()+'%<small>Progres</small>';
  $('.progress-disc').style.setProperty('--progress',percent()+'%');
  document.documentElement.style.setProperty('--read',state.size+'rem');
}
function title(kicker,heading,sub='',actions=''){
  return '<header class="page-title"><div><div class="kicker">'+kicker+'</div><h1 tabindex="-1">'+heading+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+actions+'</header>';
}
function page(content){main.innerHTML=content;}
function section(kicker,heading,content,action=''){
  return '<section class="section"><header class="sect-head"><div><div class="kicker">'+kicker+'</div><h2>'+heading+'</h2></div>'+action+'</header>'+content+'</section>';
}
const button=(text,attrs='',kind='')=>'<button type="button" class="btn '+kind+'" '+attrs+'>'+text+'</button>';
const link=(label,href,kind='')=>'<a class="btn '+kind+'" href="'+href+'">'+label+'</a>';
function openPanel(name,content){
  $('#panel-title').textContent=name;
  $('#panel-body').innerHTML=content;
  if (!panel.open) panel.showModal();
}
function showHome(){
  const saved=state.seen.length>0;
  const shortcuts=[
    ['book','Pilih Peristiwa','27 adegan sejarah','#sejarah'],
    ['pin','Peta Perjalanan','5 titik perjalanan','#peta'],
    ['star','Misi Pembelajaran','Tantangan interaktif','#misi'],
  ];
  const quick=shortcuts.map(([sym,name,detail,url])=>'<a href="'+url+'"><span class="quick-icon">'+icon(sym)+'</span><span><strong>'+name+'</strong><small>'+detail+'</small></span></a>').join('');
  const chap=chapters.map(c=>'<a class="chapter" href="#sejarah/'+c.first+'">'+image(c.image,'','loading="lazy" width="640" height="360"')+'<div class="chapter-copy"><span class="kicker">'+c.dates+'</span><h3>'+c.title+'</h3><p>'+c.body+'</p></div></a>').join('');
  page('<section class="hero"><div class="hero-copy"><span class="kicker">Sejarah Kebudayaan Islam · SMP/MTs</span><h1 tabindex="-1">HIJRAH</h1><p class="hero-sub">Perjalanan Dakwah Rasulullah saw. dari Makkah Menuju Madinah</p><p>Ikuti kisahnya, cari hubungan sebab dan akibat, lalu uji pemahamanmu.</p><div class="actions">'+link(icon('play')+(saved?'Lanjutkan Belajar':'Mulai Belajar'),saved?idLink(state.last[0],state.last[1]+1):idLink(1),'gold')+link('Jelajahi Sejarah','#sejarah','ghost')+'</div></div><div class="hero-visual">'+image('cover','Ilustrasi lembah, jalur kafilah, dan oasis di Hijaz','fetchpriority="high" width="1600" height="900"')+'<span>HIJAZ · ABAD KE-7</span></div></section><div class="summary-strip">'+quick+'</div>'+
    section('Alur belajar','Jelajahi tiga babak','<div class="chapter-grid">'+chap+'</div>')+
    section('Belajar dan berlatih','Pilih kegiatan','<div class="tile-grid">'+[
      ['Evaluasi','Sepuluh soal acak dengan pembahasan setiap jawaban.','#evaluasi'],
      ['Bank Soal','Lihat 50 soal bawaan, unduh JSON, atau impor soal tambahan.','#bank'],
      ['Rangkuman','Hubungkan empat alasan hijrah melalui diagram interaktif.','#rangkuman'],
      ['Sumber Materi','Buka referensi Al-Qur’an, hadis, dan sirah.','#sumber'],
    ].map(([t,d,u])=>'<article class="tile"><h3>'+t+'</h3><p>'+d+'</p>'+link(t,u,'outline')+'</article>').join('')+'</div>'));
}
function showIndex(focus){
  page(title('Mode A','Jelajahi Sejarah','Pilih peristiwa atau ikuti urutannya dari Makkah hingga Madinah.',link('Lanjutkan belajar',idLink(state.last[0],state.last[1]+1)))+chapters.map(c=>section(c.dates,c.title,'<div class="index-list">'+scenes.filter(s=>s.id>=c.first&&s.id<=c.last).map(s=>'<a class="scene-link" href="'+idLink(s.id)+'"><span>'+num(s.id)+'</span><span>'+s.title+(isSceneDone(s)?' <small>✓</small>':'')+'</span></a>').join('')+'</div>').replace('class="section"','class="section" id="babak-'+c.first+'"')).join(''));
  if(focus) requestAnimationFrame(()=>$('#babak-'+focus)?.scrollIntoView({block:'start'}));
}
function sourceCard(r){
  const url='<a href="'+escapeHTML(r.url)+'" target="_blank" rel="noopener noreferrer">Buka rujukan</a>';
  if(r.verses) return '<article class="source-card"><div class="kicker">'+r.kind+'</div><h3>'+r.name+'</h3>'+
    r.verses.map(v=>'<div class="ayat"><span class="ay-num">AYAT '+v.number+'</span><p class="arabic" lang="ar" dir="rtl">'+escapeHTML(v.arabic)+'</p><p>'+escapeHTML(v.translation)+'</p></div>').join('')+
    '<p><strong>Terjemahan Kementerian Agama RI</strong></p><p><strong>Tafsir ringkas.</strong> '+r.summary+'</p><p><strong>Konteks dan hubungan.</strong> '+r.context+'</p><p><strong>Hikmah.</strong> '+r.wisdom+'</p>'+url+'</article>';
  return '<article class="source-card"><div class="kicker">'+r.kind+'</div><h3>'+r.name+'</h3><p><strong>'+escapeHTML(r.by)+'</strong></p><p>'+r.quote+'</p><p>'+r.note+'</p>'+url+'</article>';
}
function sources(keys){return keys.map(k=>sourceCard(refs[k])).join('');}
function showSources(){
  page(title('Rujukan','Sumber Materi','Buka teks ayat, riwayat, dan kajian yang digunakan dalam setiap babak.')+
    '<div class="box"><p><strong>Cara membaca sumber.</strong> Teks Arab dan terjemahan diambil dari layanan Al-Qur’an Bimas Islam Kementerian Agama. Tafsir ringkas dan konteks ditulis ulang untuk pembelajaran. Hadis ditampilkan sebagai ringkasan terjemahan. Riwayat sirah dan analisis sejarah diberi label sesuai sumbernya. Seluruh gambar merupakan rekonstruksi ilustratif. Perumpamaan dan hikmah adalah bahan diskusi kelas.</p></div>'+
    section("Al-Qur’an dan riwayat",'Daftar Pustaka','<div class="box">'+sources(Object.keys(refs))+'</div>')+
    section('Per peristiwa','Rujukan setiap adegan','<div class="bank-list">'+scenes.map(s=>'<details><summary>'+num(s.id)+' '+s.title+'</summary><ul>'+s.refs.map(k=>'<li><a href="'+refs[k].url+'" target="_blank" rel="noopener noreferrer">'+refs[k].name+'</a></li>').join('')+'</ul></details>').join('')+'</div>'));
}
function changePart(delta){
  let si=sceneIndex, pi=partIndex+delta;
  if(pi<0){si--;if(si<0)return;pi=scenes[si].parts.length-1;}
  if(pi>=scenes[si].parts.length){si++;pi=0;}
  if(si>=scenes.length){location.hash='#rangkuman';return;}
  location.hash=idLink(si+1,pi+1);
}
function sceneBody(s,part){
  return '<p class="reading" id="reading">'+part.sentences.map((sentence,i)=>'<span data-sentence="'+i+'">'+escapeHTML(sentence)+'</span>').join(' ')+'</p>';
}
function sceneControls(){
  return '<div class="controls" aria-label="Kontrol narasi dan visual">'+
    button('Putar narasi','id="voice"','')+button('Ulangi','id="replay"','subtle')+
    button(state.subtitles?'Subtitle aktif':'Subtitle mati','id="subtitle" aria-pressed="'+state.subtitles+'"','subtle')+
    button(state.motion?'Jeda animasi':'Putar animasi','id="motion" aria-pressed="'+state.motion+'"','subtle')+
    '<label class="control-field">Kecepatan <select id="speed"><option value="0.75">0,75×</option><option value="1">1×</option><option value="1.25">1,25×</option><option value="1.5">1,5×</option></select></label>'+
    '<label class="control-field">Volume <input id="volume" type="range" min="0" max="1" step=".05" value="'+state.volume+'"></label>'+
    '<progress max="1" value="0" id="voice-progress" aria-label="Progres narasi"></progress><span id="audio-status" role="status"></span></div>';
}
function showScene(id,sub){
  sceneIndex=Math.min(scenes.length-1,Math.max(0,(Number(id)||1)-1));
  const s=scenes[sceneIndex];
  partIndex=Math.min(s.parts.length-1,Math.max(0,(Number(sub)||1)-1));
  const part=s.parts[partIndex], chapter=chapterOf(s.id);
  state.last=[s.id,partIndex];
  if (!state.seen.includes(part.id)) state.seen=[...state.seen,part.id];
  storeState();
  const qrefs=s.refs.filter(k=>refs[k].verses), h=s.refs.filter(k=>!refs[k].verses);
  page('<nav class="crumb" aria-label="Jejak navigasi"><a href="#beranda">Menu</a><span>›</span><a href="#sejarah/'+chapter.first+'">'+chapter.title+'</a><span>›</span><span>Peristiwa '+num(s.id)+'/27</span></nav>'+
    '<section class="lesson"><div><div id="frame" class="frame '+(state.motion?'':'still ')+([2,12,14,19].includes(s.id)?'night':'')+'">'+image(part.image,'Rekonstruksi ilustratif '+part.title,'width="840" height="473"')+
    '<div class="atmos"></div><div class="lower-shade"></div><button class="hotspot" id="hotspot" type="button">'+icon('pin')+escapeHTML(s.hotspot[0])+'</button><div class="caption" id="caption" hidden></div></div>'+sceneControls()+
    '<p class="recon">Ilustrasi rekonstruksi sejarah dengan gerak kamera dan lapisan atmosfer.</p></div><aside>'+
    '<article class="box"><div class="kicker">Peristiwa '+num(s.id)+'/27 · Bagian '+(partIndex+1)+'/'+s.parts.length+'</div><h1 tabindex="-1" class="scene-title">'+s.title+'</h1><p class="meta">'+escapeHTML(s.year)+' · '+escapeHTML(s.place)+'</p>'+
    '<h2 class="part-name">'+escapeHTML(part.title)+'</h2>'+sceneBody(s,part)+'</article>'+
    '<div class="actions">'+button('Materi lengkap','id="details"','outline')+(qrefs.length?button('Baca Firman Allah','id="verse"','outline'):'')+(h.length?button(h.some(k=>refs[k].kind==='Hadis sahih')?'Pelajari Hadis':'Riwayat sejarah','id="hadith"','outline'):'')+button('Hikmah','id="wisdom"','outline')+button('A'+(state.size===1?'⁺':state.size===1.15?'⁺⁺':' reset'),'id="textsize" aria-label="Ubah ukuran teks"','subtle')+button('Layar penuh','id="fullscreen"','subtle')+'</div></aside></section>'+
    '<h2 class="timeline-title">Bagian peristiwa</h2><div class="parts">'+s.parts.map((p,i)=>button(escapeHTML(p.title),'data-part="'+i+'"'+(i===partIndex?' aria-current="step"':''),'outline')).join('')+'</div>'+
    '<div class="actions between scene-nav">'+button('Sebelumnya','id="previous" '+(s.id===1&&partIndex===0?'disabled':''),'outline')+button(s.id===27&&partIndex===s.parts.length-1?'Ke rangkuman':'Selanjutnya','id="next"')+'</div>'+
    '<h2 class="timeline-title">Linimasa sejarah</h2><nav class="timeline" aria-label="Linimasa peristiwa">'+scenes.map(entry=>'<a href="'+idLink(entry.id)+'" class="'+(isSceneDone(entry)?'seen':'')+'" title="'+escapeHTML(entry.title)+'" aria-label="'+entry.id+' '+escapeHTML(entry.title)+'"'+(entry.id===s.id?' aria-current="step"':'')+'>'+num(entry.id)+'</a>').join('')+'</nav>');
  $('#speed').value=state.speed;
  $('#voice').onclick=()=>toggleNarration(part);
  $('#replay').onclick=()=>{autoplay=true;playNarration(part);};
  $('#subtitle').onclick=()=>{state.subtitles=!state.subtitles;storeState();$('#subtitle').textContent=state.subtitles?'Subtitle aktif':'Subtitle mati';$('#subtitle').setAttribute('aria-pressed',state.subtitles);paintSentence(activeSentence);};
  $('#motion').onclick=()=>{state.motion=!state.motion;storeState();$('#frame').classList.toggle('still',!state.motion);$('#motion').textContent=state.motion?'Jeda animasi':'Putar animasi';$('#motion').setAttribute('aria-pressed',state.motion);};
  $('#volume').oninput=e=>{state.volume=+e.target.value;storeState();if(player)player.volume=state.volume;};
  $('#speed').onchange=e=>{state.speed=+e.target.value;storeState();if(player)player.playbackRate=state.speed;};
  $('#hotspot').onclick=()=>openPanel(s.hotspot[0],'<p>'+escapeHTML(s.hotspot[1])+'</p>');
  $('#details').onclick=()=>openPanel(s.title,'<p><strong>Waktu.</strong> '+s.year+'</p><p><strong>Lokasi.</strong> '+s.place+'</p><p><strong>Tokoh.</strong> '+s.people+'</p>'+s.parts.map(p=>'<h3>'+p.title+'</h3><p class="reading">'+escapeHTML(p.sentences.join(' '))+'</p>').join('')+'<h3>Hikmah</h3><p>'+s.wisdom+'</p>');
  if(qrefs.length) $('#verse').onclick=()=>openPanel('Baca Firman Allah',(s.id===19?'<div class="ayat"><p class="arabic" lang="ar" dir="rtl">لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا</p><p>Janganlah engkau bersedih, sesungguhnya Allah bersama kita.</p></div>':'')+sources(qrefs));
  if(h.length) $('#hadith').onclick=()=>openPanel('Hadis dan sumber sejarah',sources(h));
  $('#wisdom').onclick=()=>openPanel('Hikmah', '<p>'+escapeHTML(s.wisdom)+'</p>');
  $('#textsize').onclick=e=>{state.size=state.size===1?1.15:state.size===1.15?1.3:1;storeState();e.currentTarget.textContent='A '+Math.round(state.size*100)+'%';};
  $('#fullscreen').onclick=fullScreen;
  $('#previous').onclick=()=>changePart(-1);
  $('#next').onclick=()=>changePart(1);
  document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{location.hash=idLink(s.id,Number(b.dataset.part)+1);});
  if(autoplay)playNarration(part);
}
async function fullScreen(){
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  try{if(!document.documentElement.requestFullscreen)throw new Error();await document.documentElement.requestFullscreen();}
  catch{openPanel('Layar penuh','<p>Kontrol layar penuh tidak tersedia pada browser ini. Gunakan pengaturan layar penuh dari browser bila tersedia.</p>');}
}
let activeSentence=-1;
function paintSentence(index){
  activeSentence=index;
  const selected=$('#reading');
  const caption=$('#caption');
  if(!selected||!caption)return;
  let line='';
  selected.querySelectorAll('[data-sentence]').forEach((node,i)=>{
    node.classList.toggle('spoken',i===index);
    if(i===index)line=node.textContent;
  });
  caption.hidden=!(state.subtitles&&line);
  caption.textContent=line;
}
function voiceUI(playing,paused=false){
  if($('#voice'))$('#voice').textContent=playing?'Jeda narasi':paused?'Lanjutkan narasi':'Putar narasi';
}
function updateVoiceProgress(value){
  if($('#voice-progress'))$('#voice-progress').value=value;
}
function voiceStatus(message){const out=$('#audio-status')||$('#map-audio-status');if(out)out.textContent=message;}
function stopNarration(){
  talkToken++;cancelAnimationFrame(progressFrame);
  if(player){player.onended=null;player.onerror=null;player.pause();player.removeAttribute('src');player.load();player=null;}
  if(utterance){speechSynthesis.cancel();utterance=null;}
  speaking=false;suspended=false;speechIndex=0;activeSentence=-1;voiceUI(false);updateVoiceProgress(0);paintSentence(-1);
}
function playNarration(part){
  stopNarration();
  const token=talkToken;
  voiceStatus('');
  if(!part.cues){startSpeech(part,token);return;}
  const audio=new Audio('assets/audio/'+part.id+'.mp3?v='+encodeURIComponent(audioVersion));
  player=audio;
  audio.volume=state.volume;
  audio.playbackRate=state.speed;
  function tick(){
    if(token!==talkToken||player!==audio)return;
    if(audio.duration>0){
      updateVoiceProgress(audio.currentTime/audio.duration);
      const index=part.cues.findIndex((_,i)=>i===part.cues.length-1||audio.currentTime<part.cues[i+1]);
      if(index!==activeSentence)paintSentence(index);
    }
    if(!audio.paused)progressFrame=requestAnimationFrame(tick);
  }
  audio.onplay=()=>{if(token!==talkToken||player!==audio)return;speaking=true;suspended=false;voiceUI(true);cancelAnimationFrame(progressFrame);tick();};
  audio.onpause=()=>{if(token===talkToken&&!audio.ended){speaking=false;suspended=true;voiceUI(false,true);}};
  audio.onended=()=>{if(token!==talkToken)return;speaking=false;suspended=false;voiceUI(false);updateVoiceProgress(1);paintSentence(-1);};
  const fallback=()=>{
    if(token!==talkToken||player!==audio)return;
    audio.onended=null;audio.onerror=null;audio.onpause=null;audio.pause();player=null;
    startSpeech(part,token);
  };
  audio.onerror=fallback;
  audio.play().catch(e=>{if(token!==talkToken)return;if(e.name==='NotAllowedError'){voiceStatus('Ketuk Putar narasi untuk mengaktifkan audio.');voiceUI(false);return;}fallback();});
}
function startSpeech(part,token){
  if(!('speechSynthesis' in window)){
    voiceStatus('Audio perangkat tidak tersedia. Materi tertulis tetap dapat dibaca.');
    return;
  }
  const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('id'));
  if(!voice){
    voiceStatus('Suara bahasa Indonesia tidak tersedia di perangkat ini. Bacalah materi di layar.');
    return;
  }
  function speak(){
    if(token!==talkToken)return;
    if(speechIndex===part.sentences.length){
      speaking=false;voiceUI(false);updateVoiceProgress(1);paintSentence(-1);return;
    }
    utterance=new SpeechSynthesisUtterance(part.sentences[speechIndex]);
    utterance.lang='id-ID';utterance.voice=voice;utterance.volume=state.volume;utterance.rate=state.speed;
    utterance.onstart=()=>{if(token===talkToken){voiceUI(true);paintSentence(speechIndex);updateVoiceProgress(speechIndex/part.sentences.length);}};
    utterance.onend=()=>{if(token===talkToken){speechIndex++;speak();}};
    utterance.onerror=()=>{if(token===talkToken){voiceStatus('Narasi perangkat gagal diputar.');speaking=false;voiceUI(false);}};
    speaking=true;
    speechSynthesis.speak(utterance);
  }
  speak();
}
function toggleNarration(part){
  autoplay=true;
  if(player&&speaking){player.pause();return;}
  if(player&&suspended){player.play().catch(()=>playNarration(part));return;}
  if(utterance&&speaking){speechSynthesis.pause();speaking=false;suspended=true;voiceUI(false,true);return;}
  if(utterance&&suspended){speechSynthesis.resume();speaking=true;suspended=false;voiceUI(true);return;}
  playNarration(part);
}
const route=[
  {scene:17,name:'Makkah',x:58,y:76,label:'Titik keberangkatan',question:'Apa dasar keberangkatan Rasulullah?',correct:'Izin Allah',wrong:['Kesepakatan pasar','Permintaan Quraisy','Penentuan Najasyi'],explain:'Hadis Aisyah menerangkan bahwa Rasulullah menunggu izin Allah sebelum berangkat.'},
  {scene:19,name:'Gua Tsur',x:64,y:88,label:'Persinggahan di selatan Makkah',question:'Apa alasan singgah di Gua Tsur?',correct:'Menunggu sebelum meneruskan perjalanan',wrong:['Menerima wahyu pertama','Menemui warga Aqabah','Memulai pembangunan masjid'],explain:'Rasulullah dan Abu Bakar singgah tiga malam. Pemandu menjemput sesuai janji.'},
  {scene:20,name:'Jalur pesisir',x:33,y:56,label:'Arah rute dalam riwayat',question:'Apa peran pemandu dalam perjalanan?',correct:'Memilih arah perjalanan yang sesuai medan',wrong:['Menyusun janji peserta Baiat Kedua','Membawa berita setiap malam dari Makkah','Membangun tempat persinggahan di Quba'],explain:'Pemandu memilih arah jalur pesisir berdasarkan pengetahuannya. Garis peta adalah perkiraan.'},
  {scene:21,name:'Quba',x:62,y:33,label:'Persinggahan di pinggir Madinah',question:'Apa yang didirikan di Quba?',correct:'Masjid Quba',wrong:['Darun Nadwah','Rumah Al-Arqam','Masjid Nabawi'],explain:'Rasulullah mendirikan masjid di Quba sebelum melanjutkan ke pusat Madinah.'},
  {scene:22,name:'Madinah',x:65,y:15,label:'Tujuan perjalanan',question:'Siapa yang disebut Ansar?',correct:'Kaum Muslim Madinah yang menolong pendatang',wrong:['Para pendatang yang berasal dari Makkah','Pemandu rombongan melintasi pesisir','Penduduk yang bermigrasi ke Habasyah'],explain:'Ansar menyambut dan menolong Muhajirin yang meninggalkan Makkah.'},
];
function mapSvg(){
  return '<svg viewBox="0 0 640 480" role="img" aria-label="Skema Hijaz dengan Laut Merah di barat dan lima titik hijrah"><defs><pattern id="lines" width="52" height="52" patternUnits="userSpaceOnUse"><path d="M0 0H52V52" fill="none" stroke="#8e8168" opacity=".13"/></pattern></defs><rect width="640" height="480" fill="#eae0c5"/><path d="M0 0H127Q192 57 166 112T173 228T170 322Q199 410 246 480H0Z" fill="#b7d2cb"/><path d="M110 0q82 53 54 118t5 111t-3 93q24 111 84 162" fill="none" stroke="#547970" stroke-width="2"/><rect width="640" height="480" fill="url(#lines)"/><g fill="none" stroke="#a68e62" stroke-width="1.25" opacity=".55"><path d="M252 0q-54 68 -24 125t6 94t4 100t54 161"/><path d="M278 0q-53 82 -27 137t12 84t10 103t48 156"/><path d="M532 0q-55 51 -22 106t-9 120t8 110t27 144"/><path d="M554 0q-51 58 -21 108t-10 123t13 106t31 143"/><path d="M578 0q-53 69 -25 117t-8 104t9 120t50 139"/></g><g fill="#34574d" font-family="system-ui,sans-serif" font-weight="650" font-size="19"><text x="24" y="247" transform="rotate(-12 24 247)">Laut Merah</text><text x="505" y="60">Hijaz</text><text x="517" y="438" font-size="15">U</text></g><path d="m524 400-7 25 7-5 7 5Z" fill="#34574d"/><path d="M371 365Q396 386 410 422Q352 410 301 380Q201 334 211 269Q219 185 397 158L416 72" stroke="#815129" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="8 9" fill="none"/></svg>';
}
let mapIndex=0, mapAnswer=null, mapChoices=[];
function chooseMap(i){
  if(i<0||i>=route.length||i>state.point)return;
  stopNarration();
  mapIndex=i;mapAnswer=null;
  mapChoices=shuffle([route[i].correct,...route[i].wrong]);
  showMap();
  if(autoplay)playNarration(scenes[route[i].scene-1].parts[0]);
  requestAnimationFrame(()=>$('#map-detail')?.focus({preventScroll:true}));
}
function showMap(){
  mapIndex=Math.min(mapIndex,Math.min(state.point,route.length-1));
  const stop=route[mapIndex], s=scenes[stop.scene-1], part=s.parts[0];
  if(!mapChoices.includes(stop.correct))mapChoices=shuffle([stop.correct,...stop.wrong]);
  const nodes=route.map((p,i)=>'<button type="button" class="map-node '+(i===mapIndex?'active':'')+'" style="left:'+p.x+'%;top:'+p.y+'%" data-map="'+i+'" aria-label="'+(i+1)+' '+p.name+(i>state.point?', terkunci':'')+'" '+(i>state.point?'disabled':'')+'>'+String(i+1)+'</button>').join('');
  const list=route.map((p,i)=>button((i<state.point?'✓ ':i>state.point?'Terkunci · ':'')+(i+1)+'. '+p.name,'data-map="'+i+'" '+(i===mapIndex?'aria-current="step"':'')+' '+(i>state.point?'disabled':''),i===mapIndex?'':'outline')).join('');
  const answerFeedback=mapAnswer===null?'':'<div class="feedback '+(mapAnswer===stop.correct?'good':'bad')+'" role="status"><strong>'+(mapAnswer===stop.correct?'Tepat.':'Coba lagi.')+'</strong> '+stop.explain+'</div>';
  page(title('Mode G','Peta Perjalanan Hijrah','Jawab pertanyaan di tiap titik untuk membuka titik berikutnya.')+
    '<div class="map-grid"><div class="box"><div class="map-area">'+mapSvg()+nodes+'</div><p class="map-note">Titik bernomor merujuk ke tempat atau arah yang dikenal melalui sumber. Garis putus-putus adalah skema. Jarak dan posisi pada peta disederhanakan.</p></div>'+
    '<div class="box" id="map-detail" tabindex="-1"><div class="route-list">'+list+'</div><article class="route-detail">'+
    image(part.image,stop.name,'width="840" height="472"')+'<div><div class="kicker">'+stop.label+'</div><h3>'+stop.name+'</h3></div><p>'+escapeHTML(part.sentences.join(' '))+'</p>'+
    '<div class="actions">'+button('Putar narasi','id="voice"','outline')+link('Buka adegan lengkap',idLink(s.id),'outline')+'</div><progress id="voice-progress" class="meter" max="1" value="0" aria-label="Progres narasi"></progress><p id="map-audio-status" class="muted" role="status"></p><p><strong>Hikmah.</strong> '+s.wisdom+'</p>'+
    '<h3>'+stop.question+'</h3><div class="options">'+mapChoices.map((c,i)=>'<button class="option '+(mapAnswer===c?(c===stop.correct?'correct':'wrong'):'')+'" data-map-answer="'+i+'" '+(mapAnswer===stop.correct?'disabled':'')+'><b>'+String.fromCharCode(65+i)+'</b>'+escapeHTML(c)+'</button>').join('')+'</div>'+answerFeedback+
    (mapAnswer===stop.correct?(mapIndex<route.length-1?button('Titik berikutnya','data-map="'+(mapIndex+1)+'"'):link('Lihat hasil perjalanan','#progres')):'')+'</article></div></div>');
  document.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>chooseMap(Number(b.dataset.map)));
  $('#voice').onclick=()=>toggleNarration(part);
  document.querySelectorAll('[data-map-answer]').forEach(b=>b.onclick=()=>{
    mapAnswer=mapChoices[Number(b.dataset.mapAnswer)];
    if(mapAnswer===stop.correct){state.point=Math.max(state.point,mapIndex+1);state.best.peta=Math.round(state.point*100/5);storeState();}
    else recordError(stop.scene,stop.question);
    stopNarration();showMap();const feedback=$('#map-detail [role=status].feedback');if(feedback){feedback.tabIndex=-1;feedback.focus({preventScroll:true});}
  });
}
const modes=[
  {id:'kronologi',letter:'B',title:'Susun Kronologi',desc:'Urutkan lima peristiwa sejarah menggunakan kartu bergambar.'},
  {id:'strategi',letter:'C',title:'Pahami Strategi Rasulullah',desc:'Pilih keputusan yang diambil dalam situasi sejarah.'},
  {id:'sebab',letter:'D',title:'Hubungkan Sebab dan Akibat',desc:'Tarik kartu ke alasan yang paling langsung menjelaskan peristiwa.'},
  {id:'tokoh',letter:'E',title:'Cocokkan Tokoh dan Perannya',desc:'Kenali peran para sahabat serta tokoh yang membantu.'},
  {id:'dalil',letter:'F',title:'Temukan Dalil',desc:'Cocokkan kandungan dan rujukan ayat dengan peristiwa.'},
];
const categories=['Perintah dan izin Allah','Tekanan kaum Quraisy','Dukungan penduduk Madinah','Pengembangan dakwah'];
const reasons=[
  {title:categories[0],kicker:'Dasar keberangkatan',body:'Izin Allah menjadi dasar Rasulullah meninggalkan Makkah. Abu Bakar mendampingi beliau setelah izin diberikan.',scene:17},
  {title:categories[1],kicker:'Keadaan yang mendesak',body:'Penindasan, boikot, kehilangan perlindungan, dan rencana Quraisy memperberat keadaan di Makkah.',scene:16},
  {title:categories[2],kicker:'Perlindungan di tujuan',body:'Warga Yatsrib belajar melalui Mush’ab dan menyatakan kesediaan memberi perlindungan dalam Baiat Aqabah kedua.',scene:14},
  {title:categories[3],kicker:'Tujuan dan dampak',body:'Hijrah memberi ruang untuk membangun masjid, memperkuat persaudaraan, serta membina masyarakat.',scene:26},
];
function showSummary(){
  page(title('Empat alasan hijrah','Rangkuman','Pilih alasan untuk membuka hubungan sebab dan akibat.')+
    '<div class="box"><div class="reason-diagram" aria-label="Diagram empat alasan yang berkaitan dengan hijrah">'+
    reasons.map((r,i)=>'<button type="button" class="reason-node" data-reason="'+i+'" aria-pressed="'+(i===0)+'"><span>'+r.kicker+'</span><strong>'+r.title+'</strong></button>').join('')+
    '<div class="reason-center"><span>MAKKAH · MADINAH</span><strong>Hijrah Rasulullah saw.</strong></div></div><hr class="small-divider"><div id="reason-text"></div></div>'+
    section('Dari Makkah ke Madinah','Hubungan peristiwa','<div class="chapter-grid">'+[
      ['Dakwah di Makkah','Tekanan memperbesar kebutuhan tempat aman.','#adegan/6/1'],
      ['Aqabah dan perjalanan','Perlindungan di tujuan bertemu dengan petunjuk, izin, serta ikhtiar perjalanan.','#adegan/14/1'],
      ['Madinah','Masyarakat yang lebih terorganisasi membantu dakwah berkembang.','#adegan/26/1'],
    ].map(([t,d,u])=>'<article class="tile"><h3>'+t+'</h3><p>'+d+'</p>'+link('Pelajari peristiwa',u,'outline')+'</article>').join('')+'</div>')+
    '<div class="actions section">'+link('Buka empat subadegan',idLink(27),'outline')+link('Latihan sebab dan akibat','#main/sebab')+'</div>');
  const choose=i=>{$('#reason-text').innerHTML='<div class="kicker">'+reasons[i].kicker+'</div><h2>'+reasons[i].title+'</h2><p class="reading">'+reasons[i].body+'</p><p>'+link('Buka peristiwa terkait',idLink(reasons[i].scene),'outline')+'</p>';document.querySelectorAll('[data-reason]').forEach((b,j)=>{b.setAttribute('aria-pressed',i===j);});};
  document.querySelectorAll('[data-reason]').forEach(b=>b.onclick=()=>choose(Number(b.dataset.reason)));
  choose(0);
}
function showModes(){
  page(title('Mode B–G','Misi Pembelajaran','Pilih misi setelah belajar atau kerjakan sambil meninjau peristiwa.')+
    '<div class="tile-grid">'+[...modes,{id:'peta',letter:'G',title:'Misi Perjalanan Hijrah',desc:'Selesaikan pertanyaan dari Makkah sampai Madinah.'}].map(m=>'<article class="tile"><div class="kicker">Mode '+m.letter+'</div><h3>'+m.title+'</h3><p>'+m.desc+'</p><small>Nilai terbaik '+(state.best[m.id]??'–')+'</small>'+link('Mulai misi',m.id==='peta'?'#peta':'#main/'+m.id)+'</article>').join('')+'</div>');
}
function shuffle(values){
  const copy=[...values];
  for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
}
function prompt(scene,question,correct,wrong,explanation,art=null){
  return {scene,question,correct,options:shuffle([correct,...wrong]),explanation,art};
}
function asPrompt(q){return {scene:q.scene,question:q.question,correct:q.options[q.answerIndex],options:shuffle(q.options),explanation:q.explanation};}
function taskSet(id){
  if(id==='evaluasi')return shuffle([...questions,...state.extra]).slice(0,10).map(asPrompt);
  if(id==='strategi')return shuffle([
    prompt(7,'Tekanan di Makkah membuat sebagian sahabat memerlukan perlindungan. Langkah apa diambil Rasulullah?', 'Mengizinkan sebagian sahabat menuju Habasyah', ['Memulai pembangunan masjid di Quba','Meminta semua keluarga tinggal di lembah boikot','Mengarahkan semua sahabat ke Thaif'], 'Rasulullah mengizinkan sebagian sahabat mencari perlindungan dari penguasa yang adil di Habasyah.','s07'),
    prompt(13,'Penduduk Yatsrib sudah berjanji menjaga iman dan akhlak. Bagaimana pembinaan diteruskan?', 'Mengutus Mush’ab mengajarkan Al-Qur’an di Yatsrib', ['Menetapkan rute hijrah sebelum warga belajar','Meminta Najasyi memimpin pembinaan warga','Menunggu Piagam Madinah sebelum mengajar'], 'Mush’ab dan As’ad membantu warga memahami Islam sebelum hijrah berlangsung.','s13'),
    prompt(17,'Abu Bakar ingin ikut berangkat. Apa yang diminta Rasulullah saat izin belum diberikan?', 'Menunggu sambil mempersiapkan perjalanan', ['Berangkat sendiri langsung ke Quba','Mencari persetujuan musyawarah Quraisy','Menunda sampai masjid di Madinah selesai'], 'Rasulullah menunggu izin Allah. Abu Bakar telah mempersiapkan dua unta.','s17'),
    prompt(18,'Rombongan perlu menempuh perjalanan di medan yang sulit. Apa langkah yang diambil?', 'Mempercayakan arah kepada pemandu berpengalaman', ['Mengandalkan rute yang dipilih para pengejar','Meminta setiap pendatang membuat rute sendiri','Memakai jalur yang ditetapkan dalam piagam'], 'Hadis menyebut pemandu yang dipercaya dan memahami arah jalur pesisir.','s18'),
    prompt(24,'Banyak pendatang kehilangan pekerjaan dan akses pada harta. Apa langkah pembinaan yang ditempuh?', 'Mempersaudarakan Muhajirin dan Ansar', ['Menunda kegiatan ekonomi sampai semua kembali','Mengalihkan bantuan untuk perjalanan ke Thaif','Meminta pendatang tinggal sendiri di luar kota'], 'Persaudaraan menghubungkan pendatang dengan warga, termasuk agar mereka mendapat kesempatan mandiri.','s24'),
  ]);
  if(id==='sebab')return shuffle([
    [17,'Rasulullah menunggu izin untuk berangkat.',0,'Hadis Aisyah menerangkan bahwa izin Allah menjadi dasar keberangkatan. Persiapan perjalanan mendukung pelaksanaannya.'],
    [6,'Sebagian sahabat mengalami penindasan di Makkah.',1,'Tekanan membuat kebutuhan perlindungan mendesak. Peristiwa ini juga menjelaskan hijrah sebagian sahabat ke Habasyah.'],
    [8,'Hubungan perdagangan dan sosial dengan Bani Hasyim dan Bani Muthalib dibatasi.',1,'Boikot adalah tekanan sosial. Solidaritas keluarga membantu mereka bertahan.'],
    [14,'Peserta Baiat Aqabah kedua berjanji memberi perlindungan.',2,'Baiat memberi jaminan sosial di tujuan. Dasar keberangkatan Rasulullah tetap izin Allah.'],
    [13,'Mush’ab mengajar warga Yatsrib antara dua baiat.',2,'Pembinaan memperbesar dukungan warga. Tindakan ini juga menjadi contoh pengembangan dakwah.'],
    [23,'Masjid dibangun sebagai ruang ibadah dan pendidikan di Madinah.',3,'Masjid membantu pembinaan berkembang dan menunjukkan dampak positif hijrah.'],
    [25,'Kelompok masyarakat menyusun kesepakatan tentang keamanan dan tanggung jawab bersama.',3,'Kesepakatan membina masyarakat yang lebih teratur dan menyediakan kondisi bagi kelanjutan dakwah.'],
  ].map(([scene,question,n,explanation])=>({scene,question,correct:categories[n],options:categories,explanation,art:'s'+num(scene)})));
  if(id==='tokoh'){
    const roles=[
      [17,'Abu Bakar','Mendampingi Rasulullah saat hijrah','Menunggu izin dan menemani Rasulullah selama perjalanan.'],
      [18,'Asma binti Abu Bakar','Menyiapkan dan mengikat bekal','Asma menggunakan ikat pinggangnya untuk membantu mengikat bekal.'],
      [18,'Ali bin Abi Thalib','Mengembalikan titipan menurut sirah','Rincian ini berasal dari literatur sirah.'],
      [13,'Mush’ab bin Umair','Mengajar Al-Qur’an di Yatsrib','Pengajarannya membantu menyiapkan masyarakat sebelum hijrah.'],
      [7,'Raja Najasyi','Melindungi para pengungsi di Habasyah','Raja mendengar penjelasan Ja’far dan memberi perlindungan.'],
      [7,'Ja’far bin Abi Thalib','Menjelaskan Islam di hadapan Najasyi','Menurut sirah, Ja’far juga membacakan bagian Surah Maryam.'],
      [18,'Abdullah bin Uraiqith','Memandu rombongan melalui jalur perjalanan','Hadis menerangkan peran pemandu, sedangkan nama dikenal dari sirah.'],
      [18,'Abdullah bin Abu Bakar','Membawa kabar dari Makkah saat di Tsur','Informasi membantu rombongan menunggu dan bersiap melanjutkan perjalanan.'],
      [18,'Amir bin Fuhairah','Mengurus kawanan kambing dan menyediakan susu','Perannya dijelaskan dalam hadis panjang tentang hijrah.'],
    ];
    return shuffle(roles).map(([s,t,c,e])=>prompt(s,'Apa peran '+t+'?',c,shuffle(roles.filter(r=>r[2]!==c)).slice(0,3).map(r=>r[2]),e,s===7?'s07':'s'+num(s)));
  }
  const picks=[
    [2,'alaq','Rujukan apa yang memuat wahyu pertama yang diterima di Gua Hira?'],
    [4,'shuara','Rujukan mana yang memerintahkan agar kerabat dekat diberi peringatan?'],
    [15,'nahl','Rujukan mana yang membahas hijrah setelah dizalimi dan sikap tawakal?'],
    [16,'anfal','Rujukan mana yang menyebut rencana menahan, membunuh, atau mengusir Rasulullah?'],
    [19,'taubah40','Rujukan mana yang menceritakan pertolongan Allah saat dua orang berada di gua?'],
    [21,'taubah108','Rujukan mana yang memuji masjid yang didirikan atas takwa?'],
    [24,'hasyr','Rujukan mana yang memuji kaum pendatang dan ketulusan para penolong Madinah?'],
  ];
  return shuffle(picks).map(([s,r,q])=>({...prompt(s,q,refs[r].name,shuffle(picks.filter(p=>p[1]!==r)).slice(0,3).map(p=>refs[p[1]].name),refs[r].context),ref:r}));
}
function recordError(scene,question){
  state.errors=[{scene,question},...state.errors.filter(e=>e.question!==question)].slice(0,45);storeState();
}
function saveScore(id,result){
  const previous=state.best[id];
  state.best[id]=Math.max(previous??0,result);
  if(id==='evaluasi')state.lastEval=result;
  storeState();
}
function modeInfo(id){
  return modes.find(m=>m.id===id)||{title:'Evaluasi',letter:'',id:'evaluasi'};
}
function startGame(id){
  if(id==='kronologi'){startSort();return;}
  game={id,items:taskSet(id),step:0,pick:null,correct:0,wrong:[]};
  showQuestion(true);
}
function showQuestion(focus=false){
  const g=game, m=modeInfo(g.id), q=g.items[g.step], done=g.pick!==null;
  const feedback=!done?'':'<div class="feedback '+(g.pick===q.correct?'good':'bad')+'" id="quiz-feedback" tabindex="-1" role="status"><strong>'+(g.pick===q.correct?'Jawaban tepat.':'Jawaban perlu diperbaiki.')+'</strong> '+escapeHTML(q.explanation)+'</div>';
  const text=escapeHTML(q.question);
  const promptCard=q.art?'<div class="challenge-art">'+image(q.art,'Ilustrasi konteks peristiwa','width="420" height="236"')+'<h2>'+text+'</h2></div>':'<h2>'+text+'</h2>';
  const choices=q.options.map((v,i)=>'<button class="option '+(done&&v===q.correct?'correct':done&&v===g.pick?'wrong':'')+'" data-answer="'+i+'" '+(done?'disabled':'')+'><b>'+String.fromCharCode(65+i)+'</b><span>'+escapeHTML(v)+'</span></button>').join('');
  page(title(m.letter?'Mode '+m.letter:'Uji pemahaman',m.title,'',link('Kembali ke misi','#misi','outline'))+
    '<article class="question"><div class="kicker">Tantangan '+(g.step+1)+'/'+g.items.length+'</div><progress class="meter" max="'+g.items.length+'" value="'+g.step+'" aria-label="Progres tantangan"></progress>'+
    (g.id==='sebab'?'<p class="muted">Tarik kartu atau pilih kategori. Pilih hubungan yang paling langsung.</p><div id="cause-card" class="cause-card" draggable="true">'+promptCard+'</div>':promptCard)+
    '<div class="'+(g.id==='sebab'?'drop-grid':'options')+'">'+choices+'</div>'+feedback+
    (done?'<div class="actions">'+button(g.step+1===g.items.length?'Lihat hasil':'Soal berikutnya','id="quiz-next"')+(q.ref?button('Baca ayat','id="review-verse"','outline'):'')+link('Tinjau peristiwa',idLink(q.scene),'outline')+'</div>':'')+'</article>');
  function select(i){
    if(g.pick!==null)return;
    g.pick=q.options[i];
    if(g.pick===q.correct)g.correct++;
    else{g.wrong.push(q);recordError(q.scene,q.question);}
    showQuestion();
    $('#quiz-feedback')?.focus({preventScroll:true});
  }
  document.querySelectorAll('[data-answer]').forEach(b=>{
    const i=Number(b.dataset.answer);
    b.onclick=()=>select(i);
    if(g.id==='sebab'&&!done){
      b.ondragover=e=>{e.preventDefault();b.classList.add('dragover');};
      b.ondragleave=()=>b.classList.remove('dragover');
      b.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('text/plain')==='hijrah-cause')select(i);};
    }
  });
  if(g.id==='sebab'&&!done)installCauseDrag(select);
  if(done){
    $('#quiz-next').onclick=()=>{g.pick=null;g.step++;if(g.step===g.items.length)finishGame();else showQuestion(true);};
    if(q.ref)$('#review-verse').onclick=()=>openPanel('Baca Firman Allah',sourceCard(refs[q.ref]));
  }
  if(focus)main.querySelector('h1')?.focus({preventScroll:true});
}
function installCauseDrag(select){
  const card=$('#cause-card');
  card.ondragstart=e=>{e.dataTransfer.setData('text/plain','hijrah-cause');e.dataTransfer.effectAllowed='move';};
  let start=null;
  card.onpointerdown=e=>{
    if(e.pointerType==='mouse')return;
    start=[e.clientX,e.clientY];card.setPointerCapture(e.pointerId);
  };
  card.onpointermove=e=>{
    if(!start)return;
    const x=e.clientX-start[0],y=e.clientY-start[1];
    if(Math.hypot(x,y)>8)card.classList.add('dragging');
    card.style.transform='translate('+x+'px,'+y+'px)';
    document.querySelectorAll('.dragover').forEach(b=>b.classList.remove('dragover'));
    card.style.pointerEvents='none';
    document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-answer]')?.classList.add('dragover');
    card.style.pointerEvents='';
  };
  const reset=()=>{start=null;card.style.transform='';card.classList.remove('dragging');document.querySelectorAll('.dragover').forEach(b=>b.classList.remove('dragover'));};
  card.onpointercancel=reset;
  card.onpointerup=e=>{
    if(!start)return;
    const active=card.classList.contains('dragging');reset();
    if(active){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-answer]');if(target)select(Number(target.dataset.answer));}
  };
}
function finishGame(){
  const g=game,m=modeInfo(g.id),score=Math.round(100*g.correct/g.items.length);
  saveScore(g.id,score);
  page(title('Hasil',m.title,'Sesi selesai.')+'<article class="question"><div class="kicker">Nilai</div><h2>'+score+' / 100</h2><p>'+g.correct+' dari '+g.items.length+' jawaban tepat.</p>'+
    (g.wrong.length?'<h3 class="timeline-title">Peristiwa yang bisa ditinjau ulang</h3><ul>'+g.wrong.map(q=>'<li><a href="'+idLink(q.scene)+'">'+scenes[q.scene-1].title+'</a> · '+escapeHTML(q.question)+'</li>').join('')+'</ul>':'<p class="feedback good">Semua jawaban tepat.</p>')+
    '<div class="actions section">'+button('Main lagi','id="retry"')+link('Lihat progres','#progres','outline')+'</div></article>');
  $('#retry').onclick=()=>startGame(g.id);
  main.querySelector('h1')?.focus({preventScroll:true});
}
const orderTracks=[
  [2,4,7,9,17,19,21,23,26],
  [4,7,8,10,11,12,13,14,17,19,20,21,22,26],
  [2,8,10,12,14,15,17,19,22,23,26],
];
const orderContext={
  2:'Wahyu pertama menandai awal kenabian.',4:'Seruan terbuka berlangsung pada masa Makkah.',7:'Rombongan awal mencari suaka di Habasyah pada masa tekanan Makkah.',8:'Boikot berlangsung sesudah awal hijrah ke Habasyah.',9:'Rasulullah kehilangan dua pendukung sesudah masa boikot.',10:'Sesudah kehilangan dukungan, Rasulullah mencari peluang di Thaif.',11:'Pertemuan awal Yatsrib mendahului kedua baiat.',12:'Baiat pertama mendahului pengutusan Mush’ab.',13:'Pembinaan Mush’ab berlangsung di antara dua baiat.',14:'Baiat kedua menyiapkan perlindungan sebelum keberangkatan para sahabat.',15:'Banyak sahabat berangkat lebih dahulu ke Yatsrib.',17:'Izin diberikan menjelang keberangkatan Rasulullah.',19:'Gua Tsur didatangi pada awal perjalanan hijrah Rasulullah.',20:'Perjalanan diteruskan setelah tiga malam di Tsur.',21:'Quba disinggahi sebelum rombongan tiba di pusat Madinah.',22:'Kedatangan membuka babak kehidupan baru di pusat Madinah.',23:'Masjid Nabawi dibangun di pusat Madinah setelah hijrah.',26:'Pengembangan masyarakat berlangsung dalam tahun-tahun sesudah hijrah.',
};
function startSort(){
  const track=orderTracks[Math.floor(Math.random()*orderTracks.length)];
  const correct=shuffle(track).slice(0,5).sort((a,b)=>a-b);
  let order=shuffle(correct);
  if(order.every((id,i)=>id===correct[i]))order=[...order.slice(1),order[0]];
  game={id:'kronologi',order,correct,result:null,drag:null};
  showSort();
}
function showSort(focusId=null, direction=null){
  const g=game, done=g.result!==null;
  const rows=g.order.map((id,i)=>'<li class="sort-card" '+(done?'':'draggable="true"')+' data-sort-id="'+id+'">'+image(scenes[id-1].parts[0].image,'','width="86" height="56"')+'<span>'+scenes[id-1].title+'</span><div class="actions">'+button('↑','data-move="-1" aria-label="Naikkan '+escapeHTML(scenes[id-1].title)+'" '+(i===0||done?'disabled':''),'outline')+button('↓','data-move="1" aria-label="Turunkan '+escapeHTML(scenes[id-1].title)+'" '+(i===g.order.length-1||done?'disabled':''),'outline')+'</div></li>').join('');
  const report=done?'<div class="feedback '+(g.result===100?'good':'bad')+'" id="sort-feedback" tabindex="-1" role="status"><strong>Nilai '+g.result+'/100.</strong> Lihat urutan sejarah dan alasannya.<ol>'+g.correct.map(id=>'<li><a href="'+idLink(id)+'">'+scenes[id-1].title+'</a>. '+orderContext[id]+'</li>').join('')+'</ol></div>':'';
  page(title('Mode B','Susun Kronologi','Tarik kartu atau gunakan tombol naik dan turun. Mulai dari peristiwa paling awal.',link('Kembali ke misi','#misi','outline'))+'<article class="question"><ol class="sort-board">'+rows+'</ol>'+report+button(done?'Susun kartu baru':'Periksa urutan','id="sort-action"')+'</article>');
  function move(from,to,step){
    if(from===to||from<0||to<0||to>=g.order.length)return;
    const [id]=g.order.splice(from,1);
    g.order.splice(to,0,id);
    showSort(id,step);
  }
  document.querySelectorAll('[data-sort-id]').forEach((row,i)=>{
    if(done)return;
    row.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const d=+b.dataset.move;move(i,i+d,d);});
    row.ondragstart=e=>{g.drag=i;e.dataTransfer.setData('text/plain','hijrah-sort');e.dataTransfer.effectAllowed='move';row.classList.add('dragging');};
    row.ondragend=()=>{row.classList.remove('dragging');g.drag=null;};
    row.ondragover=e=>e.preventDefault();
    row.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('text/plain')==='hijrah-sort'&&g.drag!==null)move(g.drag,i,null);g.drag=null;};
  });
  $('#sort-action').onclick=()=>{
    if(done){startSort();return;}
    g.result=g.order.filter((id,i)=>g.correct[i]===id).length*20;
    saveScore(g.id,g.result);
    g.order.forEach((id,i)=>{if(g.correct[i]!==id)recordError(id,'Urutan peristiwa '+scenes[id-1].title);});
    showSort();$('#sort-feedback').focus({preventScroll:true});
  };
  if(focusId&&direction){
    const row=$('[data-sort-id="'+focusId+'"]');
    (row?.querySelector('[data-move="'+direction+'"]:not(:disabled)')||row?.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
  }
}
function validateBank(raw){
  const parsed=Array.isArray(raw)?raw:raw?.questions;
  if(!Array.isArray(parsed)||parsed.length<1||parsed.length>200)throw new Error('Gunakan array berisi 1 sampai 200 soal.');
  const existing=[...questions,...state.extra];
  const ids=new Set(existing.map(q=>q.id.toLowerCase()));
  const normalize=s=>s.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
  const stems=new Set(existing.map(q=>normalize(q.question)));
  function string(v,min,max){return typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max;}
  return parsed.map((q,i)=>{
    const prefix='Soal '+(i+1)+'. ';
    if(!q||!string(q.id,1,64)||!/^[a-zA-Z0-9_.-]+$/.test(q.id))throw new Error(prefix+'ID harus berisi huruf, angka, titik, garis bawah, atau setrip.');
    if(ids.has(q.id.toLowerCase()))throw new Error(prefix+'ID sudah digunakan.');
    if(!Number.isInteger(q.scene)||q.scene<1||q.scene>scenes.length)throw new Error(prefix+'Field scene harus berupa bilangan 1–27.');
    if(!['mudah','sedang','sulit'].includes(q.difficulty))throw new Error(prefix+'Pilih kesulitan mudah, sedang, atau sulit.');
    if(!string(q.question,5,450)||!string(q.explanation,5,900))throw new Error(prefix+'Pertanyaan atau penjelasan kosong atau melebihi batas.');
    if(stems.has(normalize(q.question)))throw new Error(prefix+'Pertanyaan sudah ada.');
    if(!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>!string(o,1,300))||new Set(q.options.map(normalize)).size!==4)throw new Error(prefix+'Soal harus memiliki empat pilihan berbeda.');
    if(!Number.isInteger(q.answerIndex)||q.answerIndex<0||q.answerIndex>3)throw new Error(prefix+'Field answerIndex harus berupa bilangan 0–3.');
    ids.add(q.id.toLowerCase());stems.add(normalize(q.question));
    return {id:q.id,scene:q.scene,difficulty:q.difficulty,question:q.question.trim(),options:q.options.map(s=>s.trim()),answerIndex:q.answerIndex,explanation:q.explanation.trim()};
  });
}
function showBank(message='',good=false){
  const bank=[...questions,...state.extra];
  page(title('Latihan','Bank Soal',questions.length+' soal bawaan'+(state.extra.length?' dan '+state.extra.length+' soal tambahan.':'.')+' Evaluasi mengambil 10 soal secara acak.',link('Mulai evaluasi','#evaluasi'))+
    '<div class="box"><div class="actions"><a class="btn outline" href="bank-soal.json" download>Unduh bank soal JSON</a><label class="btn subtle upload">Impor JSON tambahan<input id="bank-file" type="file" accept=".json,application/json"></label></div>'+
    '<p class="muted">Gunakan struktur file contoh. Nomor jawaban dimulai dari 0 dan setiap soal merujuk ke peristiwa 1–27.</p>'+(message?'<p id="bank-message" class="feedback '+(good?'good':'bad')+'" tabindex="-1" role="status">'+escapeHTML(message)+'</p>':'')+
    '<label class="control-field" for="bank-search">Cari soal <input id="bank-search" type="search" placeholder="Kata kunci"></label><p id="bank-count" role="status"></p></div>'+
    '<div class="bank-list">'+bank.map(q=>'<details data-bank-item><summary class="break">'+escapeHTML(q.id)+' · '+escapeHTML(q.question)+'</summary><ol type="A">'+q.options.map((o,i)=>'<li>'+escapeHTML(o)+(i===q.answerIndex?' <strong>✓</strong>':'')+'</li>').join('')+'</ol><p>'+escapeHTML(q.explanation)+'</p><p>Kesulitan '+escapeHTML(q.difficulty)+' · <a href="'+idLink(q.scene)+'">'+scenes[q.scene-1].title+'</a></p></details>').join('')+'</div>');
  $('#bank-count').textContent=bank.length+' soal';
  $('#bank-search').oninput=e=>{
    const search=e.target.value.toLocaleLowerCase('id').trim();
    let found=0;document.querySelectorAll('[data-bank-item]').forEach((d,i)=>{d.hidden=![bank[i].question,bank[i].id,scenes[bank[i].scene-1].title].some(s=>s.toLocaleLowerCase('id').includes(search));if(!d.hidden)found++;});
    $('#bank-count').textContent=found+' soal';
  };
  $('#bank-file').onchange=async e=>{
    const file=e.currentTarget.files[0];
    if(!file)return;
    try{
      if(file.size>700000)throw new Error('Ukuran file maksimal 700 KB.');
      const added=validateBank(JSON.parse(await file.text()));
      if(view!=='bank')return;
      if(state.extra.length+added.length>300)throw new Error('Jumlah soal tambahan maksimal 300 per perangkat.');
      state.extra=[...state.extra,...added];storeState();
      showBank(added.length+' soal berhasil ditambahkan.',true);
    }catch(err){if(view==='bank')showBank(err instanceof SyntaxError?'File tidak berisi JSON yang valid.':err.message);}
    $('#bank-message')?.focus();
  };
}
function showEvaluation(){
  page(title('Uji pemahaman','Evaluasi','Setiap sesi mengambil 10 soal acak dari bank yang tersedia.')+
    '<article class="question"><h2>Siap mengerjakan?</h2><p>Pilih satu jawaban pada setiap soal. Setelah memilih, kamu dapat membaca alasannya dan membuka peristiwa terkait.</p><p class="feedback">Nilai terbaik '+(state.best.evaluasi??'–')+' · Nilai terakhir '+(state.lastEval??'–')+'</p>'+
    '<div class="actions">'+button('Mulai 10 soal','id="start-eval"')+link('Lihat bank soal','#bank','outline')+'</div></article>');
  $('#start-eval').onclick=()=>startGame('evaluasi');
}
function showProgress(){
  const skills=[...modes,{id:'peta',title:'Misi Perjalanan Hijrah'},{id:'evaluasi',title:'Evaluasi'}];
  const errors=state.errors.slice(0,12);
  const complete=state.seen.length===totalParts&&state.lastEval!==undefined;
  page(title('Hasil belajar','Progres Pembelajaran','Progres tersimpan di browser ini.')+
    '<div class="stat-grid"><div class="box"><strong>'+percent()+'%</strong>Materi telah dibuka</div><div class="box"><strong>'+scenes.filter(isSceneDone).length+'/27</strong>Peristiwa lengkap</div><div class="box"><strong>'+state.point+'/5</strong>Titik perjalanan tuntas</div><div class="box"><strong>'+(state.lastEval??'–')+'</strong>Nilai evaluasi terakhir</div></div>'+
    section('Materi','Progres tiap babak','<div class="progress-list">'+chapters.map(c=>{const p=scenes.slice(c.first-1,c.last).flatMap(s=>s.parts);const done=p.filter(s=>state.seen.includes(s.id)).length;return '<div class="box"><h3>'+c.title+'</h3><progress class="meter" max="'+p.length+'" value="'+done+'" aria-label="Progres '+c.title+'"></progress><small>'+done+' dari '+p.length+' subadegan</small></div>';}).join('')+'</div>')+
    section('Misi dan evaluasi','Nilai terbaik','<div class="stat-grid">'+skills.map(m=>'<div class="box"><strong>'+(state.best[m.id]??'–')+'</strong>'+m.title+'</div>').join('')+'</div>')+
    section('Tinjau materi','Riwayat kesalahan','<div class="box">'+(errors.length?'<ol>'+errors.map(e=>'<li><a href="'+idLink(e.scene)+'">'+scenes[e.scene-1].title+'</a> · '+escapeHTML(e.question)+'</li>').join('')+'</ol>':'<p>Riwayat ini akan terisi setelah kamu mengerjakan misi atau evaluasi.</p>')+'</div>')+
    section('Hasil akhir','Sertifikat penyelesaian','<div class="box">'+(complete?'<form id="cert-form"><label>Nama siswa <input required id="cert-name" type="text" maxlength="80" autocomplete="name"></label> <button type="submit" class="btn">Buat sertifikat</button></form>':'<p>Buka semua subadegan dan kerjakan satu sesi evaluasi untuk membuat sertifikat.</p><div class="actions scene-nav">'+link('Lanjutkan materi',idLink(state.last[0],state.last[1]+1),'outline')+link('Ke evaluasi','#evaluasi','outline')+'</div>')+'</div>'));
  if(complete)$('#cert-form').onsubmit=e=>{e.preventDefault();const name=$('#cert-name').value.trim();if(!name){$('#cert-name').focus();return;}showCertificate(name);};
}
function showCertificate(name){
  const date=new Intl.DateTimeFormat('id-ID',{dateStyle:'long'}).format(new Date());
  page('<div class="actions no-print" style="margin-bottom:1rem">'+button('Cetak / Simpan PDF','id="print"')+button('Kembali ke progres','id="back-progress"','outline')+'</div><section class="certificate">'+
    '<img src="assets/logo.svg" alt="" width="66" height="66"><span class="kicker">Sejarah Kebudayaan Islam</span><h2>Sertifikat Penyelesaian Pembelajaran</h2><p>Diberikan kepada</p><strong>'+escapeHTML(name)+'</strong><p>Telah menyelesaikan pembelajaran <b>HIJRAH — Perjalanan Dakwah Rasulullah saw. dari Makkah Menuju Madinah</b>.</p><p>27 peristiwa sejarah · Nilai evaluasi terbaik '+state.best.evaluasi+'/100</p><p>'+escapeHTML(date)+'</p></section>');
  $('#print').onclick=()=>window.print();
  $('#back-progress').onclick=()=>{showProgress();main.querySelector('h1')?.focus();};
}
function navigate(){
  const [target='',a='',b='']=location.hash.slice(1).split('/');
  if(target==='utama'){main.focus();return;}
  if(panel.open)panel.close();
  stopNarration();
  view=target||'beranda';
  if(view!=='adegan'&&view!=='peta')autoplay=false;
  const routes={
    beranda:showHome,sejarah:()=>showIndex(Number(a)),adegan:()=>showScene(a,b),
    peta:()=>{mapIndex=Math.min(state.point,route.length-1);mapAnswer=null;mapChoices=[];showMap();},
    misi:showModes,main:()=>{if(modes.some(m=>m.id===a))startGame(a);else showModes();},
    evaluasi:showEvaluation,bank:showBank,progres:showProgress,rangkuman:showSummary,sumber:showSources,
  };
  (routes[view]||showHome)();
  const navView=({adegan:'sejarah',main:'misi'})[view]||view;
  document.querySelectorAll('.main-nav a').forEach(l=>{if(l.hash==='#'+navView)l.setAttribute('aria-current','page');else l.removeAttribute('aria-current');});
  window.scrollTo(0,0);
  main.querySelector('h1')?.focus({preventScroll:true});
}
$('#close-panel').onclick=()=>panel.close();
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();};
window.addEventListener('hashchange',navigate);
window.addEventListener('pagehide',stopNarration);
document.addEventListener('fullscreenchange',()=>{if($('#fullscreen'))$('#fullscreen').textContent=document.fullscreenElement?'Keluar layar penuh':'Layar penuh';});
storeState();
navigate();
})();
