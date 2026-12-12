import { buscarJogador, todosJogadores } from './banco.js'
import { NOME_JOGO, CLASSES, ORDEM_CLASSES, TREINO, xpParaProximoNivel } from './config.js'
import { calcularPoder, posicaoPoder, fmt, infoArma } from './poder.js'
import { bonusSkill, infoEvolucao } from './skills.js'
import { chanceCritico } from './batalha.js'

const L = '━━━━━━━━━━━━━━━━━━━━'
const TOPO = `╔══════════════════╗\n   ⚔️ *${NOME_JOGO}* ⚔️\n╚══════════════════╝\n`

function barra(a, m, t = 10) {
  const c = Math.max(0, Math.min(t, Math.round((a / m) * t)))
  return '█'.repeat(c) + '░'.repeat(t - c)
}

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const m = Math.floor(t / 60)
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function pronto(ultimo, intervalo) {
  const f = (ultimo || 0) + intervalo - Date.now()
  return f > 0 ? `⏳ ${tempo(f)}` : '✅ pronto'
}

function semPersonagem() {
  return `${TOPO}\n⚠️ Você ainda não tem personagem.\nCrie o seu com: *!criar SeuNome*`
}

function listaComandos() {
  const sec = (t, arr) => "*" + t + "*\n" + arr.map((l, i) => (i === arr.length - 1 ? "┗ " : "┣ ") + l).join("\n")
  return [
    sec("👤 PERSONAGEM", ["*!criar* Nome", "*!perfil* (ou *!p*)", "*!status*", "*!classes* — lista as 12 classes", "*!classe* N — escolher classe", "*!trocarclasse* N — usa o Cartão de Troca", "*!ranking* (ou *!top*)"]),
    sec("📈 EVOLUÇÃO", ["*!treinar* (30 min)", "*!distribuir* atributo N", "*!daily*", "*!missoes*", "*!evoluir*", "*!pet*", "*!conquistas*", "*!titulo*", "*!relampago*"]),
    sec("⚔️ COMBATE", ["*!cacar* (2 min)", "*!dungeon* N (1h)", "*!descansar* (10 min)", "*!bestiario* — monstros descobertos", "*!drops* — o que cada monstro dropa", "*!skill* — habilidades", "*!torre* · *!torretop*"]),
    sec("👹 CHEFES E EVENTOS", ["*!boss* — ver o chefe", "*!atacar*", "*!mundial* · *!am*", "*!evento*", "_Berkas aparece sábado e domingo_"]),
    sec("🥊 PVP", ["*!duelar* Nome", "*!aceitar* · *!recusar*", "*!arena*"]),
    sec("🎒 ITENS E LOJA", ["*!loja*", "*!comprar* id", "*!inv* — inventário", "*!equipar* id · *!desequipar* arma/armadura", "*!usar* id", "*!vender* nome [qtd] · *!vender materiais*"]),
    sec("⛏️ COLETA", ["*!ferramentas* — melhorar picareta, vara e foice", "*!afk* — farm automático", "*!minerar*", "*!pescar*", "*!colher*"]),
    sec("🏰 GUILDA", ["*!guilda* (criar, entrar, doar...)", "*!guildas*"]),
    sec("👑 ADMIN (só admins)", ["*!admin*", "*!spawn berkas*"])
  ].join("\n\n")
}

export async function cmdRpgBonito({ id }) {
  const j = buscarJogador(id)
  let meio = `Você ainda não tem personagem.\nUse *!criar SeuNome* para começar!\n${L}\n`
  if (j) {
    const c = CLASSES[j.classe]
    const need = xpParaProximoNivel(j.nivel)
    meio =
      `👤 *${j.nome}*${globalThis.__renEstrelas && globalThis.__renEstrelas(j) ? ' ' + globalThis.__renEstrelas(j) : ''} | ${c.emoji} ${c.nome}\n` +
      `⭐ Nível ${j.nivel}  ✨ ${j.xp}/${need}\n[${barra(j.xp, need)}]\n` +
      `❤️ ${j.hp}/${j.hpMax}  🔵 ${j.mp}/${j.mpMax}  💰 ${j.ouro}\n` +
      (j.pontos > 0 ? `🎯 *${j.pontos} pontos livres!* Use *!distribuir*\n` : '') +
      `${L}\n`
  }
  return `${TOPO}\n${meio}\n📜 *MENU PRINCIPAL*\n\n${listaComandos()}\n\n${L}`
}

export async function cmdAjudaBonito() {
  return `${TOPO}\n📜 *COMANDOS*\n\n${listaComandos()}\n\n${L}\nDica: use *!rpg* para ver seu resumo.`
}

