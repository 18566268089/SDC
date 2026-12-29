'use strict';
// Integer coordinates throughout. The sprites never pass through a vector rasterizer.
function canvas(width, height) {
 const data = Buffer.alloc(width * height * 4);
 const palette = new Map();
 function d(x,y,ink) {
  if (x<0 || x>=width || y<0 || y>=height) return;
  if (!palette.has(ink)) {
   if (typeof ink !== 'string' || !/^#?[0-9a-f]{6}$/i.test(ink)) throw Error('Invalid shop colour '+ink);
   palette.set(ink, parseInt(ink.replace('#','')+'ff',16));
  }
  data.writeUInt32BE(palette.get(ink), (y*width+x)*4);
 }
 function r(x,y,w,h,c) {
  for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) d(i,j,c);
 }
 function l(x,y,u,v,c) {
  if (![x,y,u,v].every(Number.isInteger)) throw Error('Invalid pixel segment');
  const dx=Math.abs(u-x), dy=-Math.abs(v-y), sx=x<u?1:-1, sy=y<v?1:-1;
  let err=dx+dy;
  for (;;) {
   d(x,y,c);
   if (x===u && y===v) return;
   const e=2*err;
   if (e>=dy) {err+=dy;x+=sx}
   if (e<=dx) {err+=dx;y+=sy}
  }
 }
 // Even-odd fill, including both endpoints of every edge.
 function p(points,c) {
  if (points.length<6 || points.length%2 || !points.every(Number.isInteger)) throw Error('Invalid polygon '+points);
  const rows=new Map();
  for (let i=0;i<points.length;i+=2) {
   const j=(i+2)%points.length;
   const x=points[i],y=points[i+1],u=points[j],v=points[j+1];
   l(x,y,u,v,c);
   for (let t=Math.min(y,v);t<Math.max(y,v);t++) {
    if (!rows.has(t)) rows.set(t,[]);
    rows.get(t).push(x+(t-y)*(u-x)/(v-y));
   }
  }
  for (const [y,list] of rows) {
   list.sort((a,b)=>a-b);
   for (let i=0;i<list.length;i+=2) for(let x=Math.ceil(list[i]);x<=list[i+1];x++) d(x,y,c);
  }
 }
 function s(x,y,rows,key) {
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
   if (ch!=='.' && ch!==' ') d(x+i,y+j,key[ch]);
  }));
 }
 return {width,height,data,r,l,p,d,s};
}
module.exports=canvas;

// Centre the motif, stroke one outside pixel, and leave another transparent for atlas sampling.
module.exports.tile = (palette,outline) => (art,accents) => {
 const rows=art.trim().split(/\s+/), keys={...palette,...accents};
 const w=Math.max(...rows.map(row=>row.length));
 if(w>16 || rows.length>16) throw Error('Oversized shop sprite: '+rows[0]);
 const x=(20-w)>>1, y=(20-rows.length)>>1;
 return ({d,s})=>{
  rows.forEach((row,j)=>[...row].forEach((key,i)=>{
   if(key==='.')return;
   d(x+i-1,y+j,outline); d(x+i+1,y+j,outline);
   d(x+i,y+j-1,outline); d(x+i,y+j+1,outline);
  }));
  s(x,y,rows,keys);
 };
};
