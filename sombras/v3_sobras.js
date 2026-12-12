// MDS VENDER SOBRAS v2 - vende o que voce NAO usa: equipamento fraco/de outra classe e materiais comuns.
// Nunca vende: equipado, lendario, mitico, exclusivo, forja, Berkas, Void, Corrompido, Gashapon, poções e materiais de aprimorar/forja/missao.
// !vendersobras  (ve)   !vendersobras confirmar   !vendersobras equip|materiais [confirmar]   !vendersobras guardar <item>   !vendersobras liberar <item>
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

// ===== AJUSTES =====
const PCT_EQUIP = 0.5     // quanto do preco o equipamento paga
const PCT_MAT = 0.6       // quanto do preco o material paga
// materiais que servem pra algo (aprimorar, forja, missoes dos NPCs, Void, corrompidos...) - NUNCA vendidos
const PROTEGIDOS = new Set([
  'pedra_bruta', 'gema_rubi', 'gema_safira', 'cristal_sombrio', 'fragmento_obsidiana', 'diamante_negro', 'estrela_caida',
  'essencia_corrompida', 'nucleo_corrompido', 'fragmento_void', 'coracao_void', 'poeira_gashapon', 'ficha_gashapon',
  'pergaminho_antigo', 'essencia_espectral', 'chama_infernal', 'chifre_demonio', 'runa_torre', 'nucleo_golem', 'selo_demoniaco',
  'coracao_titan', 'coroa_quebrada',
])
const TIPOS_EQUIP = ['arma', 'armadura', 'elmo', 'botas', 'colar', 'anel']
const RAR_PROIBIDAS = new Set(['lendario', 'mitico'])
const L = '━━━━━━━━━━━━━━'
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const base = (k) => k.replace(/^(raro|epico|lendario)_/, '')

function intocavel(it) {
  return !!(it.forja || it.exclusivo || it.corrompido || it.void || it.gashapon || RAR_PROIBIDAS.has(it.raridade) || /^(berkas|void|corr|gx)_/.test(it._k || ''))
}
function analisar(j) {
  j.inventario ??= {}; j.equip ??= {}
  const guardar = new Set(j.guardarSobras || [])
  const eq = [], mat = []
  for (const [k, qtd] of Object.entries(j.inventario)) {
    const it = ITENS[k]
    if (!it || !(qtd > 0) || !Number.isFinite(it.preco) || it.preco <= 0) continue
    if (guardar.has(k) || guardar.has(base(k))) continue
    if (intocavel({ ...it, _k: k })) continue
    if (TIPOS_EQUIP.includes(it.tipo)) {
      let motivo = null
      if (it.classe && it.classe !== j.classe && !(j.classe === 'necromante' && it.classe === 'mago')) motivo = `outra classe (${it.classeNome || it.classe})`
      else {
        const atual = j.equip[it.tipo] && ITENS[j.equip[it.tipo]]
        if (atual && (it.bonus || 0) <= (atual.bonus || 0)) motivo = 'pior que o equipado'
        else if (!atual && (j.nivel || 1) < (it.nivel || 1) - 0) motivo = null
      }
      if (motivo) eq.push({ k, it, qtd, ganho: Math.floor(it.preco * PCT_EQUIP) * qtd, motivo })
    } else if (it.tipo === 'material') {
      if (PROTEGIDOS.has(base(k))) continue
      mat.push({ k, it, qtd, ganho: Math.floor(it.preco * PCT_MAT) * qtd, motivo: 'material comum' })
    }
  }
  return { eq, mat }
}
const soma = (l) => l.reduce((a, x) => a + x.ganho, 0)
const linha = (x) => `${x.it.emoji} ${x.it.nome} x${x.qtd} → +${fmt(x.ganho)}${x.motivo && x.motivo !== 'material comum' ? ` _(${x.motivo})_` : ''}`

export async function cmdVenderSobras({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const a = (args || []).map(String), a0 = semAcento(a[0])
  j.guardarSobras ??= []
  if (a0 === 'guardar' || a0 === 'liberar') {
    const n = semAcento(a.slice(1).join(' ')); if (!n) return `Use: *!vendersobras ${a0} nome-do-item*`
    const k = Object.keys(ITENS).find((x) => semAcento(x) === n || semAcento(ITENS[x].nome) === n) || Object.keys(j.inventario || {}).find((x) => semAcento(ITENS[x]?.nome).includes(n))
    if (!k) return '⚠️ Não achei esse item.'
    if (a0 === 'guardar') { if (!j.guardarSobras.includes(k)) j.guardarSobras.push(k); await salvar(); return `🔒 *${ITENS[k].nome}* nunca mais entra na venda de sobras.` }
    j.guardarSobras = j.guardarSobras.filter((x) => x !== k); await salvar(); return `🔓 *${ITENS[k].nome}* pode ser vendido de novo.`
  }
  const confirmar = a.some((x) => semAcento(x) === 'confirmar')
  const modo = a.map(semAcento).find((x) => ['equip', 'equipamentos', 'equipamento', 'materiais', 'material', 'mats'].includes(x))
  const { eq, mat } = analisar(j)
  const pEq = !modo || modo.startsWith('equip'), pMat = !modo || modo.startsWith('mat')
  const listaEq = pEq ? eq : [], listaMat = pMat ? mat : []
  const total = soma(listaEq) + soma(listaMat)
  if (!listaEq.length && !listaMat.length) return `🎒 Nada para vender agora.\n_Nunca vendo: equipado, lendário/mítico, exclusivos, materiais de aprimorar/forja/missão, poções._`
  if (!confirmar) {
    let r = `🎒 *SOBRAS PARA VENDER*\n${L}\n`
    if (listaEq.length) r += `⚔️ *Equipamentos que você não usa* (${listaEq.length})\n${listaEq.slice(0, 20).map(linha).join('\n')}${listaEq.length > 20 ? `\n… e mais ${listaEq.length - 20}` : ''}\n`
    if (listaMat.length) r += `${listaEq.length ? '\n' : ''}🧪 *Materiais comuns* (${listaMat.length})\n${listaMat.slice(0, 20).map(linha).join('\n')}${listaMat.length > 20 ? `\n… e mais ${listaMat.length - 20}` : ''}\n`
    return r + `${L}\n💰 Total: *${fmt(total)}* ouro\nVender: *!vendersobras confirmar* (ou *equip confirmar* / *materiais confirmar*)\nPara proteger algo: *!vendersobras guardar nome*\n_Nunca vendo lendário, mítico, exclusivo, equipado nem materiais de aprimorar/forja/missão._`
  }
  for (const x of [...listaEq, ...listaMat]) delete j.inventario[x.k]
  j.ouro = (j.ouro || 0) + total
  await salvar()
  return `💰 *VENDA REALIZADA!*\n${L}\n⚔️ ${listaEq.length} equipamento(s) · 🧪 ${listaMat.length} material(is)\n+${fmt(total)} ouro (total ${fmt(j.ouro)})`
}
export function instalarSobras(COMANDOS) {
  COMANDOS['!vendersobras'] = cmdVenderSobras
  COMANDOS['!sobras'] = cmdVenderSobras
}
export const _t = { analisar }