export async function cmdClassesBonito() {
  const lista = ORDEM_CLASSES.map((k, i) => {
    const c = CLASSES[k]
    return (
      `*${i + 1}.* ${c.emoji} *${c.nome.toUpperCase()}*\n` +
      `   ❤️ ${c.hp}  🔵 ${c.mp}\n   ⚔️ ${c.ataque}  🛡️ ${c.defesa}  💨 ${c.agilidade}`
    )
  }).join('\n\n')
  return `${TOPO}\n🎭 *CLASSES*\n${L}\n\n${lista}\n\n${L}\nEscolha com: *!classe NÚMERO*`
}

export async function cmdStatusBonito({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const c = CLASSES[j.classe]
  const b = j.base || {}
  const need = xpParaProximoNivel(j.nivel)
  const evo = infoEvolucao(j)
  const arma = infoArma(j)
  const poder = calcularPoder(j)
  const pos = posicaoPoder(j, todosJogadores())
  // mesma agilidade usada na batalha (inclui pet, habilidade ativa e passivas)
  const crit = chanceCritico(bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade }).agi)
  const li = (e, r, a, base) => {
    const dif = base === undefined ? 0 : a - base
    return `${e} ${r}: *${a}*${dif > 0 ? ` (+${dif} bônus)` : ''}`
  }
  return (
    `${TOPO}\n📊 *STATUS DE ${j.nome.toUpperCase()}*${globalThis.__renEstrelas && globalThis.__renEstrelas(j) ? ' ' + globalThis.__renEstrelas(j) : ''}\n` +
    `${c.emoji} ${evo.nome} | ⭐ Nível ${j.nivel}\n${L}\n` +
    `✨ XP ${j.xp}/${need}\n[${barra(j.xp, need)}]\n` +
    `📈 Faltam *${need - j.xp}* XP para o nível ${j.nivel + 1}\n${L}\n` +
    `${li('❤️', 'Vida máx', j.hpMax, b.hp)}\n` +
    `${li('🔵', 'Mana máx', j.mpMax, b.mp)}\n` +
    `${li('⚔️', 'Ataque', j.ataque, b.ataque)}\n` +
    `${(j.classe === 'mago' || j.classe === 'necromante') ? '🧠 Inteligência: *' + (j.inteligencia || 0) + '*\n' : ''}` +
    `${li('🛡️', 'Defesa', j.defesa, b.defesa)}\n` +
    `${li('💨', 'Agilidade', j.agilidade, b.agilidade)}\n${L}\n` +
    `💰 Ouro: *${fmt(j.ouro)}*\n🎯 Pontos livres: *${j.pontos}*\n${L}\n` +
    `💥 *FORÇA DE COMBATE*\n` +
    `💥 FC: *${fmt(poder)}* (#${pos.pos} de ${pos.total})\n` +
    (arma
      ? `🗡️ ${arma.item}\n   ✨ ${arma.emoji} ${arma.nome} +${arma.pct}% ${arma.rotulo} | +${fmt(arma.fc)} FC\n`
      : `💡 Arma Lendária ou Mítica dá atributo especial + FC\n`) +
    `🎯 Chance de crítico: *${(Math.round(crit * 1000) / 10).toString().replace('.', ',')}%*\n` +
    `🌟 Evolução: *${evo.atual}/${evo.max}*` +
    (evo.proxNome ? ` → ${evo.proxNome} no nível ${evo.proxNivel} (${fmt(evo.proxCusto)} ouro)` : ' 👑 forma máxima') + `\n${L}\n` +
    `⏱️ *TEMPOS*\n` +
    `🏋️ Treino: ${pronto(j.ultimoTreino, TREINO.intervaloMs)}\n` +
    `⚔️ Caçada: ${pronto(j.ultimaCaca, 2 * 60 * 1000)}\n` +
    `🏰 Dungeon: ${pronto(j.ultimaDungeon, 60 * 60 * 1000)}\n` +
    `🏕️ Descanso: ${pronto(j.ultimoDescanso, 10 * 60 * 1000)}`
  )
}

export async function cmdRankingBonito({ id }) {
  const todos = todosJogadores().sort((a, b) => b.nivel - a.nivel || b.xp - a.xp)
  if (todos.length === 0) return `${TOPO}\n🏆 O ranking está vazio.\nSeja o primeiro: *!criar SeuNome*`
  const med = ['🥇', '🥈', '🥉']
  const linhas = todos.slice(0, 10).map((j, i) => {
    const c = CLASSES[j.classe]
    const g = j.guilda ? ` 🏯${j.guilda.nome}` : ''
    return `${med[i] || `*${i + 1}º*`} *${j.nome}* ${c.emoji}${g}\n     ⭐ Nv ${j.nivel}  ✨ ${j.xp} XP`
  })
  const pos = todos.findIndex((j) => j.id === id)
  const eu = pos >= 10 ? `\n${L}\n📍 Sua posição: *${pos + 1}º*` : ''
  return `${TOPO}\n🏆 *RANKING - TOP 10*\n${L}\n\n${linhas.join('\n\n')}\n${L}${eu}`
}
