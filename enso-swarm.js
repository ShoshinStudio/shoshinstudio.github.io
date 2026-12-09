(() => {
  'use strict';
  const canvas=document.getElementById('enso-swarm');
  const ctx=canvas?.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const logo=new Image();
  logo.src='assets/1b459a6969a5241b020a.png';
  let w=0,h=0,fish=[],raf=0,last=0,clock=0;
  let mouse={x:0,y:0,active:false};
  const rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function center(t){
    return {x:w*(.5+.21*Math.sin(t*.105)),y:h*(.43+.17*Math.sin(t*.13+.5))};
  }
  function home(p,t){
    const c=center(t),a=.36*Math.sin(t*.19)+.13;
    const rx=p.u*Math.min(w*.32,510),ry=p.v*Math.min(h*.35,300);
    const wave=16*Math.sin(t*.65+p.u*3+p.v*2);
    return {x:c.x+rx*Math.cos(a)-ry*Math.sin(a),y:c.y+rx*Math.sin(a)+ry*Math.cos(a)+wave};
  }
  function resize(){
    w=innerWidth;h=innerHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    fish=[];
    const mobile=w<600,count=Math.round(1.5*Math.round(1.25*(mobile?34:clamp(Math.round(w*h/11500),55,125))));
    const golden=Math.PI*(3-Math.sqrt(5));
    for(let i=0;i<count;i++){
      const r=Math.sqrt((i+.5)/count),a=i*golden+rand(-.055,.055);
      const p={u:r*Math.cos(a),v:r*Math.sin(a),vx:0,vy:0,size:rand(4,mobile?7:10),
        alpha:rand(.30,.64),phase:rand(0,6.28),dx:0,dy:0};
      Object.assign(p,home(p,clock));fish.push(p);
    }
  }
  function frame(now){
    raf=0;if(reduced.matches||document.hidden)return;
    const speedFactor=2;
    const dt=(last?Math.min(.04,(now-last)/1000):1/60)*speedFactor;last=now;clock+=dt;
    ctx.clearRect(0,0,w,h);
    const radius=w<600?94:153, gap=w<600?12:19;
    const next=fish.map((p,i)=>{
      const target=home(p,clock);
      let tx=target.x,ty=target.y;
      // Split the shared school around the pointer; its home formation remains intact.
      if(mouse.active){
        let dx=tx-mouse.x,dy=ty-mouse.y,d=Math.hypot(dx,dy);
        if(d<radius){
          if(d<1){dx=Math.cos(p.phase);dy=Math.sin(p.phase);d=1;}
          const repel=radius+30+14*Math.sin(p.phase);
          const px=p.x-mouse.x,py=p.y-mouse.y,pd=Math.hypot(px,py);
          if(pd>1&&pd<radius+30){dx=px;dy=py;d=pd;}
          tx=mouse.x+dx/d*repel;ty=mouse.y+dy/d*repel;
        }
      }
      let ax=(tx-p.x)*3.2-p.vx*2.7,ay=(ty-p.y)*3.2-p.vy*2.7;
      if(mouse.active){
        const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy)||.001;
        if(d<radius){const f=1800*(1-d/radius)**.7;ax+=dx/d*f;ay+=dy/d*f;}
      }
      for(let j=0;j<fish.length;j++){
        if(j===i)continue;
        const q=fish[j],dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;
        if(d2>=gap*gap)continue;
        const d=Math.sqrt(d2)||.001,f=120*(1-d/gap);
        ax+=dx/d*f;ay+=dy/d*f;
      }
      let vx=p.vx+ax*dt,vy=p.vy+ay*dt;
      const speed=Math.hypot(vx,vy),max=mouse.active?310:110;
      if(speed>max){vx*=max/speed;vy*=max/speed;}
      const x=clamp(p.x+vx*dt,5,w-5),y=clamp(p.y+vy*dt,5,h-5);
      return {...p,x,y,vx,vy};
    });
    fish=next;
    if(logo.complete&&logo.naturalWidth){
      for(const p of fish){
        const angle=Math.atan2(p.vy,p.vx);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
        ctx.globalAlpha=p.alpha;ctx.drawImage(logo,-p.size*.6,-p.size*.38,p.size*1.2,p.size*.76);ctx.restore();
      }
    }
    raf=requestAnimationFrame(frame);
  }
  function sync(){
    if(raf)cancelAnimationFrame(raf);raf=0;last=0;
    if(reduced.matches||document.hidden){ctx.clearRect(0,0,w,h);return;}
    raf=requestAnimationFrame(frame);
  }
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')mouse={x:e.clientX,y:e.clientY,active:true};},{passive:true});
  document.addEventListener('pointerleave',()=>mouse.active=false);
  addEventListener('blur',()=>mouse.active=false);
  addEventListener('resize',()=>{resize();sync();},{passive:true});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  resize();sync();
})();
