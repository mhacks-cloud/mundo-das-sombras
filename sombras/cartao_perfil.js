// MDS PERFIL v2 - cartao do !p / !perfil (layout novo)
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try {
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Bold.ttf'), 'Raj')
  GlobalFonts.registerFromPath(path.join(RAIZ, 'fontes', 'Rajdhani-Medium.ttf'), 'RajM')
} catch (e) { console.log('[cartao] fonte nao carregada', e.message) }
const B = (px) => px + 'px Raj, sans-serif'
const M = (px) => px + 'px RajM, sans-serif'

const W = 1000, H = 600, RX = 452, RW = 520
const COR = {
  guerreiro: '#e0524d', mago: '#4d8aff', assassino: '#8a5cff', arqueiro: '#3fbf7f',
  paladino: '#ffd36b', ceifador: '#8f8fb8', gladiador: '#ff8c3b', estigio: '#2fd6d6',
  laminasgemeas: '#ff4da6', sanguinario: '#d4183d', necromante: '#6bff9a', bardo: '#ffa8ec'
}
const ROTULO = { arma: 'ARMA', armadura: 'ARMADURA', elmo: 'ELMO', colar: 'COLAR', botas: 'BOTAS', anel: 'ANEL' }
const imgs = new Map(), cache = new Map()

async function retrato(chave) {
  if (imgs.has(chave)) return imgs.get(chave)
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const f = path.join(RAIZ, 'imagens', 'classes', chave + '.' + ext)
    if (fs.existsSync(f)) {
      try { const img = await loadImage(f); imgs.set(chave, img); return img } catch { console.log('[cartao] imagem invalida', f) }
    }
  }
  return null
}

function ajustar(x, texto, max) {
  let t = String(texto ?? '')
  if (x.measureText(t).width <= max) return t
  while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }

// ---- icones vetoriais (a fonte do bot nao tem emoji) ----
function icone(x, tipo, cx, cy, r, cor) {
  x.save(); x.translate(cx, cy); x.strokeStyle = cor; x.fillStyle = cor; x.lineWidth = Math.max(1.6, r * 0.14); x.lineCap = 'round'; x.lineJoin = 'round'
  const u = r / 10
  const P = (pts, fechar, preencher) => { x.beginPath(); pts.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a * u, b * u)); if (fechar) x.closePath(); preencher ? x.fill() : x.stroke() }
  if (tipo === 'espada') { P([[-7, 7], [6, -6]]); P([[5, -9], [9, -9], [9, -5], [6, -6]], true, true); P([[-8, 2], [-2, 8]]); P([[-7, 7], [-9, 9]]) }
  else if (tipo === 'escudo') { P([[0, -9], [8, -6], [7, 2], [0, 9], [-7, 2], [-8, -6]], true, false); P([[0, -5], [0, 5]]) }
  else if (tipo === 'raio') { P([[3, -10], [-5, 1], [0, 1], [-3, 10], [6, -2], [1, -2]], true, true) }
  else if (tipo === 'coracao') { x.beginPath(); x.moveTo(0, 8 * u); x.bezierCurveTo(-12 * u, -1 * u, -7 * u, -9 * u, 0, -3 * u); x.bezierCurveTo(7 * u, -9 * u, 12 * u, -1 * u, 0, 8 * u); x.fill() }
  else if (tipo === 'gota') { x.beginPath(); x.moveTo(0, -9 * u); x.bezierCurveTo(10 * u, 2 * u, 7 * u, 9 * u, 0, 9 * u); x.bezierCurveTo(-7 * u, 9 * u, -10 * u, 2 * u, 0, -9 * u); x.fill() }
  else if (tipo === 'estrela') { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; x[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr) } x.closePath(); x.fill() }
  else if (tipo === 'moeda') { x.beginPath(); x.arc(0, 0, 9 * u, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 4.5 * u, 0, 7); x.stroke() }
  else if (tipo === 'ponto') { P([[0, -9], [8, 0], [0, 9], [-8, 0]], true, true) }
  else if (tipo === 'espadas') { P([[-8, 8], [7, -7]]); P([[8, 8], [-7, -7]]); P([[-9, -9], [-5, -9], [-5, -5]], false, false) }
  else if (tipo === 'chama') { x.beginPath(); x.moveTo(0, -10 * u); x.bezierCurveTo(9 * u, -1 * u, 9 * u, 9 * u, 0, 9 * u); x.bezierCurveTo(-9 * u, 9 * u, -8 * u, 1 * u, -3 * u, -3 * u); x.bezierCurveTo(-2 * u, 2 * u, 1 * u, 2 * u, 0, -10 * u); x.fill() }
  else if (tipo === 'elmo') { x.beginPath(); x.arc(0, 1 * u, 8 * u, Math.PI, 0); x.lineTo(8 * u, 9 * u); x.lineTo(-8 * u, 9 * u); x.closePath(); x.stroke(); P([[-8, 2], [8, 2]]) }
  else if (tipo === 'colar') { x.beginPath(); x.arc(0, -2 * u, 8 * u, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); P([[0, 6], [3, 9], [0, 12], [-3, 9]], true, true) }
  else if (tipo === 'botas') { P([[-4, -9], [3, -9], [3, 2], [9, 5], [9, 9], [-5, 9], [-5, 2]], true, false) }
  else if (tipo === 'anel') { x.beginPath(); x.arc(0, 3 * u, 6 * u, 0, 7); x.stroke(); P([[0, -8], [4, -4], [0, -1], [-4, -4]], true, true) }
  x.restore()
}
const ICONE_SLOT = { arma: 'espada', armadura: 'escudo', elmo: 'elmo', colar: 'colar', botas: 'botas', anel: 'anel' }

