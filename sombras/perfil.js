import { gerarCartaoPerfil } from './cartao_perfil.js'
import { buscarJogador } from './banco.js'
import { NOME_JOGO, CLASSES, xpParaProximoNivel } from './config.js'
import { ITENS } from './loja.js'

const L = '━━━━━━━━━━━━━━━━━━━━'

function barra(atual, max, t = 10) {
  const cheio = Math.max(0, Math.min(t, Math.round((atual / max) * t)))
  return '█'.repeat(cheio) + '░'.repeat(t - cheio)
}

function titulo(n) {
  if (n >= 20) return '👑 Lenda das Sombras'
  if (n >= 15) return '🔥 Herói'
  if (n >= 10) return '⚔️ Veterano'
  if (n >= 5) return '🗡️ Aventureiro'
  return '🌱 Recruta'
}

async function cmdPerfilTexto({ id }) {
  const j = buscarJogador(id)
  if (!j) {
    return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
  }
  const c = CLASSES[j.classe]
  const need = xpParaProximoNivel(j.nivel)
  const eq = j.equip || {}
  const arma = eq.arma && ITENS[eq.arma] ? `${ITENS[eq.arma].emoji} ${ITENS[eq.arma].nome}${_mais(j, 'arma')}` : '_nenhuma_'
  const arm = eq.armadura && ITENS[eq.armadura] ? `${ITENS[eq.armadura].emoji} ${ITENS[eq.armadura].nome}${_mais(j, 'armadura')}` : '_nenhuma_'
  const _lista = ['elmo', 'botas', 'colar', 'anel'].filter((x) => eq[x] && ITENS[eq[x]]).map((x) => `${ITENS[eq[x]].emoji || ''} ${ITENS[eq[x]].nome}${_mais(j, x)}`)
  const extrasTxt = _lista.length ? `🧩 Extras: ${_lista.join(' · ')}\n` : ''
  const pvp = j.pvp || { vitorias: 0, derrotas: 0 }
  const poder = Math.round(j.ataque * 2 + j.defesa * 1.5 + j.agilidade + j.hpMax / 5 + j.mpMax / 10)
  const guilda = j.guilda ? `🏯 ${j.guilda.nome}${j.guilda.cargo === 'lider' ? ' 👑' : ''}` : '_sem guilda_'
  const seq = j.daily?.seq || 0

  return (
    `╔══════════════════╗\n` +
    `   ⚔️ *${NOME_JOGO}* ⚔️\n` +
    `╚══════════════════╝\n\n` +
    `👤 *${j.nome}*\n` +
    `${c.emoji} ${c.nome} • ${j.tituloAtivo || titulo(j.nivel)}\n` +
    `${guilda}\n${L}\n` +
    `⭐ *Nível ${j.nivel}*   💥 Poder *${poder}*\n` +
    `✨ XP ${j.xp}/${need}\n[${barra(j.xp, need)}]\n${L}\n` +
    `❤️ Vida ${j.hp}/${j.hpMax}\n[${barra(j.hp, j.hpMax)}]\n` +
    `🔵 Mana ${j.mp}/${j.mpMax}\n[${barra(j.mp, j.mpMax)}]\n${L}\n` +
    `⚔️ Ataque: *${j.ataque}*\n` +
    `🛡️ Defesa: *${j.defesa}*\n` +
    `💨 Agilidade: *${j.agilidade}*\n${L}\n` +
    `🗡️ Arma: ${arma}\n` +
    `🦺 Armadura: ${arm}\n${extrasTxt}${L}\n` +
    `💰 Ouro: *${j.ouro}*\n` +
    `🎯 Pontos livres: *${j.pontos}*\n` +
    `🏟️ PvP: ${pvp.vitorias}V / ${pvp.derrotas}D\n` +
    `🔥 Sequência diária: ${seq} dia(s)\n${L}`
  )
}

const _sem = (t) => String(t ?? '').replace(/[^\p{L}\p{N}\s·.,'()\[\]\-\/]/gu, '').replace(/\s+/g, ' ').trim()

const _mais = (j, s) => {
  const n = j.aprimoro && j.aprimoro[s] && Array.isArray(j.aprimoro[s].inc) ? j.aprimoro[s].inc.length : 0
  return n > 0 ? ' +' + n : ''
}

export async function cmdPerfilBonito(ctx) {
  const j = buscarJogador(ctx.id)
  if (!j) return cmdPerfilTexto(ctx)
  try {
    const c = CLASSES[j.classe] || {}
    const eq = j.equip || {}
    const nomeItem = (k, sl) => (k && ITENS[k] ? _sem(ITENS[k].nome) + _mais(j, sl) : null)
    const extras = ['elmo', 'colar', 'botas', 'anel'].map((s) => nomeItem(eq[s], s)).filter(Boolean).join(' · ')
    const pvp = j.pvp || { vitorias: 0, derrotas: 0 }
    const guilda = j.guilda ? _sem(j.guilda.nome) + (j.guilda.cargo === 'lider' ? ' (líder)' : '') : 'Sem guilda'
    const buf = await gerarCartaoPerfil({
      nome: _sem(j.nome),
      classeKey: j.classe,
    retratoKey: String(j.id) === (process.env.MDS_PERFIL_ID || 'NAO_CONFIGURADO') ? '3362' : j.classe,
      classeNome: _sem(c.nome || j.classe),
      nivel: j.nivel,
      titulo: _sem(j.tituloAtivo || titulo(j.nivel)),
      guilda,
      xp: j.xp, need: xpParaProximoNivel(j.nivel),
      hp: j.hp, hpMax: j.hpMax, mp: j.mp, mpMax: j.mpMax,
      ataque: j.ataque, defesa: j.defesa, agilidade: j.agilidade,
      poder: Math.round(j.ataque * 2 + j.defesa * 1.5 + j.agilidade + j.hpMax / 5 + j.mpMax / 10),
      arma: nomeItem(eq.arma, 'arma') || 'nenhuma',
      armadura: nomeItem(eq.armadura, 'armadura') || 'nenhuma',
      extras,
      ouro: j.ouro, pontos: j.pontos || 0,
      vit: pvp.vitorias || 0, der: pvp.derrotas || 0,
      seq: j.daily?.seq || 0
    })
    return { imagem: buf, legenda: '' }
  } catch (e) {
    console.log('[perfil img] erro', e)
    return cmdPerfilTexto(ctx)
  }
}
