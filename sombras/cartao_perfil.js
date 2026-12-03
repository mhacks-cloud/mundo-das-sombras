import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try {
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Bold.ttf'), 'Raj')
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Medium.ttf'), 'RajM')
} catch (e) { console.log('[cartao] fonte nao carregada', e.message) }

const W = 1000, H = 600, PX = 620, PW = 340
const COR = {
  guerreiro: '#e0524d', mago: '#4d8aff', assassino: '#8a5cff', arqueiro: '#3fbf7f',
  paladino: '#ffd36b', ceifador: '#8f8fb8', gladiador: '#ff8c3b', estigio: '#2fd6d6',
  laminasgemeas: '#ff4da6', sanguinario: '#d4183d', necromante: '#6bff9a', bardo: '#ffa8ec'
}
const imgs = new Map()
const cache = new Map()

async function retrato(chave) {
  if (imgs.has(chave)) return imgs.get(chave)
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const f = path.join(RAIZ, 'imagens', 'classes', chave + '.' + ext)
    if (fs.existsSync(f)) {
      try { const img = await loadImage(f); imgs.set(chave, img); return img } catch (e) { console.log('[cartao] imagem invalida', f) }
    }
  }
  return null
}

function ajustar(x, texto, max) {
  let t = String(texto)
  if (x.measureText(t).width <= max) return t
  while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

export async function gerarCartaoPerfil(d) {
  const key = JSON.stringify(d)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.t < 30000) return hit.buf
  const acento = COR[d.classeKey] || '#8a5cff'
  const c = createCanvas(W, H)
  const x = c.getContext('2d')
  x.fillStyle = '#0b0714'
  x.fillRect(0, 0, W, H)

  const img = await retrato(d.retratoKey || d.classeKey)
  if (img) {
    const lado = Math.min(img.width, img.height)
    x.drawImage(img, (img.width - lado) / 2, 0, lado, lado, 0, 0, 600, 600)
  } else {
    const g = x.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, acento)
    g.addColorStop(1, '#0b0714')
    x.globalAlpha = 0.35
    x.fillStyle = g
    x.fillRect(0, 0, 600, H)
    x.globalAlpha = 0.5
    x.fillStyle = acento
    x.font = '300px Raj'
    x.textAlign = 'center'
    x.fillText(String(d.classeNome || '?').charAt(0).toUpperCase(), 300, 360)
    x.textAlign = 'left'
    x.globalAlpha = 1
  }
  const f = x.createLinearGradient(430, 0, 600, 0)
  f.addColorStop(0, 'rgba(11,7,20,0)')
  f.addColorStop(1, 'rgba(11,7,20,1)')
  x.fillStyle = f
  x.fillRect(430, 0, 170, H)

  let tam = 64
  const nome = String(d.nome || '').toUpperCase()
  x.font = tam + 'px Raj'
  while (tam > 28 && x.measureText(nome).width > 225) { tam -= 4; x.font = tam + 'px Raj' }
  x.fillStyle = '#ffffff'
  x.fillText(nome, PX, 84)

  x.fillStyle = '#1c1433'
  x.beginPath(); x.roundRect(850, 40, 110, 56, 12); x.fill()
  x.strokeStyle = acento; x.lineWidth = 2
  x.beginPath(); x.roundRect(850, 40, 110, 56, 12); x.stroke()
  x.textAlign = 'center'
  x.fillStyle = '#a99cd0'; x.font = '14px RajM'; x.fillText('PODER', 905, 60)
  x.fillStyle = '#ffffff'; x.font = '26px Raj'; x.fillText(String(d.poder), 905, 86)
  x.textAlign = 'left'

  x.fillStyle = acento; x.font = '30px RajM'
  x.fillText(ajustar(x, d.classeNome + ' · Nível ' + d.nivel, PW), PX, 126)
  x.fillStyle = '#a99cd0'; x.font = '22px RajM'
  x.fillText(ajustar(x, d.titulo, PW), PX, 156)
  x.fillText(ajustar(x, d.guilda, PW), PX, 182)

  const barra = (rot, atual, max, y, cor) => {
    x.fillStyle = '#c9bff0'; x.font = '22px RajM'
    x.fillText(rot + ' ' + atual + '/' + max, PX, y)
    x.fillStyle = '#241a3d'
    x.beginPath(); x.roundRect(PX, y + 8, PW, 14, 7); x.fill()
    const p = max > 0 ? Math.max(0, Math.min(1, atual / max)) : 0
    if (p > 0) {
      x.fillStyle = cor
      x.beginPath(); x.roundRect(PX, y + 8, Math.max(14, PW * p), 14, 7); x.fill()
    }
  }
  barra('XP', d.xp, d.need, 222, acento)
  barra('Vida', d.hp, d.hpMax, 266, '#ff4d6d')
  barra('Mana', d.mp, d.mpMax, 310, '#4d8aff')

  const caixa = (bx, rot, val) => {
    x.fillStyle = '#1c1433'
    x.beginPath(); x.roundRect(bx, 348, 104, 60, 10); x.fill()
    x.textAlign = 'center'
    x.fillStyle = '#a99cd0'; x.font = '18px RajM'; x.fillText(rot, bx + 52, 370)
    x.fillStyle = '#ffffff'; x.font = '30px Raj'; x.fillText(String(val), bx + 52, 399)
    x.textAlign = 'left'
  }
  caixa(620, 'Ataque', d.ataque)
  caixa(738, 'Defesa', d.defesa)
  caixa(856, 'Agilidade', d.agilidade)

  x.font = '22px RajM'
  const linhas = [['Arma', d.arma], ['Armadura', d.armadura]]
  if (d.extras) linhas.push(['Extras', d.extras])
  linhas.forEach(([r, v], i) => {
    const y = 442 + i * 26
    x.font = '22px RajM'
    x.fillStyle = '#a99cd0'; x.fillText(r + ':', PX, y)
    const w = x.measureText(r + ': ').width
    x.fillStyle = '#ffffff'; x.fillText(ajustar(x, v, PW - w), PX + w, y)
  })

  x.font = '24px Raj'
  x.fillStyle = '#ffd36b'; x.fillText('Ouro ' + d.ouro, PX, 536)
  x.fillStyle = d.pontos > 0 ? acento : '#a99cd0'
  x.fillText('Pontos livres ' + d.pontos, PX + 180, 536)
  x.font = '22px RajM'; x.fillStyle = '#c9bff0'
  x.fillText('PvP ' + d.vit + 'V / ' + d.der + 'D', PX, 566)
  x.fillText('Sequência ' + d.seq + ' dia(s)', PX + 180, 566)

  x.strokeStyle = acento; x.lineWidth = 3
  x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 20); x.stroke()

  const buf = c.toBuffer('image/jpeg', 90)
  cache.set(key, { t: Date.now(), buf })
  if (cache.size > 40) cache.delete(cache.keys().next().value)
  return buf
}
