import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try {
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Bold.ttf'), 'Raj')
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Medium.ttf'), 'RajM')
} catch (e) { console.log('[status] fonte nao carregada', e.message) }

const W = 1000, H = 600
const PORT = 520
const X0 = 530, PW = 430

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
      catch (e) { console.log('[status] imagem invalida', f) }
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

export async function gerarCartaoStatus(d) {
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

  // fundo
  x.fillStyle = '#0b0714'
  x.fillRect(0, 0, W, H)
  const brilho = x.createRadialGradient(800, 100, 20, 800, 100, 560)
  brilho.addColorStop(0, cor)
  brilho.addColorStop(1, 'rgba(11,7,20,0)')
  x.globalAlpha = 0.22
  x.fillStyle = brilho
  x.fillRect(0, 0, W, H)
  x.globalAlpha = 1

  // riscos diagonais de fundo
  x.strokeStyle = cor
  x.lineWidth = 3
  x.globalAlpha = 0.08
  for (let i = 0; i < 7; i++) {
    x.beginPath()
    x.moveTo(500 + i * 85, H)
    x.lineTo(500 + i * 85 + 240, 0)
    x.stroke()
  }
  x.globalAlpha = 1

  // retrato
  const img = await retrato(d.retratoKey || d.classeKey)
  if (img) {
    const cw = Math.min(img.width, img.height * PORT / H)
    const ch = cw * H / PORT
    x.drawImage(img, (img.width - cw) / 2, (img.height - ch) / 2, cw, ch, 0, 0, PORT, H)
  } else {
    const g = x.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, cor)
    g.addColorStop(1, '#0b0714')
    x.globalAlpha = 0.35
    x.fillStyle = g
    x.fillRect(0, 0, PORT, H)
    x.globalAlpha = 0.5
    x.fillStyle = cor
    x.font = '300px Raj'
    x.textAlign = 'center'
    x.fillText(String(d.classeNome || '?').charAt(0).toUpperCase(), PORT / 2, 360)
    x.textAlign = 'left'
    x.globalAlpha = 1
  }
  // esmaecer o retrato na direita
  const f = x.createLinearGradient(370, 0, 570, 0)
  f.addColorStop(0, 'rgba(11,7,20,0)')
  f.addColorStop(1, 'rgba(11,7,20,1)')
  x.fillStyle = f
  x.fillRect(370, 0, 200, H)

  x.textAlign = 'left'

  // cabeçalho
  x.fillStyle = cor
  x.font = '18px Raj'
  x.fillText('S T A T U S', X0, 58)

  let tam = 58
  const nome = String(d.nome || '').toUpperCase()
  x.font = tam + 'px Raj'
  while (tam > 30 && x.measureText(nome).width > 330) { tam -= 4; x.font = tam + 'px Raj' }
  x.fillStyle = '#ffffff'
  x.fillText(nome, X0, 112)

  x.fillStyle = cor
  x.font = '28px RajM'
  x.fillText(ajustar(x, d.classeNome || '', 330), X0, 148)

  // círculo do nível
  x.shadowColor = cor
  x.shadowBlur = 18
  x.strokeStyle = cor
  x.lineWidth = 4
  x.beginPath(); x.arc(922, 88, 38, 0, Math.PI * 2); x.stroke()
  x.shadowBlur = 0
  caixa(884, 50, 76, 76, 38, 'rgba(28,20,51,0.9)')
  x.strokeStyle = cor
  x.lineWidth = 4
  x.beginPath(); x.arc(922, 88, 38, 0, Math.PI * 2); x.stroke()
  x.textAlign = 'center'
  x.fillStyle = '#a99cd0'
  x.font = '14px RajM'
  x.fillText('NÍVEL', 922, 74)
  x.fillStyle = '#ffffff'
  x.font = '36px Raj'
  x.fillText(String(d.nivel), 922, 108)
  x.textAlign = 'left'

  // barras
  const barra = (rot, atual, max, y, cor2, h, extra) => {
    x.textAlign = 'left'
    x.font = '22px RajM'
    x.fillStyle = '#c9bff0'
    x.fillText(rot + ' ' + atual + '/' + max, X0, y)
    if (extra) {
      x.textAlign = 'right'
      x.fillStyle = '#a99cd0'
      x.fillText(extra, X0 + PW, y)
      x.textAlign = 'left'
    }
    caixa(X0, y + 8, PW, h, h / 2, '#241a3d')
    const p = max > 0 ? Math.max(0, Math.min(1, atual / max)) : 0
    if (p > 0) {
      x.shadowColor = cor2
      x.shadowBlur = 12
      caixa(X0, y + 8, Math.max(h, PW * p), h, h / 2, cor2)
      x.shadowBlur = 0
    }
  }
  const pct = d.need > 0 ? Math.round(Math.min(1, d.xp / d.need) * 100) + '%' : ''
  barra('XP', d.xp, d.need, 196, cor, 12, pct)
  barra('Vida', d.hp, d.hpMax, 240, '#ff4d6d', 18)
  barra('Mana', d.mp, d.mpMax, 284, '#4d8aff', 18)

  // cartões de atributos
  const stats = [['Ataque', d.ataque, b.ataque], ['Defesa', d.defesa, b.defesa], ['Agilidade', d.agilidade, b.agilidade]]
  stats.forEach(([r, v, bn], i) => {
    const bx = X0 + i * 147
    const by = 332
    caixa(bx, by, 136, 86, 12, '#1c1433')
    x.strokeStyle = cor
    x.globalAlpha = 0.55
    x.lineWidth = 2
    x.beginPath(); x.roundRect(bx, by, 136, 86, 12); x.stroke()
    x.globalAlpha = 1
    x.textAlign = 'center'
    x.fillStyle = '#a99cd0'
    x.font = '18px RajM'
    x.fillText(r, bx + 68, by + 24)
    x.fillStyle = '#ffffff'
    x.font = '40px Raj'
    x.fillText(String(v), bx + 68, by + 64)
    if (bn > 0) {
      x.fillStyle = '#4ade80'
      x.font = '15px Raj'
      x.fillText('+' + bn + ' bônus', bx + 68, by + 80)
    }
  })

  // tempos
  x.textAlign = 'left'
  x.fillStyle = cor
  x.font = '16px Raj'
  x.fillText('T E M P O S', X0, 448)
  const tempos = (d.tempos || []).slice(0, 4)
  tempos.forEach(([rot, pronto, txt], i) => {
    const bx = X0 + (i % 2) * 221
    const by = 458 + Math.floor(i / 2) * 46
    caixa(bx, by, 209, 38, 10, '#1c1433')
    x.fillStyle = pronto ? '#4ade80' : '#f59e0b'
    x.beginPath(); x.arc(bx + 18, by + 19, 6, 0, Math.PI * 2); x.fill()
    x.textAlign = 'left'
    x.font = '20px RajM'
    x.fillStyle = '#c9bff0'
    x.fillText(rot, bx + 34, by + 26)
    x.textAlign = 'right'
    x.font = '20px Raj'
    x.fillStyle = pronto ? '#4ade80' : '#f5c26b'
    x.fillText(String(txt), bx + 197, by + 26)
  })

  // rodapé
  x.textAlign = 'left'
  x.fillStyle = '#ffd36b'
  x.font = '26px Raj'
  x.fillText('Ouro ' + d.ouro, X0, 580)
  x.textAlign = 'right'
  x.fillStyle = d.pontos > 0 ? cor : '#a99cd0'
  x.fillText('Pontos livres ' + d.pontos, X0 + PW, 580)
  x.textAlign = 'left'

  // moldura
  x.shadowColor = cor
  x.shadowBlur = 8
  x.strokeStyle = cor
  x.lineWidth = 3
  x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 20); x.stroke()
  x.shadowBlur = 0

  const buf = c.toBuffer('image/jpeg', 90)
  cache.set(key, { t: Date.now(), buf })
  if (cache.size > 40) cache.delete(cache.keys().next().value)
  return buf
}
