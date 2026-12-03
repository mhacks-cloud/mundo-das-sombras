// Mundo das Sombras — inventário visual. Não modifica o banco nem a economia.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const ROOT=fileURLToPath(new URL('../imagens/inventario/premium/',import.meta.url))
const W=928,H=1648, PAGE_SIZE=25
const XS=[65,229,391,551,711],YS=[650,816,982,1148,1314],SW=154,SH=154
const fmt=n=>Number(n).toLocaleString('pt-BR')
const clean=v=>String(v??'').replace(/[\x00-\x1f\x7f]/g,' ').trim()
const pretty=k=>clean(k).replace(/_/g,' ')
const safe=k=>typeof k==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(k)
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:{}
const priority={consumivel:0,arma:1,armadura:1,elmo:1,botas:1,colar:1,anel:1,material:2}
// Item types are grouped visually; quantities remain untouched and are summed once.
export function prepararInventario(inventario={},itens={}){
 const rows=Object.entries(inventario||{}).filter(([,q])=>typeof q==='number'&&Number.isFinite(q)&&q>0).map(([id,q])=>({id,q,def:{...own(itens,id)}}))
 rows.sort((a,b)=>(priority[a.def.tipo]??3)-(priority[b.def.tipo]??3)||String(a.def.nome||a.id).localeCompare(String(b.def.nome||b.id),'pt-BR')||a.id.localeCompare(b.id))
 return {rows,total:rows.reduce((s,r)=>s+r.q,0),tipos:rows.length,pages:Math.max(1,Math.ceil(rows.length/PAGE_SIZE))}
}
const MATERIAL={dente_goblin:'fang',veneno_aranha:'venom',asa_morcego:'wing',carne_podre:'meat',presa_orc:'fang',pena_harpia:'feather',chifre_minotauro:'horn',erva_pantano:'herb',lanterna_maldita:'lantern',osso_ogro:'bone',filacterio:'pearl',garra_quimera:'claw',cristal_gelo:'ice_crystal',essencia_elite:'flame',alma_sombria:'spirit',gosma_sombria:'slime',nucleo_slime:'slime_core',presa_lobo:'fang',pelo_trevas:'fur',coracao_lobo:'heart',costela_antiga:'bone',cranio_runico:'skull',essencia_espectral:'spirit',lagrima_fantasma:'tear',fragmento_obsidiana:'obsidian',nucleo_golem:'gold_crystal',chifre_demonio:'horn',chama_infernal:'flame',selo_demoniaco:'crest',pergaminho_antigo:'scroll',runa_torre:'crystal_shard',coroa_quebrada:'crown',coracao_titan:'heart',estrela_caida:'star',pedra_bruta:'ore',osso_antigo:'bone',gema_rubi:'ruby',gema_safira:'tear',cristal_sombrio:'purple_crystal',diamante_negro:'black_gem',minerio_ferro:'ore',minerio_prata:'ore',ouro_bruto:'gold_ore',cristal_bruto:'ice_crystal',peixe_comum:'fish',peixe_dourado:'gold_fish',perola_negra:'pearl',bota_velha:'boots',erva_medicinal:'herb',cogumelo_sombrio:'mushroom',flor_lunar:'flower',raiz_ancestral:'root',fragmento_lua:'red_crystal',cartao_troca_classe:'ticket'}
export function familiaIcone(id,def={}){
 const base=String(id).replace(/^(raro|epico|lendario)_/,''); const k=(base+' '+(def.nome||'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const t=def.tipo
 if(MATERIAL[base])return MATERIAL[base]
 if(t==='consumivel'||/pocao|elixir/.test(k))return /mana/.test(k)?'potion_blue':/vida/.test(k)?'potion_red':'potion_gold'
 if(t==='arma'){
  if(/bumerangue/.test(k))return 'boomerang';if(/lanca/.test(k))return 'spear';if(/foice/.test(k))return 'scythe';if(/martelo/.test(k))return 'hammer';if(/machado/.test(k))return 'axe';if(/cajado|cetro|varinha/.test(k))return 'staff';if(/arco/.test(k))return 'bow';if(/adaga|presa/.test(k))return 'dagger';return 'sword'
 }
 if(t==='armadura')return /escudo/.test(k)?'shield':/manto|gibao|couro/.test(k)?'cloak':'armor'
 if(t==='elmo')return /coroa/.test(k)?'crown':'helmet'
 if(t==='botas')return 'boots'
 if(t==='colar')return /pantano|bruxa/.test(k)?'necklace_green':'necklace_red'
 if(t==='anel')return /safira|gelo|prata|espect/.test(k)?'ring_blue':'ring_red'
 for(const [re,icon] of [[/pergaminho|runa|mapa/,'scroll'],[/cartao|ticket/,'ticket'],[/cristal|gema|diamante/,'purple_crystal'],[/osso|costela/,'bone'],[/chifre/,'horn'],[/presa|dente/,'fang'],[/garra/,'claw'],[/coracao/,'heart'],[/erva|folha/,'herb'],[/flor/,'flower'],[/peixe/,'fish'],[/minerio|pedra/,'ore'],[/essencia|alma/,'spirit']])if(re.test(k))return icon
 return 'bag'
}
// Gear styles vary by material/theme. Rare editions use the matching base sprite and rarity border.
export function varianteIcone(id,def={}){
 const k=String(id).replace(/^(raro|epico|lendario)_/,'').toLowerCase()
 if(/setsq_s[1-8]_/.test(k))return ['green','silver','fire','purple','blue','ice','gold','dark'][Number(k.match(/setsq_s([1-8])_/)[1])-1]
 if(/set_lobo_|pelo_trevas|lobo_sombrio|couro|osso|gibao|ferrugem/.test(k))return 'bronze'
 if(/pantano|bruxa|venen|esmeralda/.test(k))return 'green'
 if(/obsid|sombr|vazio|void|trevas|abismo|noturn|eclipse|faminta/.test(k))return 'dark'
 if(/infernal|demon|carmes|carrasco|sanguin|cinza|dracon|vulcao|chama/.test(k))return 'fire'
 if(/gelo|gelido|safira|harpia|vento/.test(k))return 'ice'
 if(/espect|fantasm|lich|runic|arcano|torre|ceif/.test(k))return 'purple'
 if(/celest|castiel|titan|tirano|dourad|ouro/.test(k))return 'gold'
 if(/ferro|aco|prata|malha/.test(k))return 'silver'
 return 'normal'
}
const colors={raro:'#60adff',epico:'#c785ff',lendario:'#ffd66a'}
const cache=new Map()
async function loadAsset(loadImage,rel){if(cache.has(rel))return cache.get(rel);try{const im=await loadImage(await readFile(path.join(ROOT,rel)));cache.set(rel,im);return im}catch{return null}}
function text(x,s,cx,cy,size,color,max,{bold=true,serif=true,align='center',outline=false}={}){
 s=clean(s);x.textBaseline='middle';x.textAlign=align;let n=size;const set=()=>{x.font=(bold?'bold ':'')+n+'px '+(serif?'serif':'sans-serif')};set();while(n>12&&x.measureText(s).width>max){n--;set()}if(x.measureText(s).width>max){while(s.length>1&&x.measureText(s+'…').width>max)s=s.slice(0,-1);s+='…'}
 if(outline){x.strokeStyle='#100a0d';x.lineWidth=5;x.lineJoin='round';x.strokeText(s,cx,cy)}x.fillStyle=color;x.fillText(s,cx,cy)
}
function labels(x,name,cx,cy,max){
 const words=clean(name).split(/\s+/);let lines=[],cur='';x.font='bold 15px sans-serif';for(const w of words){const s=cur?cur+' '+w:w;if(cur&&x.measureText(s).width>max){lines.push(cur);cur=w}else cur=s}if(cur)lines.push(cur)
 lines.slice(0,2).forEach((line,i)=>text(x,line+(i===1&&lines.length>2?'…':''),cx,cy+i*16,15,'#fff0d5',max,{serif:false}))
}
function contain(x,img,a,b,w,h){const s=Math.min(w/img.width,h/img.height),dw=img.width*s,dh=img.height*s;x.drawImage(img,a+(w-dw)/2,b+(h-dh)/2,dw,dh)}
export async function desenharPagina(d,page,adapter){
 const {createCanvas,loadImage}=adapter||await import('@napi-rs/canvas');const c=createCanvas(W,H),x=c.getContext('2d');const bg=await loadAsset(loadImage,'ui/template.jpg');const frame=await loadAsset(loadImage,'ui/slot.png');if(!bg||!frame)throw Error('Assets do inventário ausentes; reinstale o pacote.');x.drawImage(bg,0,0,W,H)
 text(x,d.nome||'Aventureiro',320,269,57,'#fff5db',430,{align:'left',outline:true})
 text(x,'Inventário de '+(d.nome||'Aventureiro'),528,328,28,'#ffd87a',446,{outline:true})
 text(x,'Inventário · '+fmt(d.total)+' itens',469,578,39,'#ffd878',502,{outline:true})
 const rows=d.rows.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE)
 for(let i=0;i<rows.length;i++){
  const r=rows[i],a=XS[i%5],b=YS[Math.floor(i/5)],def=r.def||{};x.drawImage(frame,a,b,SW,SH)
  const base=r.id.replace(/^(raro|epico|lendario)_/,''); const family=familiaIcone(r.id,def),variant=varianteIcone(r.id,def)
  const exact=safe(r.id)?await loadAsset(loadImage,'itens/'+r.id+'.png'):null
  const custom=exact||((base!==r.id&&safe(base))?await loadAsset(loadImage,'itens/'+base+'.png'):null)
  const themed=variant!=='normal'?await loadAsset(loadImage,'icons/'+family+'_'+variant+'.png'):null
  const icon=custom||themed||await loadAsset(loadImage,'icons/'+family+'.png')||await loadAsset(loadImage,'icons/bag.png')
  if(icon)contain(x,icon,a+9,b+6,SW-18,105)
  // Quantity and real item name never come from the background artwork.
  x.fillStyle='#110b11e8';x.fillRect(a+8,b+112,SW-16,34)
  labels(x,def.nome||pretty(r.id),a+SW/2,b+121,SW-18)
  text(x,'×'+fmt(r.q),a+SW-12,b+99,29,'#fff8e9',SW-24,{align:'right',outline:true})
  const rarity=def.raridade||(/^(raro|epico|lendario)_/.exec(r.id)||[])[1];if(colors[rarity]){x.strokeStyle=colors[rarity];x.lineWidth=3;x.beginPath();x.moveTo(a+17,b+4);x.lineTo(a+SW-17,b+4);x.lineTo(a+SW-4,b+17);x.lineTo(a+SW-4,b+SH-17);x.lineTo(a+SW-17,b+SH-4);x.lineTo(a+17,b+SH-4);x.lineTo(a+4,b+SH-17);x.lineTo(a+4,b+17);x.closePath();x.stroke()}
 }
 if(!rows.length)text(x,'Mochila vazia',464,1054,39,'#f5ddaf',700,{outline:true})
 text(x,'Página '+page+'/'+d.pages,464,1521,32,'#ffe5a3',231,{outline:true})
 return c.toBuffer('image/jpeg',92)
}
export async function cmdInventarioVisual(ctx){
 const {cmdInventario,ITENS}=await import('./loja.js'),{buscarJogador}=await import('./banco.js');const j=buscarJogador(ctx.id)
 if(!j)return cmdInventario(ctx)
 try{
  const d={nome:clean(j.nome),...prepararInventario(j.inventario,ITENS)};const arg=(ctx.args||[])[0];let start=1,end=d.pages
  if(arg!==undefined){if(!/^\d+$/.test(String(arg))||Number(arg)<1||Number(arg)>d.pages)return 'Página inválida. Use !inv ou !inv 1 até !inv '+d.pages;start=end=Number(arg)}
  const first=await desenharPagina(d,start);const legenda=p=>'🎒 Inventário de '+d.nome+' • '+fmt(d.total)+' itens • Página '+p+'/'+d.pages
  // One buffer at a time; no duplicate images or hard-coded quantities.
  async function* paginas(){yield {imagem:first,legenda:legenda(start)};for(let p=start+1;p<=end;p++)yield {imagem:await desenharPagina(d,p),legenda:legenda(p)}}
  return {paginasInventario:paginas(),textoAlternativo:'Não consegui enviar todas as páginas do inventário. Use !inv número para pedir uma página específica ou !inventario para consultar a lista.'}
 }catch(e){console.log('[inventario visual] erro:',e?.message);return cmdInventario(ctx)}
}
