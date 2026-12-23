const KEY = Uint8Array.from([1,35,69,103,137,171,205,239,254,220,186,152,118,84,50,16]);
const ATTRIBUTES = ['Vitality','Attunement','Endurance','Strength','Dexterity','Resistance','Intelligence','Faith'];
const CLASSES = ['Warrior','Knight','Wanderer','Thief','Bandit','Hunter','Sorcerer','Pyromancer','Cleric','Deprived'];
const TYPES = {0:'Silah / Kalkan',1:'Zırh',2:'Yüzük',4:'Eşya'};
const EQUIP = ['Sol el 1','Sağ el 1','Sol el 2','Sağ el 2','Ok 1','Cıvata 1','Ok 2','Cıvata 2','Baş','Gövde','Eller','Bacak','Saç','Yüzük 1','Yüzük 2','Hızlı eşya 1','Hızlı eşya 2','Hızlı eşya 3','Hızlı eşya 4','Hızlı eşya 5'];
const NAMES = {103:'Black Separation Crystal',207:'Estus Flask +3',330:'Homeward Bone',350:'Humanity',351:'Twin Humanities',380:'Rubbish',381:'Copper Coin',382:'Silver Coin',383:'Gold Coin'};
function readSlot(d,index) {
  const v=new DataView(d.buffer,d.byteOffset,d.byteLength), u=(p)=>v.getUint32(p,true);
  const name=new TextDecoder('utf-16le').decode(d.slice(0x108,0x12a)).split('\0')[0];
  if(!name || d.slice(0x20,0x90).every(b=>b===0)) return null;
  const level=v.getUint16(0xf0,true);
  if(level<1 || level>800) throw new Error('Karakter verileri beklenen formatta değil.');
  const stats={Vitality:u(0xa0),Attunement:u(0xa8),Endurance:u(0xb0),Strength:u(0xb8),Dexterity:u(0xc0),Resistance:u(0xe8),Intelligence:u(0xc8),Faith:u(0xd0)};
  const flags=u(0x48)+0x14;
  let ng=null,deathEstimate=null;
  if(flags>=0x1e000 && flags<0x21000 && d.slice(flags-13,flags-9).every(b=>b===255) && d[flags-4]===8){
    const n=u(flags-0xc13); if(n<100000)ng=n;
    // Experimental candidate: inferred from the end of the pre-flags record.
    // Not a validated death counter; deliberately never presented as an exact value.
    const off=flags-0x3e;
    const candidate=u(off);
    if(candidate<1000000 && d.slice(off+4,off+12).every(b=>b===0)) deathEstimate=candidate;
  }
  const inventory=[];
  for(let i=0;i<2048;i++){
    const p=0x370+i*28, category=u(p)>>>28,id=u(p+4),quantity=u(p+8);
    if(u(p+16)!==1 || !quantity || !TYPES[category])continue;
    inventory.push({index:i,category:TYPES[category],id,quantity,durability:category<=1?u(p+20):null,name:category===4&&NAMES[id]?NAMES[id]:null});
  }
  const equipped=EQUIP.map((slot,i)=>({slot,index:v.getInt32(0x2a8+i*4,true)})).filter(x=>x.slot!=='Saç'&&x.index>=0).map(x=>({...x,item:inventory.find(y=>y.index===x.index)})).filter(x=>x.item);
  return {slot:index+1,name,level,stats,playMs:u(0x1c),souls:u(0xf4),humanity:u(0xe4),hp:u(0x78),stamina:u(0x94),className:CLASSES[d[0x12e]]??'Bilinmiyor',ng,deathEstimate,inventory,equipped};
}
export async function parseSave(buffer) {
  const bytes=new Uint8Array(buffer);
  if(bytes.length!==0x4204d0 || String.fromCharCode(...bytes.slice(0,4))!=='BND4')throw new Error('Bu dosya desteklenen Dark Souls Remastered PC kaydı değil. DRAKS0005.sl2 dosyasını seç.');
  const v=new DataView(buffer);
  if(v.getUint32(12,true)!==11)throw new Error('Geçersiz kayıt başlığı.');
  if(!globalThis.crypto?.subtle)throw new Error('Güvenli bir tarayıcı bağlantısı veya localhost gerekli.');
  const key=await crypto.subtle.importKey('raw',KEY,'AES-CBC',false,['decrypt']);
  const characters=[];
  for(let i=0;i<10;i++){
    const start=v.getUint32(0x40+i*0x20+0x10,true);
    const size=v.getUint32(0x40+i*0x20+8,true);
    if(start<0x2c0||size!==0x60030||start+size>bytes.length)throw new Error('Kayıt yuvasının boyutu geçersiz.');
    let d;
    try{d=new Uint8Array(await crypto.subtle.decrypt({name:'AES-CBC',iv:bytes.slice(start,start+16)},key,bytes.slice(start+16,start+size)));}catch{throw new Error('Şifre çözme başarısız. PC Remastered kaydı olduğundan emin ol.');}
    const c=readSlot(d,i); if(c)characters.push(c);
  }
  if(!characters.length)throw new Error('Dosyada kayıtlı karakter bulunamadı.');
  return characters;
}
export {ATTRIBUTES};
