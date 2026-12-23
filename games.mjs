export const games = {
  auto: {name:'Otomatik', title:'Ember Archive', world:'', support:'', art:'', path:''},
  ds1: {name:'Dark Souls I', title:'Dark Souls', world:'Lordran', art:'a-0.webp', support:'Karakter ve envanter analizi', currency:'Ruhlar', path:'%USERPROFILE%\\Documents\\NBGI\\DARK SOULS REMASTERED', file:'DRAKS0005.sl2'},
  ds2: {name:'Dark Souls II', title:'Dark Souls II', world:'Drangleic', art:'a-1.webp', support:'Scholar of the First Sin · ön destek', currency:'Ruhlar', path:'%APPDATA%\\DarkSoulsII', file:'DS2SOFS0000.sl2'},
  ds3: {name:'Dark Souls III', title:'Dark Souls III', world:'Lothric', art:'a-2.webp', support:'Karakter analizi · ön destek', currency:'Ruhlar', path:'%APPDATA%\\DarkSoulsIII', file:'DS30000.sl2'},
  bb: {name:'Bloodborne', title:'Bloodborne', world:'Yharnam', art:'a-3.webp', support:'Tema hazır · kayıt analizi henüz yok', currency:'Blood Echoes', file:'PS4 kayıt dosyası'},
  sekiro: {name:'Sekiro', title:'Sekiro', world:'Ashina', art:'b-0.webp', support:'Oyun süresi ve NG · ön destek', currency:'Sen', path:'%APPDATA%\\Sekiro', file:'S0000.sl2'},
  er: {name:'Elden Ring', title:'Elden Ring', world:'Lands Between', art:'b-1.webp', support:'Karakter analizi · ön destek', currency:'Rünler', path:'%APPDATA%\\EldenRing', file:'ER0000.sl2'},
  demon: {name:"Demon's Souls", title:"Demon’s Souls", world:'Boletaria', art:'b-2.webp', support:'Tema hazır · kayıt analizi henüz yok', currency:'Ruhlar', file:'PS3 / PS5 kayıt dosyası'},
};
const view = d => new DataView(d.buffer,d.byteOffset,d.byteLength);
const u32 = (d,p) => view(d).getUint32(p,true);
const u16 = (d,p) => view(d).getUint16(p,true);
const decode = (d,p,n) => new TextDecoder('utf-16le').decode(d.slice(p,p+n)).split('\0')[0].trim();
const nameOK = n => n.length>0 && n.length<=32 && !/[\u0000-\u001f\ufffd]/.test(n);
const lvOK = n => n>=1&&n<=999;
const timeOK = n => n>=0&&n<36000000;
export function entries(buffer) {
  const d=new Uint8Array(buffer);
  if(d.length<64 || String.fromCharCode(...d.slice(0,4))!=='BND4')return null;
  const n=u32(d,12);
  if(n<1||n>100||0x40+n*0x20>d.length)return null;
  const list=[];
  for(let i=0;i<n;i++){
    const p=0x40+i*0x20, size=u32(d,p+8),start=u32(d,p+16);
    if(u32(d,p+12)!==0||size<16||start<0x40+n*0x20||start+size>d.length)return null;
    list.push(d.subarray(start,start+size));
  }
  return list;
}
export function detectGame(buffer, filename='') {
  const list=entries(buffer), size=list?.[0]?.length, n=list?.length;
  if(n===11&&size===0x60030)return {id:'ds1',method:'structure'};
  if(n===23)return {id:'ds2',method:'structure'};
  if(n===12&&size===0x280010)return {id:'er',method:'structure'};
  if(n===11&&size===0x100010)return {id:'sekiro',method:'structure'};
  if(n===11&&size===0xc0030)return {id:'ds3',method:'structure'};
  const s=filename.toLowerCase();
  for(const [re,id] of [[/demon.?s.?souls/,'demon'],[/bloodborne/,'bb'],[/draks0005|dark.souls.remastered/,'ds1'],[/ds2sofs|darksii|dark.souls.ii(?!i)/,'ds2'],[/ds30000|dark.souls.iii/,'ds3'],[/sekiro|^s0000\./,'sekiro'],[/er0000|elden.ring/,'er']])if(re.test(s))return {id,method:'filename'};
  return null;
}
const keys={ds2:'599F9B699640A55236EE2D70835EC744',ds3:'FD464D695E69A39A10E319A7ACE8B7FA'};
async function decrypt(d,id) {
  if(d.length<48||(d.length-32)%16)throw new Error('Kayıt yuvası geçersiz.');
  if(!globalThis.crypto?.subtle)throw new Error('HTTPS veya localhost üzerinden aç.');
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(keys[id].match(/../g),x=>parseInt(x,16)),'AES-CBC',false,['encrypt','decrypt']);
  // Preserve all decrypted bytes, including formats with non-PKCS7 padding.
  const cipher=d.slice(32),tail=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:cipher.slice(-16)},key,new Uint8Array(0)));
  const full=new Uint8Array(cipher.length+tail.length);full.set(cipher);full.set(tail,cipher.length);
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-CBC',iv:d.slice(16,32)},key,full));
}
function profile(slot,name,level,seconds,extra={}) {
  return {slot,name,level,playMs:seconds==null?null:seconds*1000,souls:null,soulMemory:null,stats:{},className:null,ng:null,deathEstimate:null,inventory:null,hp:null,stamina:null,...extra};
}
function summaries(d,start,stride,flag) {
  if(start+10*stride>d.length||flag+10>d.length)return [];
  const out=[];
  for(let i=0;i<10;i++){
    if(d[flag+i]!==1)continue;
    const p=start+i*stride,name=decode(d,p,34),level=u32(d,p+0x22),time=u32(d,p+0x26),memory=u32(d,p+0x2a);
    if(nameOK(name)&&lvOK(level)&&timeOK(time))out.push(profile(i+1,name,level,time,{soulMemory:memory}));
  }
  return out;
}
async function ds3(list) {
  const d=await decrypt(list[10],'ds3');
  const out=summaries(d,0x10a2,0x22a,0x1098);
  if(!out.length)out.push(...summaries(d,0x10a2+4,0x22a,0x1098+4));
  for(const c of out) {
    try{
      const s=await decrypt(list[c.slot-1],'ds3');
      if(u32(s,0)!==0xc0000)continue;
      for(const delta of [0,4,8]){
        let p=u32(s,0x10)+delta+4;
        if(p<24||p+6144*8>s.length)continue;
        for(let i=0;i<6144;i++){if(p+8>s.length)break;const type=u32(s,p)>>>28;p+=(type===8||type===9)?60:8;}
        if(p+0xa0>s.length||decode(s,p+0x78,34)!==c.name||u32(s,p+0x60)!==c.level)continue;
        const names=['Vigor','Attunement','Endurance','Strength','Dexterity','Intelligence','Faith','Luck'];
        const vals=names.map((_,i)=>u32(s,p+0x34+i*4));
        const vit=u32(s,p+0x5c);
        if(vals.every(x=>x>0&&x<=99)&&vit>0&&vit<=99&&vals.reduce((a,b)=>a+b,vit)-89===c.level){c.stats=Object.fromEntries(names.map((x,i)=>[x,vals[i]]));c.stats.Vitality=vit;c.souls=u32(s,p+0x64);c.hp=u32(s,p+0x10);c.stamina=u32(s,p+0x2c);}
        break;
      }
    }catch{}
  }
  return out;
}
async function ds2(list) {
  const out=[];
  let cache=null;try{cache=await decrypt(list[0],'ds2');}catch{}
  const names=['Vigor','Endurance','Vitality','Attunement','Strength','Dexterity','Intelligence','Faith','Adaptability'];
  for(let i=1;i<=10;i++){
    try {
      const raw=await decrypt(list[i],'ds2'), len=u32(raw,0);
      if(len<0x408||len>raw.length-4)continue;
      const d=raw.subarray(4,4+len), name=decode(d,0x3c0,32),level=u32(d,0x38);
      const vals=names.map((x,j)=>u16(d,0x20+j*2));
      if(!nameOK(name)||!lvOK(level)||vals.some(x=>x>99||x===0))continue;
      let seconds=null;
      if(cache)for(const base of [0,4]){
        const p=1286+(i-1)*496+base,active=892+(i-1)*496+base;
        if(p+0x4c<=cache.length&&cache[active]&&decode(cache,p,32)===name&&u16(cache,p+0x4a)===level&&timeOK(u32(cache,p+0x42))){seconds=u32(cache,p+0x42);break;}
      }
      const ng=u32(d,0x404);
      out.push(profile(i,name,level,seconds,{stats:Object.fromEntries(names.map((x,j)=>[x,vals[j]])),souls:u32(d,0x3c),soulMemory:u32(d,0x40),ng:ng>0&&ng<1000?ng-1:null}));
    }catch{}
  }
  return out;
}
function sekiro(list) {
  const out=[];
  for(let i=0;i<10;i++){
    const d=list[i].subarray(16);
    if(d.length<4||u32(d,0)!==0xffffffff)continue;
    let p=4;
    while(p+32<=d.length){
      const id=u32(d,p),size=u32(d,p+8);
      if(size<1||p+32+size>d.length)break;
      if(id===1001&&size>=0x134){
        const s=d.subarray(p+32,p+32+size),ng=u32(s,0xe0),sec=u32(s,0x12c);
        if(timeOK(sec)&&sec>0)out.push(profile(i+1,'Wolf',null,sec,{ng:ng<1000?ng:null}));
        break;
      }
      p+=32+size;
    }
  }
  return out;
}
// Format layout: https://elden-ring-save-manager.readthedocs.io/en/main/technical/save-format/
function eldenRing(list){
  const out=summaries(list[10],0x1964+10,0x24c,0x1964);
  for(const c of out){
    const d=list[c.slot-1].subarray(16),version=u32(d,0);
    if(!version)continue;
    let p=32,valid=true;
    for(let j=0;j<(version<=81?5118:5120);j++){
      if(p+8>d.length){valid=false;break;}
      const t=u32(d,p)>>>28;
      if(![0,8,9,12].includes(t)){valid=false;break;}
      p+=t===8?21:t===9?16:8;
    }
    if(!valid||p+0x1b0>d.length||decode(d,p+0x94,34)!==c.name||u32(d,p+0x60)!==c.level)continue;
    const names=['Vigor','Mind','Endurance','Strength','Dexterity','Intelligence','Faith','Arcane'];
    const vals=names.map((_,i)=>u32(d,p+0x34+i*4));
    if(vals.some(v=>v<1||v>99)||vals.reduce((a,b)=>a+b,0)-79!==c.level)continue;
    c.stats=Object.fromEntries(names.map((x,i)=>[x,vals[i]]));c.souls=u32(d,p+0x64);c.hp=u32(d,p+0xc);c.stamina=u32(d,p+0x28);
    const time=Number(view(d).getBigUint64(8,true));if(timeOK(time/1000))c.playMs=time;
  }
  return out;
}
export async function parseGame(buffer,id) {
  if(id==='ds1'){const {parseSave}=await import('./parser.mjs');return parseSave(buffer);}
  if(['bb','demon'].includes(id))throw new Error('Bu oyunun teması hazır; kayıt çözümleyicisi henüz desteklenmiyor.');
  const list=entries(buffer);
  if(!list)throw new Error('Geçerli bir PC kayıt dosyası bulunamadı.');
  let out=[];
  if(id==='ds2'&&list.length===23)out=await ds2(list);
  if(id==='ds3'&&list.length===11)out=await ds3(list);
  if(id==='er'&&list.length===12)out=eldenRing(list);
  if(id==='sekiro'&&list.length===11)out=sekiro(list);
  if(!out.length)throw new Error('Karakter doğrulanamadı. Bu sürümde analiz ön destek aşamasında; uygun bir oyun kaydıyla test edilmesi gerekiyor.');
  return out;
}