export async function gerarCartaoPerfil(d) {
  const key = JSON.stringify(d)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.t < 30000) return hit.buf
  const T = d.tema || {}
  const ac = T.cor || COR[d.classeKey] || '#8a5cff'
  const c = createCanvas(W, H), x = c.getContext('2d')
  const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r) }
  const oc = new Set(Array.isArray(T.ocultar) ? T.ocultar : [])
  const BG = T.bg || '#0b0912', MUT = '#8f89a6', TXT = '#f4f2fa'
  const RX2 = 450, RW2 = 525

  // fundo
  x.fillStyle = BG; x.fillRect(0, 0, W, H)
  // retrato ocupa a esquerda e se dissolve no fundo
  const PW_ = 560
  x.save(); x.beginPath(); x.rect(0, 0, PW_, H); x.clip()
  const img = await retrato(T.retrato || d.retratoKey || d.classeKey)
  if (img) {
    const k = Math.max(PW_ / img.width, H / img.height), w = img.width * k, h = img.height * k
    x.drawImage(img, (PW_ - w) / 2, (H - h) * 0.25, w, h)
  } else {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(ac, 0.55)); g.addColorStop(1, rgba(ac, 0.08))
    x.fillStyle = g; x.fillRect(0, 0, PW_, H)
    x.fillStyle = rgba(ac, 0.35); x.font = B(420); x.textAlign = 'center'; x.fillText(String(d.classeNome || '?').charAt(0).toUpperCase(), 250, 440); x.textAlign = 'left'
  }
  const fade = x.createLinearGradient(220, 0, PW_, 0); fade.addColorStop(0, rgba(BG, 0)); fade.addColorStop(0.75, rgba(BG, 0.94)); fade.addColorStop(1, BG)
  x.fillStyle = fade; x.fillRect(0, 0, PW_, H)
  const fb = x.createLinearGradient(0, H - 220, 0, H); fb.addColorStop(0, rgba(BG, 0)); fb.addColorStop(1, rgba(BG, 0.9))
  x.fillStyle = fb; x.fillRect(0, H - 220, PW_, 220)
  x.restore()
  // luz da classe
  const gl = x.createRadialGradient(950, 60, 10, 950, 60, 420); gl.addColorStop(0, rgba(ac, 0.2)); gl.addColorStop(1, rgba(ac, 0))
  x.fillStyle = gl; x.fillRect(0, 0, W, H)
  // numero do nivel gigante, translucido, atras dos dados
  x.fillStyle = rgba(ac, 0.045); x.font = B(330); x.textAlign = 'right'; x.fillText(String(d.nivel), W - 14, 470); x.textAlign = 'left'

  // classe e titulo no canto do retrato
  x.fillStyle = TXT; x.font = B(38); x.fillText(ajustar(x, String(d.classeNome || '').toUpperCase(), 380), 34, H - 66)
  x.fillStyle = ac; x.fillRect(34, H - 54, 40, 4)
  x.fillStyle = '#d3cee4'; x.font = M(20); x.fillText(ajustar(x, d.titulo, 380), 34, H - 28)

  // cabecalho: nome + anel de XP com o nivel
  let tam = 58; const nome = String(d.nome || '').toUpperCase(); x.font = B(tam)
  while (tam > 30 && x.measureText(nome).width > 380) { tam -= 4; x.font = B(tam) }
  x.fillStyle = T.nomeCor || TXT; x.fillText(nome, RX2, 74)
  if (d.vip) { try { const w = x.measureText(nome).width, cx = RX2 + w + 14, cy = 74 - tam * 0.62; if (w < 330) { x.fillStyle = '#f5c542'; x.beginPath(); x.moveTo(cx, cy + 26); x.lineTo(cx - 3, cy + 4); x.lineTo(cx + 9, cy + 15); x.lineTo(cx + 20, cy); x.lineTo(cx + 31, cy + 15); x.lineTo(cx + 43, cy + 4); x.lineTo(cx + 40, cy + 26); x.closePath(); x.fill() } } catch {} } // MDS vip
  const linha2 = T.frase || (oc.has('guilda') ? '' : d.guilda)
  x.fillStyle = MUT; x.font = M(20); x.fillText(ajustar(x, linha2, 240), RX2, 106)
  if (!oc.has('nivel')) {
  const rcx = 912, rcy = 78, rr0 = 50, pxp = d.need > 0 ? Math.max(0, Math.min(1, d.xp / d.need)) : 0
  x.lineWidth = 8; x.lineCap = 'round'
  x.strokeStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.arc(rcx, rcy, rr0, 0, Math.PI * 2); x.stroke()
  if (pxp > 0) { x.strokeStyle = T.xp || ac; x.beginPath(); x.arc(rcx, rcy, rr0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pxp); x.stroke() }
  x.textAlign = 'center'; x.fillStyle = MUT; x.font = M(13); x.fillText('NÍVEL', rcx, rcy - 14)
  x.fillStyle = TXT; x.font = B(String(d.nivel).length > 3 ? 32 : 40); x.fillText(String(d.nivel), rcx, rcy + 24)
  x.fillStyle = MUT; x.font = M(13); x.fillText(Math.floor(pxp * 100) + '% XP', rcx, rcy + 70)
  x.textAlign = 'left'
  }
  if (d.estrelas > 0 && !oc.has('estrelas')) { // MDS RENASCER estrelas
    const n = Math.min(15, d.estrelas), tier = Math.ceil(n / 5), no = n - (tier - 1) * 5, cor = ['#cd7f32', '#dfe6f5', '#ffd36b']
    for (let i = 0; i < 5; i++) {
      const t = i < no ? tier - 1 : tier - 2; if (t < 0) continue
      const cx = 790 - (4 - i) * 24, cy = 98, r = 10
      x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r2 = k % 2 ? r * 0.45 : r; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r2, cy + Math.sin(a) * r2) } x.closePath()
      if (t === 2) { x.fillStyle = cor[2]; x.fill() } else { x.lineWidth = 2; x.strokeStyle = cor[t]; x.stroke() }
    }
  }

  // poder
  if (!oc.has('poder')) {
    x.fillStyle = MUT; x.font = M(14); x.fillText('PODER DE COMBATE', RX2, 158)
  x.fillStyle = ac; x.font = B(40); x.fillText(ajustar(x, fmt(d.poder), 300), RX2 + 4, 196)
  }

  // vida e mana lado a lado
  const barra = (bx, bw, rot, atual, max, y, cor) => {
    x.fillStyle = MUT; x.font = M(14); x.fillText(rot, bx, y)
    x.textAlign = 'right'; x.fillStyle = TXT; x.font = B(18); x.fillText(fmt(atual) + ' / ' + fmt(max), bx + bw, y); x.textAlign = 'left'
    x.fillStyle = 'rgba(255,255,255,0.09)'; rr(bx, y + 8, bw, 9, 4.5); x.fill()
    const p = max > 0 ? Math.max(0, Math.min(1, atual / max)) : 0
    if (p > 0) { x.fillStyle = cor; rr(bx, y + 8, Math.max(9, bw * p), 9, 4.5); x.fill() }
  }
  barra(RX2, 255, 'VIDA', d.hp, d.hpMax, 238, T.vida || '#e5667c')
  barra(RX2 + 270, 255, 'MANA', d.mp, d.mpMax, 238, T.mana || '#6b9be0')

  // atributos
  x.fillStyle = 'rgba(255,255,255,0.09)'; x.fillRect(RX2, 276, RW2, 1)
  const attrs = [['ATAQUE', d.ataque], ['DEFESA', d.defesa], ['AGILIDADE', d.agilidade]], aw = RW2 / 3
  attrs.forEach(([r, v], i) => {
    const ax = RX2 + i * aw
    x.fillStyle = MUT; x.font = M(14); x.fillText(r, ax, 304)
    x.fillStyle = TXT; x.font = B(40); x.fillText(ajustar(x, fmt(v), aw - 16), ax, 342)
    x.fillStyle = rgba(ac, 0.8); x.fillRect(ax, 352, 26, 3)
  })

  // equipamento 3x2
  let slots = Array.isArray(d.slots) ? d.slots : null
  if (!slots) slots = [{ slot: 'arma', nome: d.arma !== 'nenhuma' ? d.arma : null }, { slot: 'armadura', nome: d.armadura !== 'nenhuma' ? d.armadura : null }]
  if (!oc.has('equipamento')) {
  const cw = (RW2 - 16) / 3
  slots.slice(0, 6).forEach((s, i) => {
    const col = i % 3, row = (i / 3) | 0, bx = RX2 + col * (cw + 8), by = 380 + row * 62, tem = !!s.nome
    x.fillStyle = tem ? 'rgba(255,255,255,0.065)' : 'rgba(255,255,255,0.025)'; rr(bx, by, cw, 54, 12); x.fill()
    if (tem) { x.fillStyle = ac; rr(bx, by + 12, 3, 30, 1.5); x.fill() }
    x.fillStyle = tem ? ac : '#4b4660'; x.font = M(12); x.fillText(ROTULO[s.slot] || String(s.slot).toUpperCase(), bx + 14, by + 20)
    x.fillStyle = tem ? TXT : '#5a5570'; x.font = M(17); x.fillText(ajustar(x, tem ? s.nome + (s.mais || '') : '—', cw - 24), bx + 14, by + 42)
  })
  }

  // rodape
  if (!oc.has('rodape')) {
  const tot = (d.vit || 0) + (d.der || 0), wr = tot ? Math.round((d.vit / tot) * 100) : 0
  const rod = [['OURO', fmt(d.ouro), '#e8c36a'], ['PONTOS', fmt(d.pontos), d.pontos > 0 ? ac : TXT], ['PVP', d.vit + 'V/' + d.der + 'D' + (tot ? ' ' + wr + '%' : ''), TXT], ['SEQUÊNCIA', d.seq + ' dia(s)', TXT]]
  const cws = [140, 110, 150, 125]; let ox = 0
  rod.forEach(([r, v, cor], i) => {
    x.fillStyle = MUT; x.font = M(13); x.fillText(r, RX2 + ox, 536)
    x.fillStyle = cor; x.font = B(24); x.fillText(ajustar(x, v, cws[i] - 8), RX2 + ox, 566)
    ox += cws[i]
  })
  }

  // borda escolhida (!borda) ou moldura do Hardcore
  if (T.borda) {
    const [c1, c2] = T.borda.cores, bg2 = x.createLinearGradient(0, 0, W, H); bg2.addColorStop(0, c1); bg2.addColorStop(0.5, c2); bg2.addColorStop(1, c1)
    x.save(); if (T.borda.brilho) { x.shadowColor = c1; x.shadowBlur = T.borda.brilho * 2 }
    x.lineWidth = 7; x.strokeStyle = bg2; rr(5, 5, W - 10, H - 10, 26); x.stroke(); x.restore()
    x.lineWidth = 1.5; x.strokeStyle = rgba(c1, 0.8); rr(14, 14, W - 28, H - 28, 20); x.stroke()
    x.fillStyle = c1
    for (const [cx, cy] of [[5, 5], [W - 5, 5], [5, H - 5], [W - 5, H - 5]]) { x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx + 12, cy); x.lineTo(cx, cy + 12); x.lineTo(cx - 12, cy); x.closePath(); x.fill() }
  }
  const buf = c.toBuffer('image/jpeg', 93)
  cache.set(key, { t: Date.now(), buf })
  if (cache.size > 40) cache.delete(cache.keys().next().value)
  return buf
}
