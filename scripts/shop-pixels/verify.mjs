// Browser-side check for all live layers, including mats and ingredients outside the stock buttons.
export async function checkShopArt(page) {
 await page.locator('.ue-loading').first().waitFor({state:'detached'});
 await page.evaluate(async()=>{
  const root=document.querySelector('#panel');
  const assets=new Map();
  if(root.dataset.scene && !root.querySelector('.ue-stage'))throw Error('Missing shop scene');
  for(const n of root.querySelectorAll('.ue-stage,.ue-display')){
   const style=getComputedStyle(n), url=style.backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
   if(!url||style.imageRendering!=='pixelated')throw Error('Missing or smoothed art: '+n.className);
   const rows=n.matches('.ue-stage')?0:n.matches('.ue-relics')?5:4;
   if(rows && style.backgroundSize!=='400% '+rows*100+'%')throw Error('Wrong tile size '+n.className);
   assets.set(url,rows);
  }
  await Promise.all([...assets].map(async([src,rows])=>{
   const img=new Image();img.src=src;await img.decode();
   if(img.naturalWidth!==(rows?80:160)||img.naturalHeight!==(rows?rows*20:112))throw Error('Wrong art dimensions '+src);
  }));
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const stage=root.querySelector('.ue-stage')?.getBoundingClientRect();
  for(const label of root.querySelectorAll('.uq-mat .uq-source')){
   if(label.getBoundingClientRect().bottom>stage.top+stage.height*98/112)throw Error('Curio source touches trim');
  }
 });
}
