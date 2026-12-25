(function(){
async function toDataUrl(src){try{if(src.startsWith('data:'))return src;const r=await fetch(src);const b=await r.blob();return await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(b)})}catch(e){return src}}
async function render(el){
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
