import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try {
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Bold.ttf'), 'Raj')
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Medium.ttf'), 'RajM')
} catch (e) { console.log('[status2] fonte nao carregada', e.message) }

const W = 1000, H = 600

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
      try { const img = await loadImage(f); imgs.set(chave, img); return img }
      catch (e) { console.log('[status2] imagem invalida', f) }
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

export async function gerarCartaoStatus2(d) {
  const key = JSON.stringify(d)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.t < 30000) return hit.buf

  const cor = COR[d.classeKey] || '#8a5cff'
  const b = d.bonus || {}
  const c = createCanvas(W, H)
  const x = c.getContext('2d')

  const caixa = (bx, by, bw, bh, r, fill) => {
    x.fillStyle = fill
    x.beginPath(); x.roundRect(bx, by, bw, bh, r); x.fill()
  }
  const vidro = (bx, by, bw, bh, r) => {
    caixa(bx, by, bw, bh, r, 'rgba(11,7,20,0.72)')
    x.strokeStyle = cor
    x.globalAlpha = 0.45
    x.lineWidth = 2
    x.beginPath(); x.roundRect(bx, by, bw, bh, r); x.stroke()
    x.globalAlpha = 1
  }

  // fundo: imagem ocupando tudo
  x.fillStyle = '#0b0714'
  x.fillRect(0, 0, W, H)
  const img = await retrato(d.retratoKey || d.classeKey)
  if (img) {
    const s = Math.max(W / img.width, H / img.height)
    const dw = img.width * s
    const dh = img.height * s
    x.drawImage(img, (W - dw) / 2, -(dh - H) * 0.15, dw, dh)
  } else {
    const g = x.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, cor)
    g.addColorStop(1, '#0b0714')
    x.globalAlpha = 0.45
    x.fillStyle = g
    x.fillRect(0, 0, W, H)
    x.globalAlpha = 0.25
    x.fillStyle = cor
    x.font = '420px Raj'
    x.textAlign = 'center'
    x.fillText(String(d.classeNome || '?').charAt(0).toUpperCase(), 330, 440)
    x.textAlign = 'left'
    x.globalAlpha = 1
  }

  // escurecer para dar leitura
  const gv = x.createLinearGradient(0, 0, 0, H)
  gv.addColorStop(0, 'rgba(11,7,20,0.55)')
  gv.addColorStop(0.35, 'rgba(11,7,20,0)')
  gv.addColorStop(1, 'rgba(11,7,20,0.9)')
  x.fillStyle = gv
  x.fillRect(0, 0, W, H)
  const gh = x.createLinearGradient(560, 0, W, 0)
  gh.addColorStop(0, 'rgba(11,7,20,0)')
  gh.addColorStop(1, 'rgba(11,7,20,0.8)')
  x.fillStyle = gh
  x.fillRect(560, 0, W - 560, H)

  x.textAlign = 'left'

  // topo esquerdo: nome, classe, nível
  x.fillStyle = cor
  x.font = '18px Raj'
  x.fillText('S T A T U S', 42, 52)
  let tam = 66
  const nome = String(d.nome || '').toUpperCase()
  x.font = tam + 'px Raj'
  while (tam > 30 && x.measureText(nome).width > 520) { tam -= 4; x.font = tam + 'px Raj' }
  x.shadowColor = 'rgba(0,0,0,0.8)'
  x.shadowBlur = 12
  x.fillStyle = '#ffffff'
  x.fillText(nome, 40, 116)
  x.shadowBlur = 0
  x.fillStyle = cor
  x.font = '30px RajM'
  x.fillText(ajustar(x, d.classeNome || '', 520), 42, 152)

  x.font = '20px Raj'
  const txtNivel = 'NÍVEL ' + d.nivel
  const wn = x.measureText(txtNivel).width + 28
  x.shadowColor = cor
  x.shadowBlur = 14
  caixa(42, 168, wn, 34, 17, cor)
  x.shadowBlur = 0
  x.fillStyle = '#0b0714'
  x.fillText(txtNivel, 56, 191)

  // painel direito
  vidro(650, 30, 320, 540, 18)
  x.fillStyle = cor
  x.font = '16px Raj'
  x.fillText('A T R I B U T O S', 672, 62)
  const stats = [['Ataque', d.ataque, b.ataque], ['Defesa', d.defesa, b.defesa], ['Agilidade', d.agilidade, b.agilidade]]
  const maxS = Math.max(1, d.ataque, d.defesa, d.agilidade)
  stats.forEach(([r, v, bn], i) => {
    const y = 84 + i * 72
    x.textAlign = 'left'
    x.fillStyle = '#c9bff0'
    x.font = '22px RajM'
    x.fillText(r, 672, y + 26)
    if (bn > 0) {
      const wr = x.measureText(r).width
      x.fillStyle = '#4ade80'
      x.font = '16px Raj'
      x.fillText('+' + bn, 672 + wr + 8, y + 26)
    }
    x.textAlign = 'right'
    x.fillStyle = '#ffffff'
    x.font = '38px Raj'
    x.fillText(String(v), 948, y + 34)
    x.textAlign = 'left'
    caixa(672, y + 44, 276, 8, 4, '#241a3d')
    x.shadowColor = cor
    x.shadowBlur = 8
    caixa(672, y + 44, Math.max(8, 276 * (v / maxS)), 8, 4, cor)
    x.shadowBlur = 0
  })

  x.fillStyle = cor
  x.font = '16px Raj'
  x.fillText('T E M P O S', 672, 326)
  const tempos = (d.tempos || []).slice(0, 4)
  tempos.forEach(([rot, pronto, txt], i) => {
    const by = 338 + i * 46
    caixa(670, by, 280, 38, 10, 'rgba(28,20,51,0.9)')
    x.fillStyle = pronto ? '#4ade80' : '#f59e0b'
    x.beginPath(); x.arc(690, by + 19, 6, 0, Math.PI * 2); x.fill()
    x.textAlign = 'left'
    x.font = '20px RajM'
    x.fillStyle = '#c9bff0'
    x.fillText(rot, 706, by + 26)
    x.textAlign = 'right'
    x.font = '20px Raj'
    x.fillStyle = pronto ? '#4ade80' : '#f5c26b'
    x.fillText(String(txt), 938, by + 26)
  })
  x.textAlign = 'left'
  x.fillStyle = '#ffd36b'
  x.font = '22px Raj'
  x.fillText('Ouro ' + d.ouro, 672, 554)
  x.textAlign = 'right'
  x.fillStyle = d.pontos > 0 ? cor : '#a99cd0'
  x.fillText('Pontos ' + d.pontos, 948, 554)
  x.textAlign = 'left'

  // faixa de barras embaixo
  vidro(30, 420, 590, 150, 18)
  const barra = (rot, atual, max, y, cor2, extra) => {
    x.textAlign = 'left'
    x.font = '22px RajM'
    x.fillStyle = '#c9bff0'
    x.fillText(rot + ' ' + atual + '/' + max, 52, y)
    if (extra) {
      x.textAlign = 'right'
      x.fillStyle = '#a99cd0'
      x.fillText(extra, 598, y)
      x.textAlign = 'left'
    }
    caixa(52, y + 8, 546, 14, 7, '#241a3d')
    const p = max > 0 ? Math.max(0, Math.min(1, atual / max)) : 0
    if (p > 0) {
      x.shadowColor = cor2
      x.shadowBlur = 12
      caixa(52, y + 8, Math.max(14, 546 * p), 14, 7, cor2)
      x.shadowBlur = 0
    }
  }
  barra('Vida', d.hp, d.hpMax, 452, '#ff4d6d')
  barra('Mana', d.mp, d.mpMax, 498, '#4d8aff')
  const pct = d.need > 0 ? Math.round(Math.min(1, d.xp / d.need) * 100) + '%' : ''
  barra('XP', d.xp, d.need, 544, cor, pct)

  // moldura
  x.shadowColor = cor
  x.shadowBlur = 10
  x.strokeStyle = cor
  x.lineWidth = 3
  x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 20); x.stroke()
  x.shadowBlur = 0

  const buf = c.toBuffer('image/jpeg', 90)
  cache.set(key, { t: Date.now(), buf })
  if (cache.size > 40) cache.delete(cache.keys().next().value)
  return buf
}
