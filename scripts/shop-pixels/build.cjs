'use strict';
// node scripts/shop-pixels/build.cjs [--check]
// WebP is only a lossless transport. The editable originals are native pixel commands.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const canvas = require('./raster.cjs');
const check = process.argv.includes('--check');
const out = path.resolve(__dirname,'../../docs/assets/shops');
const tile = 20;

function sheet(name,frames) {
 assert.equal(frames.length,name==='relics'?20:16,name);
 const atlas=canvas(tile*4,tile*(frames.length/4));
 for (const [i,paint] of frames.entries()) {
  const sprite=canvas(tile,tile);
  paint(sprite);
  const bounds=[];
  for(let y=0;y<tile;y++) {
   const offset=((Math.floor(i/4)*tile+y)*atlas.width+(i%4)*tile)*4;
   sprite.data.copy(atlas.data,offset,y*tile*4,(y+1)*tile*4);
   for(let x=0;x<tile;x++) if(sprite.data[(x+y*tile)*4+3]) {
    bounds.push(x,y);
   }
  }
  // A transparent gutter prevents the next tile leaking at fractional CSS sizes.
  assert(bounds.length && Math.min(...bounds)>0 && Math.max(...bounds)<tile-1,name+' slot '+i+' missing or outside gutter');
 }
 return atlas;
}
async function output(name,{data,width,height}) {
 const file=path.join(out,name+'.webp');
 const encoded=check ? await fs.readFile(file) :
  await sharp(data,{raw:{width,height,channels:4}}).webp({lossless:true,effort:6}).toBuffer();
 const {data:decoded,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert(info.width===width && info.height===height && data.equals(decoded),name+' differs from source');
 if(!check) await fs.writeFile(file,encoded);
 console.log(name,width+'x'+height,encoded.length+' bytes',check?'verified':'written');
}
async function build() {
 const scenes={...require('./stalls.cjs'),...require('./craft.cjs')};
 const goods={...require('./goods.cjs'),...require('./gear.cjs')};
 const art={};
 for(const name of ['buy','sell','raven','curio','alchemy']) {
  const scene=canvas(160,112);
  scenes[name](scene);
  assert(scene.data.every((byte,i)=>i%4!==3 || byte===255),name+' has holes');
  art[name]=scene;
 }
 for(const name of ['wares','relics','equipment','arsenal']) art[name]=sheet(name,goods[name]);
 for(const [name,bitmap] of Object.entries(art)) await output(name,bitmap);
}
build().catch(error=>{console.error(error);process.exitCode=1});
