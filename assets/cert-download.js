(function(){
async function toDataUrl(src){try{if(src.startsWith('data:'))return src;const r=await fetch(src);const b=await r.blob();return await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(b)})}catch(e){return src}}
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src})} async function renderDirect(el){const bg=el.querySelector('img.cert-template-img')||el.querySelector('img');const tpl=await loadImg(bg.getAttribute('src'));const W=tpl.naturalWidth||1600,H=tpl.naturalHeight||1131;const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d');ctx.drawImage(tpl,0,0,W,H);try{const sig=await loadImg('assets/signature.png');ctx.drawImage(sig,W*0.41,H*0.805,W*0.17,H*0.085)}catch(e){}const qr=el.querySelector('.ct-qr svg');if(qr){const s=new XMLSerializer().serializeToString(qr);const qi=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s));ctx.drawImage(qi,W*0.779,H*0.738,W*0.086,H*0.132)}function text(sel,x,y,size,color,align,maxW){const n=el.querySelector(sel);if(!n)return;let t=n.textContent.trim();let fs=size;ctx.textAlign=align||'center';ctx.fillStyle=color;do{ctx.font='bold '+fs+'px Georgia,serif';fs-=2}while(ctx.measureText(t).width>maxW&&fs>10);ctx.fillText(t,x,y)}text('.ct-name',W*0.564,H*0.525,W*0.042,'#000','center',W*0.62);text('.ct-course',W*0.564,H*0.655,W*0.029,'#0a2a5e','center',W*0.6);ctx.fillStyle='#c99700';ctx.fillRect(W*0.564-W*0.05,H*0.675,W*0.1,Math.max(2,H*0.004));text('.ct-no',W*0.42,H*0.81,W*0.016,'#111','left',W*0.2);text('.ct-date',W*0.60,H*0.81,W*0.016,'#111','left',W*0.2);return canvas} async function render(el){if(el.classList.contains('cert-template'))return renderDirect(el);
 const rect=el.getBoundingClientRect();const scale=2;const w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
 const clone=el.cloneNode(true);
 const orig=[el,...el.querySelectorAll('*')],copy=[clone,...clone.querySelectorAll('*')];
 orig.forEach((node,i)=>{const c=copy[i];if(!c||!c.style)return;const cs=getComputedStyle(node);let css='';for(let j=0;j<cs.length;j++){const p=cs[j];css+=p+':'+cs.getPropertyValue(p)+';'}c.setAttribute('style',css)});
 clone.style.margin='0';clone.style.width=w+'px';clone.style.height=h+'px';clone.style.maxWidth='none';
 if(el.classList.contains('cert-template')){const sig=document.createElement('img');sig.src='assets/signature.png';sig.setAttribute('style','position:absolute;left:41%;top:80.5%;width:17%;height:8.5%;object-fit:contain;z-index:5');clone.appendChild(sig)}
 const imgs=clone.querySelectorAll('img');for(const im of imgs){im.src=await toDataUrl(im.getAttribute('src')||im.src)}
 clone.querySelectorAll('button').forEach(b=>b.remove());
 const html=new XMLSerializer().serializeToString(clone);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(w*scale)+'" height="'+(h*scale)+'"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="transform:scale('+scale+');transform-origin:top left;width:'+w+'px;height:'+h+'px">'+html+'</div></foreignObject></svg>';
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url});
 const canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);
 return canvas;
}
function targetFor(id){if(id.indexOf('Portrait')>-1)return document.querySelector('.cw-portrait');if(id.indexOf('Course')>-1)return document.querySelector('#cwCourseWrap .cert-template');return document.querySelector('#cwLabWrap .cert-template')}
document.addEventListener('click',async function(e){
 const btn=e.target.closest('button');if(!btn)return;const id=btn.id||'';
 if(!/cw(Portrait|Course|Lab)(Save|Print)/.test(id))return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 const el=targetFor(id);if(!el)return;const old=btn.textContent;btn.textContent='Preparing...';
 try{const canvas=await render(el);const name=id.replace('cw','').replace(/Save|Print/,'').toLowerCase();
  if(id.endsWith('Print')){const win=window.open('','_blank');win.document.write('<html><head><title>CyberWren Certificate</title><style>@page{size:landscape;margin:8mm}body{margin:0}img{width:100%}</style></head><body><img src="'+canvas.toDataURL('image/png')+'" onload="setTimeout(function(){window.print()},300)"></body></html>');win.document.close()}
  else{const a=document.createElement('a');a.download='cyberwren-'+name+'-certificate.png';canvas.toBlob(function(b){a.href=URL.createObjectURL(b);document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000)},'image/png')}
 }catch(err){alert('Download failed: '+err.message)}
 btn.textContent=old;
},true);
})();
