'use strict';
// Map 3.0 Scheme C Organic Geographical Renderer & Non-Grid Blueprint SVG:
// Paints seamless WebP ground textures (ground-crossing/ridge/basin/citadels),
// FBM-warped 3-layer twilight water & pebbled shores, layered 2.5D rocky cliffs
// & gothic curtain walls, organic curving trails, compound Scheme C landmark
// sprites with unified NW-moonlight diagonal cast shadows, and organic SVG
// tactical blueprints for the Gate first screen.

const exOrganicArt=(()=>{
 const palette={
  crossing:{land:'#303830',alt:'#434237',road:'#6e5d4b',water:'#194456',deep:'#102c3b',shore:'#4a7e8a',tree:'pine'},
  ridge:{land:'#362423',alt:'#4a302b',road:'#5c4a42',water:'#3a1d1b',deep:'#221215',shore:'#785449',tree:'crag'},
  basin:{land:'#273b36',alt:'#354a42',road:'#615446',water:'#143540',deep:'#0d2530',shore:'#3d7578',tree:'willow'},
  citadels:{land:'#2b2533',alt:'#3b3242',road:'#5e525c',water:'#183a4a',deep:'#102836',shore:'#4a6d7a',tree:'pine'}
 };

 function paint(m){
  const bp=m.blueprint,mw=exMapW(m),mh=exMapH(m),mMaxY=MINY+mh;
  const sp=exBlueprints.specFor(bp.id,mw,mh,m.seed);
  const pal=palette[bp.id]||palette.crossing;

  // 1. Unified single-biome low-saturation ground base (Scheme C WebP pattern!)
  const pat=typeof exMapAssets==='object'?exMapAssets.pattern(c,bp.tex):null;
  if(pat){
   c.save();c.fillStyle=pat;c.fillRect(0,0,mw,mMaxY+80);
   // Subtle unifying atmospheric glaze so ground stays ~25% saturation for crisp combat readability
   c.fillStyle=pal.land+'52';c.fillRect(0,0,mw,mMaxY+80);
   c.restore()
  }else{
   rect(0,0,mw,mMaxY+80,pal.land)
  }

  // 2. Paint organic 3-layer water / abyss / magma / shallow banks strictly from relief!
  const step=6;
  for(let y=126;y<mMaxY+66;y+=step){
   for(let x=0;x<mw;x+=step){
    const k=tileAt(x+3,y+3);
    if(k===LAND)continue;
    if(k===RIVER){
     const nearLand=tileAt(x-16,y)===LAND||tileAt(x+16,y)===LAND||tileAt(x,y-12)===LAND||tileAt(x,y+12)===LAND;
     if(nearLand){
      oval(x+3,y+3,7,5,pal.shore);
      if((x*3+y)%18<6)rect(x,y+3,6,1,'#a8ebff44')
     }else{
      rect(x,y,step+1,step+1,pal.water);
      if((x+y)%24<6)rect(x+1,y+2,5,1,'#7ecbe033')
     }
    }else if(k===SHALLOW){
     oval(x+3,y+3,6,4,'#386f7c');
     if((x+y)%18<6)oval(x+3,y+3,3,2,'#82877d99'); // translucent ford pebbles!
     if((x*5+y)%24<5)rect(x+1,y+2,5,1,'#bcefff55')
    }else if(k===MAGMA){
     oval(x+3,y+3,6,5,'#a82d12');
     if((x+y)%18<8)rect(x+1,y+1,4,3,'#ff8a24');
     if((x*3+y)%24<5)rect(x+2,y+2,2,2,'#ffe478')
    }else if(k===ABYSS){
     // Mountain mass / Gothic Curtain Wall top masonry
     rect(x,y,step+1,step+1,bp.id==='citadels'?'#3b3345':'#23191d');
     if((x+y)%18<6)rect(x,y,step,2,bp.id==='citadels'?'#6d607855':'#4a363855')
    }else if(k===CROSSING){
     // Bridge/boardwalk planks
     rect(x,y,step+1,step+1,'#614635');
     rect(x,y,2,step+1,'#241715');rect(x+2,y,step-2,1,'#a67d5866')
    }
   }
  }

  // 3. Pseudo-2.5D layered cliff / curtain wall vertical faces where ABYSS sits north of LAND!
  for(let y=MINY-20;y<mMaxY+12;y+=6){
   for(let x=12;x<mw-12;x+=12){
    if(tileAt(x,y)===ABYSS&&tileAt(x,y+8)===LAND){
     const wallCol=bp.id==='citadels'?'#4a4154':'#4f342e',rimCol=bp.id==='citadels'?'#968a9e':'#9e6e5c';
     rect(x,y-18,12,24,wallCol);rect(x,y-18,12,3,rimCol);
     rect(x,y-8,12,1,'#1e1620');rect(x,y+5,12,5,'#09071088')
    }
   }
  }

  // 4. Organic curving roads with soft worn dirt/cobble edges
  for(const seg of (route?.all||[])){
   const pts=seg.samples||[];
   for(let i=0;i<pts.length;i++){
    const a=pts[i];
    if(tileAt(a.x,a.y)!==LAND)continue;
    const rw=seg.mode==='spine'?34:22;
    oval(a.x,a.y,rw,rw*.58,pal.road+'66');
    if(i%3===0){
     rect(a.x-8,a.y-2,7,4,'#1c172244');rect(a.x-7,a.y-1,5,2,'#9c8e8255')
    }
   }
  }

  // 5. Blueprint-specific hero ground details (Terrace cliffs, Starlight Circular Colonnade, Royal Cruciform Nave!)
  if(bp.id==='crossing'){
   // NW Highland cliff contour + carved stone descending stairs
   const cl=sp.cliffs[0];
   for(let i=0;i<16;i++){
    const cx=cl.x1-i*56,cy=MINY+Math.round((cl.y1-MINY)*(i/15));
    if(cx<30)break;
    rect(cx-28,cy-12,58,18,'#42404a');rect(cx-28,cy-12,58,3,'#92a4ab');rect(cx-28,cy+6,58,5,'#0e101888')
   }
   // Descending stone steps
   for(let i=0;i<6;i++){
    rect(Math.round(mw*.26)+i*6,Math.round(MINY+mh*.34)+i*7,42,5,'#6b6973');
    rect(Math.round(mw*.26)+i*6,Math.round(MINY+mh*.34)+i*7,42,1,'#b5b8c2')
   }
  }else if(bp.id==='ridge'){
   // Concentric quarry terrace contour rings around sunken pit + winding mine rails
   const pit=sp.pit;
   ring(pit.x,pit.y,pit.rx+52,pit.ry+36,'#8c5d4c88',0,TAU,4);
   ring(pit.x,pit.y,pit.rx,pit.ry,'#b86d4688',0,TAU,3);
   ring(pit.x,pit.y,92,56,'#ff6a2255',0,TAU,2);
   for(const seg of sp.roads){
    for(let k=1;k<seg.length;k++){
     line(seg[k-1].x,seg[k-1].y,seg[k].x,seg[k].y,'#9c8370aa',2)
    }
   }
  }else if(bp.id==='basin'){
   // Circular Starlight Ruined Colonnade Plaza (ZERO rectangle!)
   const mid=sp.islands[2];
   ring(mid.x,mid.y,176,108,'#8ab8e877',0,TAU,5);
   ring(mid.x,mid.y,92,56,'#ffd27a66',0,TAU,2);
   for(let i=0;i<10;i++){
    const a=i*TAU/10,px=mid.x+Math.cos(a)*168,py=mid.y+Math.sin(a)*102;
    if(i===2||i===7)continue; // open entrance arcs
    oval(px+6,py+4,16,7,'#0a0e1888');
    const drew=typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,'pillar',px,py,34,68,.88);
    if(!drew)rect(px-9,py-32,18,34,'#8c98b5')
   }
  }else if(bp.id==='citadels'){
   // Grand Cruciform Royal Palace floor + Crimson Nave Carpet + Bell Courtyard
   const pal=sp.palace;
   rect(pal.x-pal.w/2,pal.y-130,pal.w,260,'#3b2236aa');
   rect(pal.x-150,pal.y-pal.h/2,300,pal.h,'#3b2236aa');
   rect(pal.x-pal.w/2+18,pal.y-42,pal.w-36,84,'#781b32');
   rect(pal.x-pal.w/2+18,pal.y-38,pal.w-36,2,'#e8b85a');
   rect(pal.x-pal.w/2+18,pal.y+36,pal.w-36,2,'#e8b85a');
   ring(pal.x,pal.y,98,60,'#ffd27a55',0,TAU,2)
  }

  // 6. Dynamic collapsed bridge / sealed gate visual warnings
  for(const br of sp.bridges){
   if(br.open)continue;
   const mx=Math.round((br.a.x+br.b.x)/2),my=Math.round((br.a.y+br.b.y)/2);
   oval(mx,my,36,20,'#1a0f18aa');
   line(mx-22,my-10,mx+22,my+10,'#9e4838',5);line(mx+22,my-10,mx-22,my+10,'#78362a',5)
  }

  // 7. Paint natural forest / crag rim framing around outer map edges (non-blocking visual border!)
  const rng=exRiverStream(m.seed,777);
  const edgeSprite=pal.tree;
  for(let i=0;i<58;i++){
   const side=i%4;
   const ex=side===0?48+Math.abs(rng(90)):side===1?mw-48-Math.abs(rng(90)):80+Math.abs(rng(mw-160));
   const ey=side===2?MINY+42+Math.abs(rng(64)):side===3?mMaxY-42-Math.abs(rng(64)):MINY+60+Math.abs(rng(mh-120));
   if(tileAt(ex,ey)!==LAND||exTrialRoad(ex,ey))continue;
   if(m.entries.some(e=>range(e,{x:ex,y:ey})<110)||m.exits.some(e=>range(e,{x:ex,y:ey})<110))continue;
   oval(ex+10,ey+4,26,9,'#0a0b1466');
   const drew=typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,edgeSprite,ex,ey,82,92,.85);
   if(!drew&&typeof wildTree==='function')wildTree(54,4)
  }
 }

 // Y-sorted compound landmark props (Scheme C transparent WebP architectural sprites with NW-moonlight shadows!)
 function props(m){
  if(!m.blueprint?.landmarks)return [];
  return m.blueprint.landmarks.map(lm=>({...lm,art:lm.kind,kind:'organicLandmark',prop:true}))
 }

 function drawLandmark(o){
  const sprite=o.art||o.kind;
  // Diagonal SE cast shadow
  oval(o.x+16,o.y+6,o.w*.42,o.h*.16,'#09081266');
  const fade=Math.abs(p.x-o.x)<o.w*.45&&p.y<o.y&&p.y>o.y-o.h*.85;
  const drew=typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,sprite,o.x,o.y,o.w,o.h,.82,fade?.42:1);
  if(!drew){
   c.save();if(fade)c.globalAlpha*=.42;
   rect(o.x-o.w*.35,o.y-o.h*.65,o.w*.7,o.h*.65,'#4c4352');
   rect(o.x-o.w*.38,o.y-o.h*.68,o.w*.76,8,'#8a7e8f');
   c.restore()
  }
  if(sprite==='inn'||sprite==='furnace')glow(o.x+12,o.y-24,38,'#ff9432',.32)
 }

 // Authentic Non-Grid Organic Geographical Blueprint SVG for Gate & Planning!
 function sketch(m,interactive=false){
  const bp=m.blueprint,mw=exMapW(m),mh=exMapH(m),mMaxY=MINY+mh,svgH=mMaxY+147;
  const sp=exBlueprints.specFor(bp.id,mw,mh,m.seed);
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const label=(a,txt,dy,col,size)=>'<text x="'+a.x+'" y="'+(a.y+dy)+'" font-size="'+size+'" fill="'+col+'" stroke="#100d18" stroke-width="13" paint-order="stroke">'+esc(txt)+'</text>';
  const bgCol=bp.id==='basin'?'#12272e':bp.id==='ridge'?'#1e1518':bp.id==='citadels'?'#17111e':'#1c201e';
  let s='<rect width="'+mw+'" height="'+svgH+'" fill="'+bgCol+'"/>';

  if(bp.id==='crossing'){
   // NW Highland cliff contour + S-curve diagonal river + irregular sandbar island
   s+='<path d="M0,100 L'+(mw*.36)+',100 Q'+(mw*.28)+','+(MINY+mh*.34)+' 0,'+(MINY+mh*.56)+' Z" fill="#2d3b3a" stroke="#6c8d94" stroke-width="8"/>';
   const west=[],east=[];
   for(let y=100;y<=mMaxY+60;y+=40){
    const rc=sp.riverX(y);
    west.push((rc-130)+','+y);east.push((rc+130)+','+y)
   }
   s+='<polygon points="'+west.concat(east.reverse()).join(' ')+'" fill="#1a4e63" stroke="#5398b0" stroke-width="8"/>';
   const sb=sp.sandbar;
   s+='<ellipse cx="'+sb.x+'" cy="'+sb.y+'" rx="'+sb.rx+'" ry="'+sb.ry+'" fill="#4c443c" stroke="#998b78" stroke-width="8"/>';
  }else if(bp.id==='ridge'){
   // Concentric quarry pit + eastern mountain cliff with 2 carved crystal caverns
   const pit=sp.pit;
   s+='<ellipse cx="'+pit.x+'" cy="'+pit.y+'" rx="'+(pit.rx+110)+'" ry="'+(pit.ry+80)+'" fill="#2f2021" stroke="#855b4e" stroke-width="8"/>';
   s+='<ellipse cx="'+pit.x+'" cy="'+pit.y+'" rx="'+pit.rx+'" ry="'+pit.ry+'" fill="#231618" stroke="#c26e48" stroke-width="8" stroke-dasharray="32 18"/>';
   s+='<rect x="'+sp.eastWallX+'" y="100" width="'+(mw-sp.eastWallX)+'" height="'+svgH+'" fill="#261c2b" stroke="#6e577a" stroke-width="8"/>';
   for(const cv of sp.caves)s+='<ellipse cx="'+cv.x+'" cy="'+cv.y+'" rx="'+cv.rx+'" ry="'+cv.ry+'" fill="#3b2450" stroke="#c37aff" stroke-width="8"/>';
  }else if(bp.id==='basin'){
   // Marsh islands + circular Starlight colonnade
   for(const is of sp.islands){
    const fill=is.circular?'#363c57':is.tideSecret?'#3b3f63':'#2a423b';
    const stroke=is.circular?'#8cb8e8':is.tideSecret?'#ffd27a':'#69a388';
    s+='<ellipse cx="'+is.x+'" cy="'+is.y+'" rx="'+is.rx+'" ry="'+is.ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="8"/>';
    if(is.circular)s+='<circle cx="'+is.x+'" cy="'+is.y+'" r="170" fill="none" stroke="#9ac8ff" stroke-width="14" stroke-dasharray="34 22"/>'
   }
  }else if(bp.id==='citadels'){
   // West->East 4-band gothic capital: moat, lower ward, inner curtain wall, cruciform palace!
   s+='<rect x="0" y="100" width="'+sp.moatX+'" height="'+svgH+'" fill="#21292a"/>';
   s+='<rect x="'+(sp.moatX-48)+'" y="100" width="96" height="'+svgH+'" fill="#1b4659"/>';
   s+='<rect x="'+(sp.moatX+48)+'" y="100" width="'+(sp.wallX-sp.moatX-48)+'" height="'+svgH+'" fill="#2a2230"/>';
   s+='<rect x="'+(sp.wallX-24)+'" y="100" width="48" height="'+svgH+'" fill="#827080"/>';
   s+='<rect x="'+(sp.wallX+24)+'" y="100" width="'+(mw-sp.wallX-24)+'" height="'+svgH+'" fill="#2d1d33"/>';
   const pal=sp.palace;
   s+='<path d="M'+(pal.x-pal.w/2)+','+(pal.y-130)+' H'+(pal.x-150)+' V'+(pal.y-pal.h/2)+' H'+(pal.x+150)+' V'+(pal.y-130)+' H'+(pal.x+pal.w/2)+' V'+(pal.y+130)+' H'+(pal.x+150)+' V'+(pal.y+pal.h/2)+' H'+(pal.x-150)+' V'+(pal.y+130)+' H'+(pal.x-pal.w/2)+' Z" fill="#4a233c" stroke="#e8ba64" stroke-width="10"/>';
   s+='<rect x="'+(pal.x-pal.w/2+18)+'" y="'+(pal.y-42)+'" width="'+(pal.w-36)+'" height="84" fill="#821d38"/>'
  }

  // Organic curving roads
  for(const seg of sp.roads){
   s+='<polyline points="'+seg.map(q=>q.x+','+q.y).join(' ')+'" fill="none" stroke="#c9a574" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>'
  }
  // Bridges / dynamic gates
  for(const br of sp.bridges){
   const col=!br.open?'#e6525e':br.kind==='ford'?'#78e3eb':'#e6bd7a';
   s+='<line x1="'+br.a.x+'" y1="'+br.a.y+'" x2="'+br.b.x+'" y2="'+br.b.y+'" stroke="'+col+'" stroke-width="34" '+(br.open&&br.kind!=='ford'?'':'stroke-dasharray="28 18"')+'/>';
   s+=label({x:Math.round((br.a.x+br.b.x)/2),y:Math.round((br.a.y+br.b.y)/2)},br.label,-34,col,52)
  }
  // Multi-floor stair icons (B1 / 2F / 3F!)
  for(const st of (m.floors?.[0]?.stairs||[])){
   const col=st.kind==='down'?'#74e0ff':'#ffd478';
   s+='<rect x="'+(st.x-44)+'" y="'+(st.y-34)+'" width="88" height="68" rx="10" fill="#142636" stroke="'+col+'" stroke-width="7"/>';
   s+=label(st,(st.kind==='down'?'▼':'▲')+st.toFloor,16,col,46)
  }
  // District intel badges
  for(const a of m.areas){
   const known=exMapIntelligence(m,a.z),col=known.known&&a.rich?'#ffd480':'#e4d6c0';
   if(interactive&&!known.known)s+='<g data-do="exmap-peek-'+a.z+'" style="cursor:pointer">';
   s+='<rect x="'+(a.x-210)+'" y="'+(a.y-88)+'" width="420" height="172" rx="16" fill="#15101ce0" stroke="'+col+'" stroke-width="6"/>';
   s+=label(a,exMapSector(a.z),-8,col,68)+label(a,known.known?known.loot+' · '+known.risk:'情报未知',58,'#ded7cd',50);
   if(interactive&&!known.known)s+='</g>'
  }
  for(const [i,q] of m.entries.entries()){
   const col=i===m.entryIndex?'#ffd282':'#b7aa9b';
   s+='<circle cx="'+q.x+'" cy="'+q.y+'" r="58" fill="'+col+'" stroke="#14101c" stroke-width="8"/><text x="'+q.x+'" y="'+(q.y+30)+'" font-size="86" fill="#14101c">'+(i+1)+'</text>'
  }
  for(const q of m.exits){
   s+='<path d="M'+q.x+','+(q.y-58)+' L'+(q.x+58)+','+q.y+' L'+q.x+','+(q.y+58)+' L'+(q.x-58)+','+q.y+'Z" fill="#74f5d5" stroke="#101820" stroke-width="8"/>'
  }
  const flList=(m.floors||[]).map(f=>f.id).join('/');
  const title=exTheater(bp.id).name+'（'+flList+'） · '+bp.tip;
  return '<svg role="img" aria-label="'+esc(title).replaceAll('"','&quot;')+'" style="display:block;width:100%;height:24cqw" text-anchor="middle" font-weight="700" viewBox="-12 100 '+(mw+24)+' '+(mMaxY-53)+'">'+s+'</svg>'
 }

 return {paint,props,drawLandmark,sketch}
})();
function exOrganicPaint(m){exOrganicArt.paint(m)}
function exOrganicProps(m){return exOrganicArt.props(m)}
function exOrganicDrawLandmark(o){exOrganicArt.drawLandmark(o)}
function exOrganicSketch(m,interactive){return exOrganicArt.sketch(m,interactive)}
