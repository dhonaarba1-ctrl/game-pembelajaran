/* Contextual photographic shots for the practice stage. */
(() => {
  const poseFrame={stand:0,slouch:1,guide:2,point:3,sit:4,phone:5,give:6,cross:2,walk:0,groom:0};
  const known={phone:'phone',laptop:'laptop',calendar:'calendar',book:'book',pen:'book',folder:'folder',badge:'badge',card:'badge',
    fork:'fork',knife:'knife',spoon:'spoon',butter:'butter',dessert:'spoon',plate:'plate',saucer:'plate',bowl:'bowl',glass:'glass',
    goblet:'goblet',cup:'cup',tea:'cup',coffee:'cup',napkin:'napkin',clean:'napkin',cloth:'napkin',water:'water',soap:'water',
    kettle:'kettle',tray:'tray',juice:'water',shoes:'shoes',grip:'shoes',sandal:'shoes',staff:'badge',pin:'badge',portfolio:'folder'};
  const path=(file)=>typeof EMBEDDED_PHOTOS==='object'&&EMBEDDED_PHOTOS[file]||'assets/photo/'+file;
  const img=kind=>known[kind]?path('object-'+known[kind]+'.webp'):'';
  const act=(n)=>'act-'+n+'.webp', food=(n)=>'food-'+n+'.webp', spot=n=>'spot-'+n+'.webp';
  const outfit=['navy','blue','cream','apron','casual'];
  const poseName={stand:'Postur tegak',slouch:'Postur membungkuk',guide:'Telapak terbuka',point:'Telunjuk',sit:'Duduk stabil',phone:'Perhatian pada ponsel',give:'Memberikan map',cross:'Tangan tertutup',walk:'Berjalan tenang',groom:'Merapikan penampilan'};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function photo(cfg,pref){
    const {room,prop,actor,pose,pair,parallel,food:fb,layout,dining,task,step,art}=cfg;
    let file=null,fit='cover',action=null,compare=null,ink=null;
    if(task==='dress'||room===0&&actor){
      const variant={hijab:0,female:1,male:2}[pref.avatar]||0;
      const option=outfit.indexOf(cfg.look);
      file='wardrobe-'+(variant*5+(option<0?0:option))+'.webp';fit='contain';
      if(parallel){compare='wardrobe-'+(variant*5+(option<0?0:option))+'.webp';file='wardrobe-'+(variant*5+4)+'.webp';}
      if(task==='dress')ink=[cfg.shoeId,cfg.idChoice].filter(Boolean);
      return {file,fit,compare,ink,label:'Tampilan pakaian kerja'};
    }
    if(fb){
      if(step===0)file=food(cfg.placed?.length?1:0);
      else if(step===1){file='dynamic-0.webp';action='pour';}
      else if(step===2){file='dynamic-1.webp';action='balance';}
      else file=food(cfg.spill?7:6);
    }else if(layout){
      file=layout==='dining'?spot(6):spot(3);
    }else if(dining){
      file=food(prop==='bowl'?9:prop==='dessert'?11:prop==='plate'&&cfg.tool==='napkin'?8:prop==='bread'?8:prop==='glass'?2:10);
      action=cfg.animate==='action'?'meal':null;
    }else if(actor){
      if(room===1)file=spot(1);
      else if(room===2){
        file=act(poseFrame[parallel?cfg.incorrectPose:pose]??0);fit='contain';
        if(parallel)compare=act(poseFrame[cfg.correctPose]??0);
      }else if(pair&&room===5||room===5&&cfg.stage>=1)file=act(11);
      else if(room===11)file=spot(4);
      else if(room===6)file=act(10);
      else file=act(7);
      if(cfg.talking!==null&&cfg.talking!==undefined)action='talk';
    }else if(!cfg.inspect){
      if(room===1){file=spot(prop==='mirror'||prop==='comb'?1:0);}
      else if(room===4){
        file=act(prop==='book'||prop==='pen'?8:prop==='phone'?9:7);
        if(prop==='tray'||prop==='cup'||prop==='glass')file=food(6);
      }else if(room===6){
        if(prop==='door')file=spot(7);else if(prop==='lock'||prop==='folder')file=spot(2);
        else if(prop==='phone')file=act(9);
      }else if(room===7)file=spot(prop==='tray'?5:3);
      else if(room===8||room===9)file=food(prop==='tray'?4:prop==='plate'?6:0);
      else if(room===10)file=prop==='bowl'?food(9):prop==='napkin'?food(8):spot(6);
      else if(room===11)file=spot(4);
      if(cfg.animate==='action'&&file)action='meal';
    }
    return {file,fit,compare,ink,action,label:poseName[pose]||''};
  }
  function attach(el,pref){
    const bg=el.querySelector('img'), stage=document.createElement('div');
    stage.className='photo-layer';stage.setAttribute('aria-hidden','true');
    const figure=document.createElement('img'),other=document.createElement('img'),props=document.createElement('div');
    figure.className='photo-shot';other.className='photo-shot photo-second';props.className='photo-props';
    figure.alt='';other.alt='';figure.draggable=false;other.draggable=false;
    const live=document.createElement('div');live.className='photo-live';stage.append(figure,other,props,live);el.append(stage);
    el.tabIndex=0;el.setAttribute('aria-label','Area praktik. Gunakan tombol kamera atau usap untuk menggeser gambar.');
    let cfg={},currentFile='',motion='',turn=0,x=0,y=0,zoom=1,contacts=new Map(),pinch=0,oldSpec='',frame;
    function apply(){
      const sx=x+Math.sin(turn)*2.75, sy=y;
      const ratio=Math.max(1.01,zoom+.05), mirror=figure.classList.contains('object-photo');
      bg.style.transform='translate('+sx*.36+'%, '+sy*.4+'%) scale('+Math.max(1.12,zoom+.13)+')';
      stage.style.setProperty('--pan-x',sx+'%');stage.style.setProperty('--pan-y',sy+'%');
      stage.style.setProperty('--zoom',ratio);stage.style.setProperty('--turn',mirror?turn*24+'deg':'0deg');
    }
    function initial(view){
      x=0;y=0;turn=0;zoom=view==='close'?1.22:1;apply();
    }
    function camera(key){
      if(key==='reset'){initial(cfg.view);return;}
      if(key==='top'){y=clamp(y+8,-35,35);zoom=Math.max(1.08,zoom);apply();return;}
      if(key==='close'){zoom=Math.max(1.42,zoom);apply();return;}
      if(key==='in')zoom=clamp(zoom+.17,.73,2.65);
      if(key==='out')zoom=clamp(zoom-.17,.73,2.65);
      if(key==='left'){turn-=.32;x=clamp(x+5,-35,35);}
      if(key==='right'){turn+=.32;x=clamp(x-5,-35,35);}
      if(key==='up')y=clamp(y+5,-35,35);
      if(key==='down')y=clamp(y-5,-35,35);
      apply();
    }
    function source(node,url){
      if(url&&node.getAttribute('src')!==url)node.src=url;
      node.hidden=!url;
    }
    const percent=[['50%','51%'],['36%','58%'],['65%','59%'],['75%','59%'],['64%','29%'],['30%','34%']];
    const conference=[['16%','58%'],['29%','41%'],['45%','55%'],['62%','30%'],['76%','57%'],['87%','48%']];
    function show(next){
      const prior=cfg;cfg=next;
      if(next.view!==prior.view)initial(next.view);
      const m=photo(cfg,pref);
      const product=cfg.inspect?img(cfg.prop):'';
      let url=product||m.file&&path(m.file)||'';
      if(cfg.inspect&&!product&&cfg.prop)url=path(cfg.prop==='bowl'?food(9):cfg.prop==='dessert'?food(11):food(10));
      const shotFit=product?'object':m.fit;
      figure.classList.toggle('object-photo',!!product);
      figure.classList.toggle('portrait-photo',shotFit==='contain');
      other.classList.toggle('portrait-photo',shotFit==='contain');
      stage.classList.toggle('compare-photo',!!m.compare);
      stage.classList.toggle('object-scene',!!product);
      stage.classList.toggle('context-photo',!!url);
      el.classList.toggle('mode-photo',!!url);
      if(currentFile!==url&&url){
        figure.classList.remove('changed');cancelAnimationFrame(frame);
        frame=requestAnimationFrame(()=>figure.classList.add('changed'));
      }
      currentFile=url;source(figure,url);source(other,m.compare?path(m.compare):'');
      const items=[],placement=cfg.layout==='dining'?percent:conference;
      if(cfg.layout)for(const [i,p] of (cfg.placed||[]).entries())if(p&&img(p))items.push([img(p),...placement[i]]);
      if(m.ink)for(const [i,k] of m.ink.entries())if(img(k))items.push([img(k),'83%',(67+i*15)+'%']);
      const signature=JSON.stringify(items);
      if(signature!==oldSpec){
        oldSpec=signature;props.replaceChildren(...items.map(([url,xp,yp])=>{
          const picture=document.createElement('img');picture.src=url;picture.alt='';picture.draggable=false;picture.style.left=xp;picture.style.top=yp;return picture;
        }));
      }
      if(m.action==='balance'){
        if(live.className!=='photo-live tray-motion'){
          live.className='photo-live tray-motion';const tray=document.createElement('img');tray.alt='';
          tray.src=path('dynamic-2.webp');live.replaceChildren(tray);
        }
        live.style.setProperty('--tray-angle',clamp(-(cfg.tilt||0)*.27,-12,12)+'deg');
      }else if(m.action==='pour'){
        if(live.className!=='photo-live pouring-rig'){
          live.className='photo-live pouring-rig';
          const kettle=document.createElement('img'),glass=document.createElement('img'),liquid=document.createElement('i'),stream=document.createElement('i');
          kettle.className='rig-kettle';glass.className='rig-glass';liquid.className='rig-liquid';stream.className='rig-stream';
          kettle.alt='';glass.alt='';kettle.src=img('kettle');glass.src=cfg.vessel==='cup'?path('dynamic-3.webp'):img('glass');
          live.replaceChildren(kettle,liquid,glass,stream);
        }
        live.classList.toggle('is-pouring',!!cfg.pouring);live.classList.toggle('hot-cup',cfg.vessel==='cup');
        live.style.setProperty('--level',String((cfg.fill||0)/100));
        live.style.setProperty('--drink','#'+(cfg.color??0x8db9cb).toString(16).padStart(6,'0'));
      }else if(live.childElementCount){live.className='photo-live';live.replaceChildren();}
      const nextMotion=m.action||'';
      if(motion!==nextMotion){figure.classList.remove('pouring','balancing','meal-motion','dialog-motion');motion=nextMotion;}
      if(m.action==='meal')figure.classList.add('meal-motion');
      if(m.action==='talk')figure.classList.add('dialog-motion');
      stage.classList.toggle('high-detail',pref.quality==='high');
      apply();
    }
    function down(e){
      if(e.button!==0)return;
      el.setPointerCapture?.(e.pointerId);contacts.set(e.pointerId,[e.clientX,e.clientY]);
      if(contacts.size===2){const [a,b]=[...contacts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}
    }
    function move(e){
      const last=contacts.get(e.pointerId);if(!last)return;
      contacts.set(e.pointerId,[e.clientX,e.clientY]);
      if(contacts.size>1){
        const [a,b]=[...contacts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom=clamp(zoom*d/pinch,.73,2.65);pinch=d;
      }else{
        x=clamp(x+(e.clientX-last[0])*.12,-35,35);y=clamp(y+(e.clientY-last[1])*.12,-35,35);turn+=(e.clientX-last[0])*.008;
      }
      apply();
    }
    function up(e){contacts.delete(e.pointerId);pinch=0;}
    function wheel(e){if(e.ctrlKey)return;e.preventDefault();camera(e.deltaY<0?'in':'out');}
    function keys(e){
      const k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','-':'out',Home:'reset'}[e.key];
      if(k){e.preventDefault();camera(k);}
    }
    const events=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['wheel',wheel],['keydown',keys]];
    for(const [k,fn] of events)el.addEventListener(k,fn,k==='wheel'?{passive:false}:undefined);
    return {show,camera,dispose(){cancelAnimationFrame(frame);for(const [k,fn] of events)el.removeEventListener(k,fn);stage.remove();}};
  }
  window.PLStage={attach,object:img};
})();
