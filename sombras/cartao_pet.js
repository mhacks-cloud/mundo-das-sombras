import { readFile } from 'node:fs/promises'
import { PETS, MAX, bonusPet, custoTreino } from './pets.js'
const f=n=>Number(n).toLocaleString('pt-BR')
function rounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
export async function renderCartaoPet(j){
 const p=j.pet,d=p&&PETS[p.tipo];if(!d||!/^[a-z0-9_-]+$/.test(p.tipo))return null
 const {createCanvas,loadImage}=await import('@napi-rs/canvas');const im=await loadImage(await readFile(new URL('./assets_pets/'+p.tipo+'.jpg',import.meta.url)))
 const c=createCanvas(800,1000),x=c.getContext('2d');const gold='#e8c477',muted='#c3bdcc',line='#645238';x.fillStyle='#100e18';x.fillRect(0,0,800,1000);rounded(x,12,12,776,976,32);x.strokeStyle='#8b6c3b';x.lineWidth=2;x.stroke()
 function text(t,xx,yy,size,color=gold,bold=false,align='center',max=730){x.font=`${bold?'bold ':''}${size}px sans-serif`;x.textAlign=align;x.fillStyle=color;x.fillText(t,xx,yy,max)}
 text('MUNDO DAS SOMBRAS',400,76,43,gold,true);text('COMPANHEIRO ATIVO',400,118,26,muted)
 x.save();rounded(x,35,145,730,300,22);x.clip();const scale=Math.max(730/im.width,300/im.height);x.drawImage(im,35+(730-im.width*scale)/2,145+(300-im.height*scale)/2,im.width*scale,im.height*scale);x.restore()
 const rarity=d.nome.match(/\[([^\]]+)\]$/)?.[1];const name=d.nome.replace(/\s*\[[^\]]+\]$/,'');text(name,400,510,46,gold,true);if(rarity)text('✦ '+rarity.toUpperCase()+' ✦',400,557,28,rarity==='Raro'?'#83c7ff':'#d5a0fa',true);else text('PET EQUIPADO',400,557,24,muted)
 x.fillStyle=line;x.fillRect(40,591,720,1);text('Nível '+f(p.nivel)+' / '+f(MAX),42,643,34,'#ffffff',true,'left');text(p.nivel>=MAX?'MÁXIMO':Math.round(Math.max(0,Math.min(1,p.nivel/MAX))*100)+'%',758,643,26,muted,false,'right');rounded(x,40,665,720,19,9);x.fillStyle='#34303d';x.fill();const w=720*Math.max(0,Math.min(1,p.nivel/MAX));if(w>0){rounded(x,40,665,w,19,Math.min(9,w/2));x.fillStyle=gold;x.fill()}
 const b=bonusPet(j);[['ATQ','Ataque',b.atk],['DEF','Defesa',b.def],['AGI','Agilidade',b.agi]].forEach(([ico,label,v],i)=>{const xx=40+i*245;rounded(x,xx,716,230,181,18);x.strokeStyle='#373040';x.stroke();text(ico,xx+115,759,24,muted,true);text('+'+f(v),xx+115,821,46,gold,true);text(label,xx+115,865,25,muted)});text(p.nivel>=MAX?'Nível máximo alcançado':'Próximo treino: '+f(custoTreino(p.nivel))+' ouro',400,950,25,muted)
 return c.toBuffer('image/jpeg',92)
}
export function legendaPet(j,original){return original+'\n\n🐾 *Comandos*\n!pet meus — seus pets\n!pet trocar id — trocar ou comprar\n!pet adotar id — adotar'}
