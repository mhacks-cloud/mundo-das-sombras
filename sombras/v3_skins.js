// MDS SKINS, BORDAS E VISUAL PERSONALIZADO do cartao !p
//  !skin [N|nome]            skins prontas (cada uma com efeito animado)       !skin efeito NOME|auto|nenhum
//  !borda [N|nome]           bordas prontas
//  !visual                   personaliza TUDO: cor, fundo, nome, barras, borda, efeito, frase, retrato e o que aparece
import { buscarJogador, salvar } from './banco.js'
import { ORDEM_CLASSES } from './config.js'

const L = '━━━━━━━━━━━━━━━━━━'
const EFEITOS = ['neve', 'brasas', 'gelo', 'vagalumes', 'brilho', 'vazio', 'aurora', 'nevoa', 'chuva']
const vip = (j) => j.vipAte > Date.now()
const estrelas = (j) => Number(j.renascer?.n) || 0
const natalAgora = () => { const d = new Date(Date.now() - 3 * 3600000), m = d.getUTCMonth() + 1; return m === 12 || (m === 1 && d.getUTCDate() <= 6) }
const molduraAtiva = (j) => j.moldura && !j.moldura.oculta
// id, nome, cor (null = cor da classe), fundo, efeito padrao, teste, dica
const SKINS = [
  ['padrao', 'Clássica', null, '#0b0912', null, () => true, 'Cor da sua classe'],
  ['sombra', 'Sombra', '#9a6bff', '#0b0912', 'nevoa', () => true, 'Livre · névoa sombria'],
  ['sangue', 'Sangue', '#e0334c', '#12070b', 'brasas', (j) => j.nivel >= 40, 'Nível 40 · brasas'],
  ['gelo', 'Gelo', '#4fd1ff', '#06101a', 'gelo', (j) => j.nivel >= 60, 'Nível 60 · cristais de gelo'],
  ['floresta', 'Floresta', '#3fbf7f', '#07120d', 'vagalumes', (j) => j.nivel >= 80, 'Nível 80 · vaga-lumes'],
  ['ouro', 'Ouro Real', '#ffd36b', '#130f06', 'brilho', (j) => vip(j), 'Ser VIP · brilhos dourados'],
  ['vazio', 'Vazio', '#c24dff', '#0f0516', 'vazio', (j) => estrelas(j) >= 1, '1 estrela do Renascer · energia do vazio'],
  ['aurora', 'Aurora', '#4dffd1', '#04130f', 'aurora', (j) => estrelas(j) >= 5, '5 estrelas do Renascer · aurora boreal'],
  ['natal', 'Natal', '#ff4d5a', '#13070a', 'neve', (j) => j.visual?.natalOk || natalAgora(), 'Só no Natal (fica seu se escolher) · neve caindo'],
  ['lendaria', 'Lendária', '#ffe08a', '#14100a', 'brilho', (j) => estrelas(j) >= 15, '15 estrelas do Renascer · brilhos'],
]
const BORDAS = [
  ['nenhuma', 'Nenhuma', null, 0, () => true, 'Padrão'],
  ['bronze', 'Bronze', ['#cd7f32', '#8a4f1a'], 0, (j) => j.nivel >= 30, 'Nível 30'],
  ['prata', 'Prata', ['#e6ebf5', '#8c97ad'], 0, (j) => j.nivel >= 60, 'Nível 60'],
  ['ouro', 'Ouro', ['#ffe08a', '#c8901f'], 6, (j) => j.nivel >= 100, 'Nível 100 · reflexo animado'],
  ['cristal', 'Cristal', ['#bff6ff', '#4fb4ff'], 8, (j) => estrelas(j) >= 3, '3 estrelas do Renascer · reflexo animado'],
  ['chamas', 'Chamas', ['#ffd24d', '#ff3d1f'], 10, (j) => estrelas(j) >= 8, '8 estrelas do Renascer · reflexo animado'],
  ['hardcore', 'Hardcore', ['#d9b3ff', '#ffd36b'], 8, (j) => !!j.moldura, 'Top 10 da Torre Hardcore · reflexo animado'],
]
const NIVEL_CUSTOM = 20
const NOMES_COR = { vermelho: '#e0334c', azul: '#4f8aff', verde: '#3fbf7f', roxo: '#9a6bff', rosa: '#ff4da6', laranja: '#ff8c3b', amarelo: '#ffd84d', ciano: '#4fd1ff', dourado: '#ffd36b', branco: '#f4f2fa', prata: '#c9d3e6', lilas: '#c9a4ff', turquesa: '#2fe0c8', bordo: '#a3162f' }
const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
const rgbDe = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
const hexDe = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const lum = (hex) => { const [r, g, b] = rgbDe(hex); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 }
export function lerCor(txt) {
  let t = semAcento(txt).replace(/^#/, ''); if (NOMES_COR[t]) return NOMES_COR[t]
  if (/^[0-9a-f]{3}$/.test(t)) t = t.split('').map((c) => c + c).join('')
  return /^[0-9a-f]{6}$/.test(t) ? '#' + t : null
}
const escurecer = (hex, max = 0.05) => { const l = lum(hex); if (l <= max) return hex; const f = max / l; const [r, g, b] = rgbDe(hex); return hexDe(r * f, g * f, b * f) }
const clarear = (hex, min = 0.22) => { const l = lum(hex); if (l >= min) return hex; const [r, g, b] = rgbDe(hex), k = (min - l) / (1 - l + 1e-6); return hexDe(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k) }
const achar = (lista, t) => { const n = semAcento(t); if (!n) return null; if (/^\d+$/.test(n)) return lista[Number(n) - 1] || null; return lista.find((x) => x[0] === n || semAcento(x[1]) === n) || null }

// tema entregue ao cartao e ao animador
export function temaDe(j) {
  try {
    const v = j.visual || {}, t = {}
    const custom = v.customOn && v.custom && (j.nivel || 0) >= NIVEL_CUSTOM
    let efeito = null
    if (custom) {
      const c = v.custom
      for (const k of ['cor', 'bg', 'nomeCor', 'vida', 'mana', 'xp', 'frase', 'retrato']) if (c[k]) t[k] = c[k]
      if (c.ocultar?.length) t.ocultar = c.ocultar
      if (c.borda) t.borda = { cores: c.borda, brilho: 8 }
    } else {
      const sk = SKINS.find((x) => x[0] === v.skin)
      if (sk && sk[0] !== 'padrao' && sk[5](j)) { if (sk[2]) t.cor = sk[2]; t.bg = sk[3]; efeito = sk[4] }
    }
    if (!t.borda) { const bo = BORDAS.find((x) => x[0] === v.borda); if (bo && bo[2] && bo[4](j) && !(bo[0] === 'hardcore' && !molduraAtiva(j))) t.borda = { cores: bo[2], brilho: bo[3] } }
    if (v.efeito && v.efeito !== 'auto') efeito = v.efeito === 'nenhum' ? null : (EFEITOS.includes(v.efeito) ? v.efeito : efeito)
    if (efeito) t.efeito = efeito
    return Object.keys(t).length ? t : null
  } catch { return null }
}
globalThis.__skinTema = temaDe

const marca = (j, v, a, ativo) => (a[Array.isArray(a) ? 5 : 4](j) ? (ativo ? '✅' : '🔓') : '🔒')
async function cmdSkin({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.visual ??= {}
  const a0 = semAcento(args?.[0])
  if (a0 === 'efeito' || a0 === 'efeitos') {
    const e = semAcento(args?.[1])
    if (!e) return `✨ *EFEITOS ANIMADOS*\n${L}\n${EFEITOS.map((x) => `• ${x}`).join('\n')}\n• nenhum (sem animação)\n• auto (o da skin)\n${L}\nEscolher: *!skin efeito neve*\nAtual: *${j.visual.efeito || 'auto'}*`
    if (e !== 'auto' && e !== 'nenhum' && !EFEITOS.includes(e)) return '⚠️ Efeito inválido. Veja a lista com *!skin efeito*'
    j.visual.efeito = e; await salvar(); return `✨ Efeito *${e}* ativado! Use *!p* para ver. _(precisa do ffmpeg no servidor para animar)_`
  }
  if (!args?.length) return `🎨 *SKINS DO !p*\n${L}\n` + SKINS.map((s, i) => `${i + 1}. ${s[5](j) ? (j.visual.skin === s[0] || (!j.visual.skin && s[0] === 'padrao') ? '✅' : '🔓') : '🔒'} *${s[1]}* — ${s[6]}`).join('\n') + `\n${L}\nEscolher: *!skin N* ou *!skin nome*\n✨ Efeitos: *!skin efeito* · 🖼️ Bordas: *!borda*\n🛠️ Personalizar tudo: *!visual* (nível ${NIVEL_CUSTOM}+)`
  const s = achar(SKINS, args.join(' ')); if (!s) return '⚠️ Skin não encontrada. Veja a lista com *!skin*'
  if (!s[5](j)) return `🔒 Skin *${s[1]}* bloqueada. Requisito: ${s[6]}.`
  j.visual.skin = s[0]; j.visual.customOn = false; if (s[0] === 'natal') j.visual.natalOk = true
  await salvar(); return `🎨 Skin *${s[1]}* ativada!${s[4] ? ' ✨ Efeito: ' + s[4] + '.' : ''} Use *!p* para ver.`
}
async function cmdBorda({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.visual ??= {}
  if (!args?.length) return `🖼️ *BORDAS DO !p*\n${L}\n` + BORDAS.map((b, i) => `${i + 1}. ${b[4](j) ? (j.visual.borda === b[0] || (!j.visual.borda && b[0] === 'nenhuma') ? '✅' : '🔓') : '🔒'} *${b[1]}* — ${b[5]}`).join('\n') + `\n${L}\nEscolher: *!borda N* ou *!borda nome*\nSkins: *!skin*`
  const b = achar(BORDAS, args.join(' ')); if (!b) return '⚠️ Borda não encontrada. Veja a lista com *!borda*'
  if (!b[4](j)) return `🔒 Borda *${b[1]}* bloqueada. Requisito: ${b[5]}.`
  j.visual.borda = b[0]; if (j.visual.custom) delete j.visual.custom.borda; await salvar(); return `🖼️ Borda *${b[1]}* ativada! Use *!p* para ver.`
}

const SECOES = { poder: 'poder de combate', equipamento: 'equipamento', rodape: 'ouro/pvp/sequência', estrelas: 'estrelas do Renascer', guilda: 'guilda', nivel: 'anel de nível/XP' }
function ajudaVisual(j) {
  const c = j.visual?.custom || {}
  return `🛠️ *VISUAL PERSONALIZADO* ${j.visual?.customOn ? '(ATIVO ✅)' : '(desligado)'}\n${L}\n` +
    `*!visual cor COR* — destaque ${c.cor || '(da classe)'}\n*!visual fundo COR* — fundo ${c.bg || '-'}\n*!visual nome COR* — cor do nome ${c.nomeCor || '-'}\n` +
    `*!visual vida COR* · *!visual mana COR* · *!visual xp COR*\n*!visual borda COR [COR2]* — moldura animada ${c.borda ? c.borda.join(' ') : '-'}\n` +
    `*!visual efeito NOME* — ${EFEITOS.join(', ')}, nenhum (atual: ${j.visual?.efeito || 'auto'})\n*!visual frase TEXTO* — sua frase no lugar da guilda ${c.frase ? '("' + c.frase + '")' : ''}\n` +
    `*!visual retrato CLASSE* — usa o retrato de outra classe ${c.retrato || ''}\n*!visual ocultar ${Object.keys(SECOES).join('|')}* · *!visual mostrar ...*\n` +
    `*!visual ativar* / *!visual desativar* · *!visual resetar*\n${L}\nCOR = nome (vermelho, azul, verde, roxo, rosa, laranja, amarelo, ciano, dourado, branco, prata, lilas, turquesa, bordo) ou código (#ff00aa).\nVeja o resultado com *!p*.`
}
async function cmdVisual({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  if ((j.nivel || 0) < NIVEL_CUSTOM) return `🔒 O visual personalizado libera no nível ${NIVEL_CUSTOM}. Enquanto isso use *!skin* e *!borda*.`
  j.visual ??= {}; const v = j.visual; v.custom ??= {}; const c = v.custom
  const sub = semAcento(args?.[0]), resto = (args || []).slice(1)
  const ok = async (m) => { v.customOn = true; await salvar(); return m + '\nUse *!p* para ver. (*!visual* mostra tudo que dá pra mexer)' }
  if (!sub) return ajudaVisual(j)
  if (sub === 'ativar' || sub === 'on') { v.customOn = true; await salvar(); return '🛠️ Visual personalizado ATIVADO. Use *!p*.' }
  if (sub === 'desativar' || sub === 'off') { v.customOn = false; await salvar(); return '🛠️ Visual personalizado desligado (volta a skin escolhida).' }
  if (sub === 'resetar' || sub === 'reset') { v.custom = {}; v.customOn = false; delete v.efeito; await salvar(); return '♻️ Visual personalizado apagado.' }
  const cor = (i = 0) => lerCor(resto[i])
  if (sub === 'cor' || sub === 'destaque') { const x = cor(); if (!x) return '⚠️ Cor inválida. Ex.: *!visual cor vermelho* ou *!visual cor #ff00aa*'; c.cor = clarear(x); return ok(`🎨 Cor de destaque: ${c.cor}`) }
  if (sub === 'fundo') { const x = cor(); if (!x) return '⚠️ Cor inválida.'; c.bg = escurecer(x); return ok(`🎨 Fundo: ${c.bg} _(fica sempre escuro pra dar pra ler)_`) }
  if (sub === 'nome') { const x = cor(); if (!x) return '⚠️ Cor inválida.'; c.nomeCor = clarear(x, 0.35); return ok(`🎨 Cor do nome: ${c.nomeCor}`) }
  if (sub === 'vida') { const x = cor(); if (!x) return '⚠️ Cor inválida.'; c.vida = clarear(x); return ok(`🎨 Barra de vida: ${c.vida}`) }
  if (sub === 'mana') { const x = cor(); if (!x) return '⚠️ Cor inválida.'; c.mana = clarear(x); return ok(`🎨 Barra de mana: ${c.mana}`) }
  if (sub === 'xp' || sub === 'anel') { const x = cor(); if (!x) return '⚠️ Cor inválida.'; c.xp = clarear(x); return ok(`🎨 Anel de XP: ${c.xp}`) }
  if (sub === 'borda') {
    if (semAcento(resto[0]) === 'nenhuma') { delete c.borda; await salvar(); return '🖼️ Borda personalizada removida.' }
    const a = cor(0); if (!a) return 'Use: *!visual borda COR [COR2]*'; const b = resto[1] ? cor(1) : null; if (resto[1] && !b) return '⚠️ Segunda cor inválida.'
    c.borda = [clarear(a), clarear(b || a)]; return ok(`🖼️ Borda personalizada: ${c.borda.join(' → ')} (com reflexo animado)`)
  }
  if (sub === 'efeito') {
    const e = semAcento(resto[0]); if (!e) return `✨ Efeitos: ${EFEITOS.join(', ')}, nenhum.\nEx.: *!visual efeito neve*`
    if (e !== 'nenhum' && e !== 'auto' && !EFEITOS.includes(e)) return `⚠️ Efeito inválido. Opções: ${EFEITOS.join(', ')}, nenhum.`
    v.efeito = e; return ok(`✨ Efeito: ${e}`)
  }
  if (sub === 'frase') {
    const t = resto.join(' ').replace(/[^\p{L}\p{N}\s.,!?'\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 28)
    if (!t) { delete c.frase; await salvar(); return '💬 Frase removida (volta a mostrar a guilda).' }
    c.frase = t; return ok(`💬 Frase: "${t}"`)
  }
  if (sub === 'retrato') {
    const k = semAcento(resto[0]); if (!k || k === 'padrao' || k === 'nenhum') { delete c.retrato; await salvar(); return '🖼️ Retrato da sua classe restaurado.' }
    if (!ORDEM_CLASSES.includes(k)) return `⚠️ Classe inválida. Opções: ${ORDEM_CLASSES.join(', ')}`
    c.retrato = k; return ok(`🖼️ Retrato: ${k}`)
  }
  if (sub === 'ocultar' || sub === 'mostrar') {
    const s = semAcento(resto[0]); if (!SECOES[s]) return `Use: *!visual ${sub} ${Object.keys(SECOES).join('|')}*`
    c.ocultar ??= []
    if (sub === 'ocultar' && !c.ocultar.includes(s)) c.ocultar.push(s)
    if (sub === 'mostrar') c.ocultar = c.ocultar.filter((x) => x !== s)
    return ok(`👁️ ${SECOES[s]}: ${sub === 'ocultar' ? 'escondido' : 'visível'}`)
  }
  return ajudaVisual(j)
}
export function instalarSkins(COMANDOS) {
  COMANDOS['!skin'] = cmdSkin; COMANDOS['!skins'] = cmdSkin; COMANDOS['!borda'] = cmdBorda; COMANDOS['!bordas'] = cmdBorda
  COMANDOS['!visual'] = cmdVisual; COMANDOS['!personalizar'] = cmdVisual
}
export const _t = { SKINS, BORDAS, temaDe, lerCor, escurecer, clarear, EFEITOS }
