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

const COR = {
  guerreiro: '#e0524d', mago: '#4d8aff', assassino: '#8a5cff', arqueiro: '#3fbf7f',
  paladino: '#ffd36b', ceifador: '#8f8fb8', gladiador: '#ff8c3b', estigio: '#2fd6d6',
  laminasgemeas: '#ff4da6', sanguinario: '#d4183d', necromante: '#6bff9a', bardo: '#ffa8ec'
}

function ajustar(x, texto, max) {
  let t = String(texto)
  if (x.measureText(t).width <= max) return t
  while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

function desenhar(x, ret, cen, d) {
  const cor = COR[d.classeKey] || '#8a5cff'
  const b = d.bonus || {}

  const caixa = (bx, by, bw, bh, r, fill) => {
    x.fillStyle = fill
    x.beginPath(); x.roundRect(bx, by, bw, bh, r); x.fill()
  }
  const sombra = (blur) => { x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = blur }
  const semSombra = () => { x.shadowBlur = 0; x.shadowColor = 'rgba(0,0,0,0)' }

  // ---------- fundo: cenário ----------
  x.fillStyle = '#0b0714'
  x.fillRect(0, 0, W, H)
  if (cen) {
    const s = Math.max(W / cen.width, H / cen.height)
    const dw = cen.width * s
    const dh = cen.height * s
    x.drawImage(cen, (W - dw) / 2, -(dh - H) * 0.4, dw, dh)
  } else {
    const g = x.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, cor)
    g.addColorStop(1, '#0b0714')
    x.globalAlpha = 0.45
    x.fillStyle = g
    x.fillRect(0, 0, W, H)
    x.globalAlpha = 1
  }
  // escurece mais à direita (onde fica a lista) e embaixo
  const gh = x.createLinearGradient(0, 0, W, 0)
  gh.addColorStop(0, 'rgba(11,7,20,0.25)')
  gh.addColorStop(1, 'rgba(11,7,20,0.65)')
  x.fillStyle = gh
  x.fillRect(0, 0, W, H)
  const gv = x.createLinearGradient(0, 0, 0, H)
  gv.addColorStop(0, 'rgba(11,7,20,0.25)')
  gv.addColorStop(1, 'rgba(11,7,20,0.55)')
  x.fillStyle = gv
  x.fillRect(0, 0, W, H)

  // ---------- coluna esquerda: medalhão com o retrato ----------
  const mx = 240, my = 185, mr = 104
  x.save()
  x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.clip()
  if (ret) {
    const lado = Math.min(ret.width, ret.height) * 0.62
    x.drawImage(ret, (ret.width - lado) / 2, ret.height * 0.04, lado, lado, mx - mr, my - mr, mr * 2, mr * 2)
  } else {
    const g = x.createLinearGradient(0, my - mr, 0, my + mr)
    g.addColorStop(0, cor)
    g.addColorStop(1, '#0b0714')
    x.fillStyle = g
    x.fillRect(mx - mr, my - mr, mr * 2, mr * 2)
    x.fillStyle = 'rgba(255,255,255,0.6)'
    x.font = '120px Raj'
    x.textAlign = 'center'
    x.fillText(String(d.classeNome || '?').charAt(0).toUpperCase(), mx, my + 42)
  }
  x.restore()
  x.shadowColor = cor
  x.shadowBlur = 20
  x.strokeStyle = cor
  x.lineWidth = 6
  x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.stroke()
  semSombra()
  x.strokeStyle = 'rgba(255,255,255,0.28)'
  x.lineWidth = 1.5
  x.beginPath(); x.arc(mx, my, mr - 7, 0, Math.PI * 2); x.stroke()

  // selo de nível
  const lx = mx + 76, ly = my + 76
  caixa(lx - 31, ly - 31, 62, 62, 31, 'rgba(11,7,20,0.92)')
  x.strokeStyle = cor
  x.lineWidth = 4
  x.beginPath(); x.arc(lx, ly, 31, 0, Math.PI * 2); x.stroke()
  x.textAlign = 'center'
  x.fillStyle = '#a99cd0'
  x.font = '12px RajM'
  x.fillText('NV', lx, ly - 8)
  x.fillStyle = '#ffffff'
  x.font = '28px Raj'
  x.fillText(String(d.nivel), lx, ly + 20)

  // nome e classe
  let tam = 58
  const nome = String(d.nome || '').toUpperCase()
  x.font = tam + 'px Raj'
  while (tam > 30 && x.measureText(nome).width > 390) { tam -= 4; x.font = tam + 'px Raj' }
  sombra(10)
  x.fillStyle = '#ffffff'
  x.fillText(nome, mx, 356)
  x.fillStyle = cor
  x.font = '30px RajM'
  x.fillText(ajustar(x, d.classeNome || '', 390), mx, 396)
  semSombra()

  // placas de ouro e pontos
  const placa = (px, rot, valor, cv) => {
    caixa(px, 470, 192, 80, 14, 'rgba(11,7,20,0.8)')
    x.strokeStyle = cor
    x.globalAlpha = 0.55
    x.lineWidth = 2
    x.beginPath(); x.roundRect(px, 470, 192, 80, 14); x.stroke()
    x.globalAlpha = 1
    x.textAlign = 'center'
    x.fillStyle = '#a99cd0'
    x.font = '16px RajM'
    x.fillText(rot, px + 96, 497)
    x.fillStyle = cv
    x.font = '36px Raj'
    x.fillText(String(valor), px + 96, 536)
  }
  placa(40, 'OURO', d.ouro, '#ffd36b')
  placa(248, 'PONTOS LIVRES', d.pontos, d.pontos > 0 ? cor : '#a99cd0')

  // ---------- painel direito: lista ----------
  const PX = 490, PY = 30, PWD = 480, PH = 540
  caixa(PX, PY, PWD, PH, 18, 'rgba(11,7,20,0.8)')
  x.strokeStyle = cor
  x.globalAlpha = 0.5
  x.lineWidth = 2
  x.beginPath(); x.roundRect(PX, PY, PWD, PH, 18); x.stroke()
  x.globalAlpha = 1

  const LX = PX + 24, LW = PWD - 48, RX = LX + LW
  x.textAlign = 'left'
  x.fillStyle = cor
  x.font = '18px Raj'
  x.fillText('S T A T U S', LX, 62)
  const dv = x.createLinearGradient(LX, 0, RX, 0)
  dv.addColorStop(0, cor)
  dv.addColorStop(1, 'rgba(0,0,0,0)')
  x.strokeStyle = dv
  x.lineWidth = 2
  x.beginPath(); x.moveTo(LX, 74); x.lineTo(RX, 74); x.stroke()

  // barras
  const barra = (rot, atual, max, y, cor2, h, extra) => {
    x.textAlign = 'left'
    x.font = '21px RajM'
    x.fillStyle = '#c9bff0'
    x.fillText(rot + ' ' + atual + '/' + max, LX, y)
    if (extra) {
      x.textAlign = 'right'
      x.fillStyle = '#a99cd0'
      x.fillText(extra, RX, y)
      x.textAlign = 'left'
    }
    caixa(LX, y + 8, LW, h, h / 2, '#241a3d')
    const p = max > 0 ? Math.max(0, Math.min(1, atual / max)) : 0
    if (p > 0) {
      x.shadowColor = cor2
      x.shadowBlur = 10
      caixa(LX, y + 8, Math.max(h, LW * p), h, h / 2, cor2)
      x.shadowBlur = 0
    }
  }
  const pct = d.need > 0 ? Math.round(Math.min(1, d.xp / d.need) * 100) + '%' : ''
  barra('XP', d.xp, d.need, 106, cor, 12, pct)
  barra('Vida', d.hp, d.hpMax, 156, '#ff4d6d', 16)
  barra('Mana', d.mp, d.mpMax, 206, '#4d8aff', 16)

  // lista de atributos
  x.textAlign = 'left'
  x.fillStyle = cor
  x.font = '16px Raj'
  x.fillText('A T R I B U T O S', LX, 252)
  const attrs = [['Ataque', d.ataque, b.ataque], ['Defesa', d.defesa, b.defesa], ['Agilidade', d.agilidade, b.agilidade]]
  attrs.forEach(([r, v, bn], i) => {
    const y = 262 + i * 40
    caixa(LX, y, LW, 34, 8, 'rgba(255,255,255,0.06)')
    x.textAlign = 'left'
    x.font = '21px RajM'
    x.fillStyle = '#c9bff0'
    x.fillText(r, LX + 14, y + 24)
    x.textAlign = 'right'
    x.font = '25px Raj'
    x.fillStyle = '#ffffff'
    x.fillText(String(v), RX - 14, y + 26)
    if (bn > 0) {
      const wv = x.measureText(String(v)).width
      x.font = '17px Raj'
      x.fillStyle = '#4ade80'
      x.fillText('+' + bn, RX - 14 - wv - 10, y + 25)
    }
  })

  // lista de tempos
  x.textAlign = 'left'
  x.fillStyle = cor
  x.font = '16px Raj'
  x.fillText('T E M P O S', LX, 398)
  const tempos = (d.tempos || []).slice(0, 4)
  tempos.forEach(([rot, pronto, txt], i) => {
    const y = 408 + i * 39
    caixa(LX, y, LW, 34, 8, 'rgba(255,255,255,0.06)')
    x.fillStyle = pronto ? '#4ade80' : '#f59e0b'
    x.beginPath(); x.arc(LX + 20, y + 17, 6, 0, Math.PI * 2); x.fill()
    x.textAlign = 'left'
    x.font = '21px RajM'
    x.fillStyle = '#c9bff0'
    x.fillText(rot, LX + 40, y + 24)
    x.textAlign = 'right'
    x.font = '22px Raj'
    x.fillStyle = pronto ? '#4ade80' : '#f5c26b'
    x.fillText(String(txt), RX - 14, y + 25)
  })

  // moldura
  x.textAlign = 'left'
  x.shadowColor = cor
  x.shadowBlur = 8
  x.strokeStyle = cor
  x.lineWidth = 3
  x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 20); x.stroke()
  x.shadowBlur = 0
}

const imgs = new Map()
const cache = new Map()

async function achar(pasta, chave) {
  const id = pasta + '/' + chave
  if (imgs.has(id)) return imgs.get(id)
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const f = path.join(RAIZ, 'imagens', pasta, chave + '.' + ext)
    if (fs.existsSync(f)) {
      try { const img = await loadImage(f); imgs.set(id, img); return img }
      catch (e) { console.log('[status] imagem invalida', f) }
    }
  }
  return null
}

export async function gerarCartaoStatusCenario(d) {
  const key = JSON.stringify(d)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.t < 30000) return hit.buf
  const ret = await achar('classes', d.retratoKey || d.classeKey)
  const cen = await achar('cenarios', d.classeKey)
  const c = createCanvas(W, H)
  desenhar(c.getContext('2d'), ret, cen, d)
  const buf = c.toBuffer('image/jpeg', 90)
  cache.set(key, { t: Date.now(), buf })
  if (cache.size > 40) cache.delete(cache.keys().next().value)
  return buf
}
