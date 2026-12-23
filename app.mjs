import {games,detectGame,parseGame} from './games.mjs';
const $=id=>document.getElementById(id),num=n=>n==null?'—':new Intl.NumberFormat('tr-TR').format(n),pageSize=12;
let characters=[],active=null,page=0,selected='auto',resultGame=null,busy=false,loadedFile=null;
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function status(text='',error=false){$('message').textContent=text;$('message').className=error?'error':'';}
function duration(ms){if(ms==null)return '—';return Math.floor(ms/3600000)+' sa. '+String(Math.floor(ms/60000)%60).padStart(2,'0')+' dk.';}
function metric(label,value,sub){const e=el('div',undefined,'metric');e.append(el('div',label,'label'),el('strong',value),el('div',sub,'sub'));return e;}
function theme(id){
  selected=id;const g=games[id];document.body.dataset.game=id;
  for(const b of $('gameNav').children)b.setAttribute('aria-pressed',String(b.dataset.game===id));
  $('world').textContent=g.world||'Kayıt arşivi';
  $('heroTitle').replaceChildren();
  if(id==='auto')$('heroTitle').append('Ember ',el('em','Archive'));else $('heroTitle').append(el('em',g.title));
  $('heroCaption').textContent=id==='auto'?'Yolculuğunu kayıt dosyandan keşfet.':'Kayıt dosyanı incele.';
  $('fileHint').textContent=g.file?g.file+' · veya bilgisayarından seç':'veya bilgisayarından seç';
  $('support').textContent=g.support||'Oyun dosyanı otomatik tanır.';
  $('particles').replaceChildren();
  if(id==='sekiro')for(let i=0;i<17;i++){const p=el('i');p.style.setProperty('--x',(i*37%101)+'%');p.style.setProperty('--s',(7+i%5*2)+'px');p.style.setProperty('--d',(8+i%6)+'s');p.style.setProperty('--delay',(-i*.8)+'s');$('particles').append(p);}
  paths();
}
function paths(){
  const list=selected==='auto'?Object.entries(games).filter(([,g])=>g.path):[[selected,games[selected]]];
  $('paths').replaceChildren();
  for(const [,g] of list){
    const box=el('div',undefined,'path-card');box.append(el('strong',g.name));
    if(g.path){box.append(el('code',g.path));const b=el('button','Kopyala','secondary');b.type='button';b.onclick=async()=>{try{await navigator.clipboard.writeText(g.path);b.textContent='Kopyalandı';}catch{b.textContent='Elle kopyala';}};box.append(b);}else box.append(el('code',g.file+' · Konsol kaydı çözümleyicisi mevcut değil.'));
    $('paths').append(box);
  }
}
function reset(){characters=[];active=null;resultGame=null;$('dashboard').hidden=true;status();}
for(const [id,g] of Object.entries(games)){
  const b=el('button',id==='auto'?'Otomatik':g.name);b.type='button';b.dataset.game=id;
  b.onclick=()=>{if(busy)return;reset();theme(id);if(loadedFile&&id!=='auto')status('Tema önizlemesi. Kayıt dosyanı yeniden seçebilirsin.');};
  $('gameNav').append(b);
}
theme('auto');
function ng(n){return n==null?'—':n===0?'New Game':'NG+'+(n===1?'':n);}
function render(){
  active=characters[Number($('slots').value)||0];if(!active)return;
  const g=games[resultGame], c=active;
  $('resultGame').textContent=g.name;
  $('characterName').textContent=c.name;
  $('characterMeta').textContent=['Yuva '+c.slot,c.className,c.ng===null?null:ng(c.ng)].filter(Boolean).join(' · ');
  $('metrics').replaceChildren(metric('Ölüm sayısı',c.deathEstimate==null?'—':'≈ '+num(c.deathEstimate),c.deathEstimate==null?'Doğrulanmış sayaç yok':'Deneysel · doğrulanmadı'),metric('Oyun süresi',duration(c.playMs),c.playMs==null?'Bu kayıtta okunamadı':'Toplam kayıt süresi'),metric('Seviye',num(c.level),c.className||'Karakter seviyesi'),metric(g.currency||'Para',num(c.souls),c.souls==null?'Bu kayıtta okunamadı':'Kalan miktar'));
  const stats=Object.entries(c.stats||{});$('statPanel').hidden=!stats.length;$('statPanel').parentElement.classList.toggle('single',!stats.length);
  $('attributes').replaceChildren(...stats.map(([a,v])=>{const row=el('div',undefined,'stat'),bar=el('div',undefined,'bar'),fill=el('i');fill.style.width=Math.min(v/99*100,100)+'%';bar.append(fill);row.append(el('span',a),bar,el('b',num(v)));return row;}));
  $('details').replaceChildren(...[['Maks. HP',c.hp],['Maks. Stamina',c.stamina],['Humanity',c.humanity],[resultGame==='er'?'Kazanılan toplam rün':'Soul Memory',c.soulMemory],['New Game döngüsü',c.ng==null?null:ng(c.ng)],['Envanter yuvası',c.inventory?.length]].filter(([,v])=>v!=null).map(([label,value])=>{const r=el('div',undefined,'detail');r.append(el('span',label),el('b',typeof value==='number'?num(value):value));return r;}));
  $('deathNote').textContent=resultGame==='ds1'?'Ölüm sayacı deneysel bir dosya konumundan okunur; kesin değildir. Diğer istatistikler doğrudan karakter verisinden okunur.':'Ön destek: yalnızca okunabilen alanlar gösterilir. Bu sürüm henüz gerçek oyun kayıtlarıyla doğrulanmadı.';
  $('inventoryPanel').hidden=!Array.isArray(c.inventory);
  if(Array.isArray(c.inventory)){$('invCount').textContent=num(c.inventory.length)+' dolu yuva · Tanınmayan eşyalar ID ile gösterilir.';$('search').value='';$('category').value='';page=0;renderTable();}
}
function renderTable(){if(!Array.isArray(active?.inventory))return;const q=$('search').value.toLocaleLowerCase('tr'),cat=$('category').value;const items=active.inventory.filter(x=>(!cat||x.category===cat)&&(!q||String(x.id).includes(q)||(x.name??'').toLocaleLowerCase('tr').includes(q)));
 page=Math.min(page,Math.max(0,Math.ceil(items.length/pageSize)-1));const shown=items.slice(page*pageSize,(page+1)*pageSize);
 $('items').replaceChildren(...shown.map(i=>{const r=el('tr');for(const val of [i.name?i.name+' · '+i.id:'ID '+i.id,i.category,num(i.quantity),num(i.durability)])r.append(el('td',val));return r;}));
 if(!shown.length){const r=el('tr'),c=el('td','Eşleşen eşya bulunamadı.');c.colSpan=4;r.append(c);$('items').append(r);}
 $('visibleCount').textContent=items.length?(page*pageSize+1)+'–'+Math.min((page+1)*pageSize,items.length)+' / '+items.length:'0 eşya';$('prev').disabled=page===0;$('next').disabled=(page+1)*pageSize>=items.length;
}
async function load(file){
  if(!file||busy)return;
  const manual=selected;reset();loadedFile=file;busy=true;status('Kayıt okunuyor…');$('choose').disabled=true;
  try{
    if(file.size>100*1024*1024)throw new Error('Dosya 100 MB sınırından büyük.');
    const buffer=await file.arrayBuffer(),match=detectGame(buffer,file.name);
    const id=match?.id||(manual!=='auto'?manual:null);
    if(!id)throw new Error('Oyun otomatik tanınamadı. Üstten doğru oyunu seçip dosyayı yeniden bırak.');
    theme(id);
    if(['bb','demon'].includes(id))throw new Error(games[id].name+' teması açıldı. Bu oyun için kayıt analizi henüz desteklenmiyor.');
    characters=await parseGame(buffer,id);
    resultGame=id;$('slots').replaceChildren(...characters.map((c,i)=>{const e=el('option',c.name+' · Yuva '+c.slot);e.value=i;return e;}));
    $('dashboard').hidden=false;render();status(file.name+' · '+characters.length+' karakter okundu. Dosya değiştirilmedi.');
    $('dashboard').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){status(e?.message||'Kayıt okunamadı.',true);}finally{busy=false;$('choose').disabled=false;$('file').value='';}
}
$('choose').onclick=e=>{e.stopPropagation();$('file').click();};$('file').onchange=e=>load(e.target.files[0]);$('drop').onclick=e=>{if(e.target!==$('file'))$('file').click();};$('drop').onkeydown=e=>{if(e.target===$('drop')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();$('file').click();}};
for(const ev of ['dragenter','dragover'])$('drop').addEventListener(ev,e=>{e.preventDefault();$('drop').classList.add('drag');});
for(const ev of ['dragleave','drop'])$('drop').addEventListener(ev,e=>{e.preventDefault();$('drop').classList.remove('drag');});
$('drop').addEventListener('drop',e=>load(e.dataTransfer.files[0]));
$('slots').onchange=render;for(const id of ['search','category'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=0;renderTable();});
$('prev').onclick=()=>{page--;renderTable();};$('next').onclick=()=>{page++;renderTable();};
$('export').onclick=()=>{if(!active)return;const data={game:resultGame,...active,deathEstimateVerified:false};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ember-archive-'+resultGame+'-slot-'+active.slot+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
