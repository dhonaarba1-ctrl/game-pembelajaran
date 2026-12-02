(() => {
 'use strict';

 const art = name => 'assets/' + name + '.webp';
 const cachedImages = new Map();
 const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
 const mix = (a, b, t) => a + (b - a) * t;
 const ease = p => 1 - (1 - clamp(p)) ** 3;
 const rect = (x, y, w, h) => [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const lamps = [[37,22.3,5.9,2.5],[50,36.1,6.8,2.4],[63.4,17,6.4,2.7]];
 const switchCenters = [71.9,77.5,83.2];
 const tabletop = {
  'room-4': {size:92, y:85, height:43, start:4},
  'room-3': {size:52, y:86, height:35, start:25},
  'mission-1': {size:58, y:88, height:39, start:6}
 };
 const precincts = [[22,70],[47,21],[85,42],[67,13]];
 const deliveryRoutes = [
  [[65,73],[60,65],[57,61],[51,61],[44,68],[37,77],[30,80],[22,77]],
  [[65,73],[66,62],[65,52],[61,46],[56,42],[52,34],[47,27]],
  [[65,73],[66,60],[70,52],[76,49],[80,47],[84,43]],
  [[65,73],[64,61],[60,52],[55,44],[51,33],[54,22],[62,20],[67,17]]
 ];
 const deviceBounds = [[38,52,23,36],[82.8,1,16.2,44],[20.7,0,54,42],[25,30,40,13],[70.1,51,28,47],[70.1,48,17,43],[10.2,53,13.5,39]];
 const doors = [
  [[10.5,10.6],[29.5,7.8],[39,18.5],[39.3,90.8],[8.1,98.2],[8.1,20]],
  [[53.5,14.9],[67.8,16],[73.7,29],[73.7,86.8],[50.7,92.4],[50.4,26]],
  [[80,26],[89,26],[95,34.8],[95.1,81.1],[78.2,86],[78.2,34]]
 ];
 const props = {chest:[0,0,190,136], body:[192,0,190,77], lid:[384,0,157,90], wood:[192,79,185,33], apple:[0,144,100,100], truck:[105,146,75,79]};
 const sweet = n => [70*(n%6),246,65,46];
 const forEach = (n, callback) => {for(let i=0;i<n;i++)callback(i);};

 function source(name, invalidate) {
  if(!cachedImages.has(name)){
   const image = new Image();
   image.decoding = 'async';
   image.src = art(name);
   cachedImages.set(name,image);
  }
  const image = cachedImages.get(name);
  if(!image.complete)image.addEventListener('load',invalidate,{once:true});
  return image;
 }
 function drawable(image){return image?.complete&&image.naturalWidth>0;}
 function hit(shape,x,y){
  let inside=false;
  for(let i=0,j=shape.length-1;i<shape.length;j=i++){
   const [ax,ay]=shape[i],[bx,by]=shape[j];
   if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
 }

 window.AcademyPhotoScene = function createPhotoScene(canvas, quality, reduced) {
  const context=canvas.getContext('2d',{alpha:true});
  if(!context)return null;
  const backdrop=canvas.parentElement.querySelector('img.background');
  const initial=backdrop.src.split('/').at(-1).split('.')[0];
  const duration = quality==='low'||reduced?0:760;
  const regions = [];
  let camera={x:0,y:0,zoom:1,yaw:0}, transform=null, frame=0, lastFrame=0, darkWindows=null,
   data=null, before=null, image=null, atlas=null, name=initial, start=0, disposed=false, signature='';

  const ellipse=(x,y,w,h)=>{context.beginPath();context.ellipse(x,y,w,h,0,0,Math.PI*2);};
  const path=shape=>{context.beginPath();shape.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.closePath();};
  function clip(shape,draw){context.save();path(shape);context.clip();draw();context.restore();}
  function fill(shape,color){path(shape);context.fillStyle=color;context.fill();}
  function rectangle(x,y,w,h,color){context.fillStyle=color;context.fillRect(x,y,w,h);}
  function radial(x,y,w,h,color,alpha=1){
   if(alpha<=0||w<=0||h<=0)return;
   context.save();
   context.translate(x,y);context.scale(w,h);context.globalAlpha*=alpha;
   const glow=context.createRadialGradient(0,0,0,0,0,1);
   glow.addColorStop(0,color);glow.addColorStop(1,'transparent');
   context.fillStyle=glow;context.fillRect(-1,-1,2,2);context.restore();
  }
  function shadow(x,y,w,h,alpha=.5){radial(x,y,w,h,'#211a13',alpha);}
  function sprite(region,x,y,w,h){
   if(drawable(atlas))context.drawImage(atlas,...region,x,y,w,h);
  }
  function patch(x,y,w,h,dx,dy,dw=w,dh=h){
   context.drawImage(image,x*image.naturalWidth/100,y*image.naturalHeight/100,w*image.naturalWidth/100,h*image.naturalHeight/100,dx,dy,dw,dh);
  }
  function stamp(text,x,y,size,style={}){
   context.save();context.translate(x,y);context.scale(1,16/9);
   if(style.angle)context.rotate(style.angle);
   context.font='700 '+size+'px '+(style.font||'monospace');
   context.fillStyle=style.ink||'#e9f5ff';
   context.textAlign=style.align||'center';context.textBaseline='middle';
   if(style.shadow){context.shadowColor=style.shadow;context.shadowBlur=5;}
   context.fillText(text,0,0,style.width||90);context.restore();
  }
  function pointMarker(text,x,y,active=false){
   shadow(x,y+3,4,4,.65);
   ellipse(x,y,2.35,4.18);context.fillStyle=active?'#dcae42':'#142d46';context.fill();
   ellipse(x,y,2.35,4.18);context.strokeStyle=active?'#fff3c6':'#93abc7';context.lineWidth=.24;context.stroke();
   stamp(text,x,y+.1,1.65,{ink:active?'#1d2428':'#fff'});
  }
  function bitAmount(index,t){
   const end=Number(data.bits?.[index]||0);
   return mix(Number(before?.bits?.[index]??end),end,t);
  }
  function mark(shape,index){regions.push({shape,index});}
  function dim(shape,amount){if(amount>.001)fill(shape,'rgba(6,15,30,'+amount+')');}

  function lamp(t){
   lamps.forEach(([x,y,w,h],i)=>{
    const level=bitAmount(i,t);
    context.save();
    ellipse(x,y,w,h);context.clip();rectangle(x-w,y-h,w*2,h*2,'rgba(17,27,37,'+(.81*(1-level))+')');
    if(level)radial(x,y,w,h,'#ffe290',level*.77);
    context.restore();
    radial(x,y+6,12,13,'rgba(255,204,97,.52)',level*.35);
    const sx=switchCenters[i];
    const rocker=[[sx-1.18,46.6],[sx+1.34,46.3],[sx+1.23,55.9],[sx-1.06,56.6]];
    if(level)fill(rocker,'rgba(15,24,36,'+(level*.21)+')');
    radial(sx,52,1.8,3.5,'#f9e5ad',level*.45);
    mark(rect(x-w,y-11,w*2,15),i);
    mark(rect(sx-2.5,42,5,20),i);
   });
  }
  function building(t){
   const width=data.bits.length;
   const top=(x)=>mix(10,34,(x-41)/53);
   const x0=41,x1=94;
   dim(rect(0,0,100,100),.17);
   forEach(width,i=>{
    const a=mix(x0,x1,i/width),b=mix(x0,x1,(i+1)/width);
    const shape=[[a,top(a)],[b,top(b)],[b,98],[a,98]];
    const amount=bitAmount(i,t);
    if(drawable(darkWindows)){
     clip(shape,()=>{context.globalAlpha=1-amount;context.drawImage(darkWindows,0,0,100,100);});
    }else dim(shape,.52*(1-amount));
    if(amount)clip(shape,()=>radial((a+b)/2,56,11,31,'#ffc975',amount*.23));
    pointMarker(String(i+1),(a+b)/2,90,amount>.5);
    mark(shape,i);
   });
  }
  function circuit(t){
   if(data.lit==null)return;
   const trail=[[5,89],[18,81],[21,64],[34,64],[43,49],[57,50],[62,35],[79,32],[86,12],[99,7]];
   forEach(trail.length-1,i=>{
    const p=clamp(t*(trail.length-1)-i);
    if(!p)return;
    const [x,y]=trail[i],[nx,ny]=trail[i+1];
    const ink=data.lit?'#a5eaff':'#647eaa';
    context.save();context.globalAlpha=.32;
    context.beginPath();context.moveTo(x,y);context.lineTo(mix(x,nx,p),mix(y,ny,p));
    context.strokeStyle=ink;context.lineWidth=.22;context.stroke();context.restore();
    if(p<1)radial(mix(x,nx,p),mix(y,ny,p),4,6,ink,data.lit?.82:.48);
   });
  }
  function apples(t){
   const old=before?.count??data.count;
   const count=Math.max(data.count,old);
   const scale=data.count>10?.71:data.count>5?.83:1;
   forEach(count,i=>{
    const row=Math.floor(i/8),col=i%8;
    const visible=i<data.count;
    const delta=i>=Math.min(old,data.count)?(visible?t:1-t):1;
    if(delta<=0)return;
    const columns=Math.min(8,Math.max(1,count-row*8));
    const x=50+(col-(columns-1)/2)*10.1*scale;
    const y=73+row*9;
    context.save();context.globalAlpha=delta;
    shadow(x,y+2,5.0*scale,2.1,.35);
    sprite(props.apple,x-5.9*scale,y-23*scale-(1-delta)*7,11.8*scale,24.4*scale);
    context.restore();
   });
  }
  function chests(t){
   const layout=tabletop[name]??tabletop['mission-1'];
   const count=data.bits.length, w=Math.min(23,layout.size/count*.96), h=layout.height*Math.min(1,w/13+.25);
   const gap=layout.size/count;
   data.bits.forEach((bit,i)=>{
    const x=layout.start+(i+.5)*gap-w/2,y=layout.y;
    const amount=bitAmount(i,t),bodyHeight=h*.51,lidHeight=h*.5*amount;
    shadow(x+w*.52,y+.5,w*.60,3.1,.5);
    sprite(props.body,x,y-bodyHeight,w,bodyHeight);
    if(amount<.97){
     const top=y-bodyHeight-lidHeight*.15,front=top+bodyHeight*.47*(1-amount);
     const folded=[[x+w*.14,top],[x+w*.86,top-.1],[x+w*.97,front],[x+w*.035,front+.15]];
     clip(folded,()=>sprite(props.wood,x,top-.3,w,front-top+1));
    }
    if(lidHeight>.2)sprite(props.lid,x+w*.12,y-bodyHeight-lidHeight,w*.78,lidHeight+1.2);
    if(amount>.05)radial(x+w*.5,y-bodyHeight*.86,w*.43,3.5,'#ffd75a',amount*.28);
    if(bit&&!before?.bits?.[i]&&t<1){
     forEach(3,k=>{
      const s=ease(clamp(t*1.4-k*.12));
      if(!s||s>=1)return;
      const cx=mix(x+w*.5,50,s),cy=mix(y-bodyHeight,93,s)-Math.sin(Math.PI*s)*18;
      context.save();context.globalAlpha=Math.sin(Math.PI*s)*.95;
      ellipse(cx,cy,.87,1.05+Math.abs(Math.sin(s*12))*.8);
      const surface=context.createLinearGradient(cx-1,cy-1,cx+1,cy+1);
      surface.addColorStop(0,'#fff6ba');surface.addColorStop(.57,'#d89b2d');surface.addColorStop(1,'#8e561b');context.fillStyle=surface;context.fill();context.restore();
     });
    }
    stamp(String(data.weights[i]),x+w*.48,y-4,Math.min(2.1,w*.22),{ink:'#fff1ce',shadow:'#472812'});
    mark(rect(x,y-h-1,w,h+5),i);
   });
  }
  function cashNote(n,x,y,w,h,alpha){
   context.save();context.globalAlpha=alpha;
   shadow(x+w*.55,y+h*.52,w*.57,h*.66,.75);
   context.translate(x,y);context.transform(1,0,-.15,1,0,0);
   const paper=context.createLinearGradient(0,0,w,h);
   paper.addColorStop(0,n%3===0?'#d6dac5':'#cbd8bd');
   paper.addColorStop(.55,'#ede3bd');paper.addColorStop(1,'#779b84');
   rectangle(0,0,w,h,paper);
   rectangle(w*.07,h*.23,w*.85,h*.54,'rgba(20,70,50,.18)');
   ellipse(w*.22,h*.49,w*.08,h*.20);context.strokeStyle='#496b52';context.lineWidth=.13;context.stroke();
   stamp(String(n)+'.000',w*.61,h*.52,Math.min(w*.145,1.42),{ink:'#1b4941',width:w*.74});
   context.restore();
  }
  function cash(t){
   const market=name==='mission-2';
   const count=data.bits.length, slot=(market?64:54)/count, w=Math.min(13,slot*.88);
   const screenBox=market?[[62.6,4.4],[73.4,3.2],[76.0,21.3],[66.3,24.1]]:[[50.3,39.3],[69.1,37.9],[65.3,61.2],[46.8,59.2]];
   const display=market?[69.4,12.9]:[57.8,49.4];
   fill(screenBox,market?'#122945c9':'#16303be1');
   const amount=data.bits.reduce((sum,bit,i)=>sum+Number(bit)*data.weights[i],0);
   stamp('Rp'+(1000*amount).toLocaleString('id-ID'),...display,market?1.38:2.14,{ink:'#d4f8e2',angle:market?-.09:-.035,width:market?10:15});
   data.bits.forEach((bit,i)=>{
    const a=bitAmount(i,t);
    const x=market?28+i*slot:9+i*slot;
    const y=market?88-i*1.1:84+i*.72;
    const pileX=market?77+i*.57:62+i*.7;
    const pileY=market?61+i*.5:73+i*.7;
    cashNote(data.weights[i],mix(x,pileX,a),mix(y,pileY,a)-Math.sin(a*Math.PI)*11,w,Math.max(3.8,w*.58),1);
    mark(rect(x-1,y-3,w+2,Math.max(9,w*.67)),i);
    if(bit)mark(rect(pileX-1,pileY-2,w+1,9),i);
   });
  }
  function candy(t){
   const mission=name==='mission-3';
   if(data.pairs===undefined)return;
   const pairs=Math.min(8,data.pairs);
   const startX=mission?47:68;
   const startY=mission?45:44;
   const x0=mission?17:25,y0=mission?80:78;
   forEach(pairs,i=>{
    const progress=ease(clamp((t-i*.035)/.83));
    const tile=mission?7:6;
    const x=mix(startX,x0+i*(mission?2.1:5.9),progress);
    const y=mix(startY,y0-i*(mission?3:3.1),progress);
    [-1,1].forEach(side=>{shadow(x+side*tile*.27,y+3,tile*.47,2,.4);sprite(sweet(i),x-tile*.5+side*tile*.28,y-4,tile,tile*1.13);});
   });
   if(data.left)sprite(sweet(1),mission?78:73,mission?73:47,6.4,6.2);
  }
  function counter(t){
   const digits=data.code||'';
   const previous=before?.code??digits;
   const reels=digits.length===4?[32.3,42,51.9,61.9]:Array.from(digits,(_,i)=>mix(29,68,(i+.5)/digits.length));
   reels.forEach((x,i)=>{
    const changed=previous[i]!==digits[i], offset=changed?1-t:0;
    clip(rect(x-4,25.3,8,27),()=>{
     if(offset)stamp(previous[i]??'0',x,41-27*t,5.1,{ink:'#333a40'});
     stamp(digits[i],x,41+offset*26,5.1,{ink:'#333a40'});
    });
   });
  }
  function cubes(t){
   const available=[[31,90],[41,90],[52,91],[63,90],[37,72],[50,71],[62,72],[50,55]];
   const count=data.bits.length;
   const cells=count===1?[available[7]]:count<=4?available.slice(8-count):available;
   cells.forEach(([x,y],i)=>{
    const pulse=bitAmount(i,t),shape=rect(x-4.8,y-8,9.6,14);
    dim(shape,.42*(1-pulse));
    radial(x,y,8,12,'#64dafa',pulse*.66);
    stamp(String(data.bits[i]),x,y,2.6,{ink:pulse?'#fff':'#c3d8ee',shadow:'#1e5175'});
    mark(shape,i);
   });
  }
  function terminal(t){
   if(!data.code)return;
   const lab=name==='room-9', s=lab?[[19,8.8],[51,8.8],[51.1,49],[19.2,49]]:[[38,4],[97,4],[97,29],[38,29]];
   fill(s,lab?'rgba(8,30,57,.55)':'rgba(14,30,54,.72)');
   const characters=String(data.code).slice(0,20),shade=lab?'#cffff1':'#8bdeff';
   stamp(characters.slice(0,Math.max(1,Math.ceil(characters.length*t))),lab?35:67,lab?29:17,lab?3.0:3.7,{ink:shade,width:lab?28:51,shadow:'#091e33'});
  }
  const mapQuad=(quad,u,v)=>[mix(mix(quad[0][0],quad[1][0],u),mix(quad[3][0],quad[2][0],u),v),mix(mix(quad[0][1],quad[1][1],u),mix(quad[3][1],quad[2][1],u),v)];
  function pixels(t){
   const lab=name==='room-10';
   const q=lab?[[27.9,10],[72.0,10],[72,90],[27.4,90]]:[[22,9.4],[76.5,19],[76.8,87],[21.9,94.9]];
   const n=lab?7:5;
   forEach(n*n,j=>{
    const row=Math.floor(j/n),col=j%n;
    const center=!lab||(row>0&&row<6&&col>0&&col<6);
    if(!center)return;
    const index=lab?(row-1)*5+col-1:j,level=bitAmount(index,t);
    const e=lab?.016:.014;
    const tile=[mapQuad(q,(col+e)/n,(row+e)/n),mapQuad(q,(col+1-e)/n,(row+e)/n),mapQuad(q,(col+1-e)/n,(row+1-e)/n),mapQuad(q,(col+e)/n,(row+1-e)/n)];
    const [x,y]=tile[0], [,bottom]=tile[2];
    const surface=context.createLinearGradient(x,y,x,bottom);
    const warm=lab?1:0;
    const c=Math.round(mix(lab?240:215,lab?31:18,level));
    surface.addColorStop(0,'rgb('+[c+warm,c,Math.min(255,c+7-warm*7)]+')');
    surface.addColorStop(.94,'rgb('+[Math.max(0,c-19),Math.max(0,c-18),Math.max(0,c-10)]+')');
    fill(tile,surface);mark(tile,index);
   });
   if(lab&&data.rgb){const [r,g,b]=data.rgb;radial(78,67,12,20,'rgba('+r+','+g+','+b+',.30)',.91);}
  }
  function devices(t){
   deviceBounds.forEach(([x,y,w,h],i)=>{
    const active=i===data.active||data.lit;
    if(active)radial(x+w*.5,y+h*.45,w*.66,h*.64,'rgba(119,218,255,.45)',t*.87);
    mark(rect(x,y,w,h),i);
   });
  }
  function robot(t){
   const progress=data.step, beforeStep=before?.step??progress;
   const activation=(stage)=>progress>=stage?(beforeStep>=stage?1:t):0;
   [[46.3,9.4],[54.8,11.7]].forEach(([x,y])=>{
    const amount=activation(1);
    ellipse(x,y,3.2,6.2);context.save();context.clip();rectangle(x-4,y-7,8,14,'rgba(5,12,24,'+(.9*(1-amount))+')');context.restore();
    radial(x,y,6,8,'rgba(61,186,255,.79)',amount*.75);
   });
   [[29,36],[57,36],[20,69],[66,66]].forEach(([x,y],i)=>radial(x,y,5,6,'#54c8ff',activation(2)*(.36+Math.sin(t*7-i)*.15)));
   [[35,81],[54,80]].forEach(([x,y])=>radial(x,y,7,7,'#71dfff',activation(3)*.46));
   const energy=activation(4);
   ellipse(48.0,51.6,4.7,8.8);context.save();context.clip();rectangle(42,42,13,20,'rgba(14,17,24,'+(.86*(1-energy))+')');context.restore();
   radial(48,51,9,13,'#ffb83e',energy*.76);
  }
  function openDoors(t){
   doors.forEach((shape,i)=>{
    if(i>=data.step)return;
    const reveal=i<(before?.step??data.step)?1:t;
    const gradient=context.createLinearGradient(shape[0][0],0,shape[3][0],100);
    gradient.addColorStop(0,'#141e2c');gradient.addColorStop(.72,'#3e4551');gradient.addColorStop(1,'#ad854c');
    fill(shape,gradient);
    clip(shape,()=>{
     const left=Math.min(...shape.map(([x])=>x)),right=Math.max(...shape.map(([x])=>x));
     const width=right-left,mid=(left+right)/2;
     const bottom=Math.max(...shape.map(([,y])=>y));
     const backLeft=mid-width*.30,backRight=mid+width*.27,backTop=40,backBottom=bottom-18;
     fill([[left,12],[backLeft,backTop],[backLeft,backBottom],[left,bottom]],'#1c2735');
     fill([[backRight,backTop],[right,12],[right,bottom],[backRight,backBottom]],'#101a27');
     fill([[backLeft,backBottom],[backRight,backBottom],[right,bottom],[left,bottom]],'#47505a');
     const farWall=rect(backLeft,backTop,backRight-backLeft,backBottom-backTop);
     clip(farWall,()=>{
      patch(41,30,7,49,backLeft,backTop,backRight-backLeft,backBottom-backTop);
      rectangle(backLeft,backTop,backRight-backLeft,backBottom-backTop,'rgba(8,22,39,.64)');
     });
     radial(mid,backBottom+1,width*.60,20,'rgba(117,169,198,.57)',reveal*.65);
     const shift=shape.map(([x,y])=>[x,y-89*reveal]);
     clip(shift,()=>patch(0,0,100,100,0,-89*reveal));
    });
   });
  }
  function city(t){
   if(!data.choices){
    if(data.lit)radial(51,51,60,40,'#ffc363',(1-t)*.6);
    return;
   }
   data.choices.forEach((id,i)=>{
    const [x,y]=precincts[i];pointMarker(String(id),x,y,id===data.active);
    mark(rect(x-6,y-8,12,16),i);
   });
   const target=data.choices.indexOf(data.active);
   const route=deliveryRoutes[target];
   if(!route)return;
   const step=t*(route.length-1),i=Math.min(route.length-2,Math.floor(step));
   const [x,y]=route[i],[nx,ny]=route[i+1],cx=mix(x,nx,step-i),cy=mix(y,ny,step-i);
   const size=mix(3.4,7.4,cy/100);
   shadow(cx,cy+4,size*.75,2.6,.83);
   sprite(props.truck,cx-size*.51,cy-size*.83,size,size*1.49);
  }
  const paint={lamp,building,board:circuit,apple:apples,coin:chests,cash,candy,counter,cube:cubes,terminal,pixel:pixels,devices,robot,door:openDoors,city};

  function artFor(visual) {
   if(initial==='room-2')return 'room-2-table';
   if(initial==='room-4')return 'room-4-table';
   if(initial==='mission-9'){
    return {building:'mission-0',counter:'room-7',terminal:'mission-6'}[visual.kind]??(visual.kind==='city'&&visual.choices?'mission-8':initial);
   }
   if(initial.startsWith('mission-')&&visual.kind==='counter')return 'room-7';
   return initial;
  }
  function render(now=performance.now()){
   if(disposed||!canvas.isConnected||!data||!drawable(image))return;
   const ratio=quality==='high'?Math.min(2,devicePixelRatio):quality==='low'?1:Math.min(1.18,devicePixelRatio);
   const width=Math.round(canvas.clientWidth*ratio),height=Math.round(canvas.clientHeight*ratio);
   if(!width||!height)return;
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
   context.setTransform(1,0,0,1,0,0);context.clearRect(0,0,width,height);
   const angle=Math.sin(camera.yaw)*.038;
   const zoom=1.035*camera.zoom*(1+Math.abs(angle)*1.7);
   context.translate(width/2+camera.x*ratio,height/2+camera.y*ratio);
   context.rotate(angle);context.scale(width*zoom/100,height*zoom/100);context.translate(-50,-50);
   transform=context.getTransform();
   const raw=duration?clamp((now-start)/duration):1;
   const t=ease(raw);
   context.drawImage(image,0,0,100,100);
   regions.length=0;
   paint[data.kind]?.(t);
   canvas.parentElement.classList.add('photo-ready');
   if(!frame&&raw<1)frame=requestAnimationFrame(tick);
  }
  function tick(now){
   frame=0;
   if(now-lastFrame<(quality==='high'?14:26)){frame=requestAnimationFrame(tick);return;}
   lastFrame=now;render(now);
  }
  const invalidate=()=>{if(!disposed)render();};
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(invalidate):null;
  if(observer)observer.observe(canvas);else window.addEventListener('resize',invalidate);

  return {
   update(next){
    const key=JSON.stringify(next);
    if(key===signature)return;
    signature=key;before=data?.kind===next.kind?data:null;data=JSON.parse(key);start=performance.now();
    name=artFor(data);
    if(!image||image.dataset.academyArt!==name){
     regions.length=0;transform=null;
     image=source(name,invalidate);
     image.dataset.academyArt=name;
    }
    if(!darkWindows&&data.kind==='building')darkWindows=source('mission-0-off',invalidate);
    if(!atlas&&['apple','coin','candy','city'].includes(data.kind)){
     atlas=source('photo-props',invalidate);
    }
    if(name.endsWith('-table'))name=name.replace(/-table$/,'');
    render();
   },
   camera(next){camera={...next};render();},
   pick(x,y){
    if(!transform)return null;
    const bounds=canvas.getBoundingClientRect();
    const point=new DOMPoint((x-bounds.left)*canvas.width/bounds.width,(y-bounds.top)*canvas.height/bounds.height).matrixTransform(transform.inverse());
    for(let i=regions.length-1;i>=0;i--){const {shape,index}=regions[i];if(hit(shape,point.x,point.y))return index;}
    return null;
   },
   dispose(){
    disposed=true;cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',invalidate);
    canvas.parentElement?.classList.remove('photo-ready');
   }
  };
 };
})();
