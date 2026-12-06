import { instalarV2 } from './v2_loader.js'
import { instalarV1 } from './v1_loader.js'
import {comandosExp,registrarItens,iniciarBackupExp} from './expansao_mds.js';
import { cmdInventarioVisual } from './cartao_inventario.js'
import { cmdAnunciar, cmdMercado, cmdComprarMercado, cmdCancelarAnuncio, cmdVerAnuncio } from './mercado.js'
import { cmdAfk } from './afk.js'
import { cmdTopConvites } from './topconvites.js'
import { cmdSorteio, cmdParticipar, cmdVip } from './sorteio.js'
import { cmdCasar, cmdAceitarCasamento, cmdRecusarCasamento, cmdDivorciar, cmdGrupo } from './social.js'
import { cmdMinerar, cmdPescar, cmdColher, cmdMissoes as cmdDesafios, cmdMundo } from './mundo.js'
import { cmdLeilao, cmdLeiloar, cmdLance, cmdCancelarLeilao, cmdComprarLeilao } from './leilao.js'
import { cmdHorda, cmdDefender, cmdRaid, cmdAtacarRaid } from './horda.js'
import { cmdForja } from './forja.js'
import { infoArma } from './poder.js'
// MUNDO DAS SOMBRAS - COMANDOS (Etapa 1)
// sombras(sock, msg, m, texto, jid) -> true se tratou a mensagem
import {
  carregar, salvar, buscarJogador, todosJogadores, criarJogador,
} from './banco.js'
import {
  NOME_JOGO, CLASSES, ORDEM_CLASSES, CRIACAO, TREINO, NIVEL,
  xpParaProximoNivel,
} from './config.js'

import { cmdDistribuir } from './distribuir.js'
import { cmdDrops } from './dropes.js'
import { cmdComandos } from './comandos.js'
import './loja_elite.js'
import { cmdSets, sincronizarSets } from './sets_dungeon.js'
import { cmdAprimorar } from './aprimorar.js'
import './cartao.js'
import { cmdMundial, cmdAtaqueMundial } from './mundial.js'
import { iniciarAnuncios, cmdAnuncio } from './anuncios.js'
import { cmdConvidar, cmdConvite } from './convite.js'
import { cmdConquistas, cmdTitulo } from './conquistas.js'
import { cmdRelampago } from './relampago.js'
import { ehAdmin as _ehAdmin } from './admin.js'
import { spawnBerkas as _spawnBerkas, berkasAuto as _berkasAuto } from './boss.js'
import { cmdFerramentas } from './ferramentas.js'
import { cmdBackup, cmdJogadores, cmdVer, cmdSetNivel, cmdTirar, cmdDarCartao, cmdBanir, cmdDesbanir, cmdManutencao, guardaAcesso } from './admin2.js'
import { cmdResetar } from './admin3.js'
import { cmdSquad } from './squad.js'
import { cmdDungeonSquad } from './dungeon_squad.js'
import { cmdSetsSquad } from './sets_squad.js'
import { cmdItensClasse } from './itens_classe.js'
import { cmdMasmorra, cmdMasmorraAgora } from './masmorra.js'
import { cmdMasmorraRank, cmdFragmentos } from './masmorra_extra.js'
import { cmdMeuId, cmdAdmin, cmdDar, cmdCurar, cmdResetCd } from './admin.js'
import { cmdPet2 as cmdPet } from './pets2.js'
import './pets3.js'
import { cmdCorreio } from './correio.js'
import { cmdArmazem } from './armazem.js'
import { cmdVenderSobras } from './vender_sobras.js'
import { cmdTorre, cmdTorreTop } from './torre.js'
import { cmdCacar, cmdDescansar } from './batalha.js'
import { cmdBestiario } from './bestiario.js'
import { cmdBoss, cmdAtacar } from './boss.js'
import { cmdEvento } from './eventos.js'
import { cmdSkill, cmdEvoluir } from './skills.js'
import { cmdPassiva, cmdInt, cmdAfinidade } from './passivas.js'
import { cmdRpgBonito, cmdAjudaBonito, cmdClassesBonito, cmdStatusBonito, cmdRankingBonito } from './menus.js'
import { cmdPerfilBonito } from './perfil.js'
import { cmdGuilda, cmdGuildas } from './guilda.js'
import { cmdDuelar, cmdAceitar, cmdRecusar, cmdArena } from './pvp.js'
import { cmdDaily, cmdMissoes } from './diario.js'
import { cmdDungeon } from './dungeon.js'
import { cmdLoja, cmdComprar, cmdInventario, cmdEquipar, cmdDesequipar, cmdUsar, cmdVender } from './loja.js'

const GRUPOS_PERMITIDOS = [(process.env.MDS_GRUPO_2 || 'GRUPO_NAO_CONFIGURADO')]
const LINHA = '━━━━━━━━━━━━━━━━━━'
const pendentes = new Map()

const semAcento = (t) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function barra(atual, maximo, tamanho = 10) {
  const cheio = Math.max(0, Math.min(tamanho, Math.round((atual / maximo) * tamanho)))
  return '█'.repeat(cheio) + '░'.repeat(tamanho - cheio)
}

function tempo(ms) {
  const total = Math.ceil(ms / 1000)
  const min = Math.floor(total / 60)
  const seg = total % 60
  return min > 0 ? `${min}min ${seg}s` : `${seg}s`
}

function dataBR(ms) {
  return new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
}

function pegarId(sock, msg, jid) {
  const bruto = msg.key.fromMe ? sock.user?.id : (msg.key.participant || jid)
  return String(bruto || '').split('@')[0].split(':')[0].replace(/\D/g, '')
}

function semPersonagem() {
  return (
    `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\n` +
    'Crie o seu com: *!criar SeuNome*'
  )
}

function nomeEmUso(nome) {
  const alvo = nome.toLowerCase()
  return todosJogadores().some((j) => j.nome.toLowerCase() === alvo)
}

function textoClasses() {
  return ORDEM_CLASSES.map((chave, i) => {
    const c = CLASSES[chave]
    return (
      `*${i + 1}.* ${c.emoji} *${c.nome.toUpperCase()}*\n` +
      `   ❤️ ${c.hp}  🔵 ${c.mp}  ⚔️ ${c.ataque}  🛡️ ${c.defesa}  💨 ${c.agilidade}`
    )
  }).join('\n\n')
}

function acharClasse(entrada) {
  const e = semAcento(entrada.trim())
  if (/^([1-9]|1[0-2])$/.test(e)) return ORDEM_CLASSES[Number(e) - 1] || null
  return ORDEM_CLASSES.find((chave) => semAcento(CLASSES[chave].nome) === e) || null
}

function subirNiveis(j) {
  let subiu = 0
  while (j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    subiu += 1
  }
  if (subiu > 0) {
    j.hp = j.hpMax
    j.mp = j.mpMax
  }
  return subiu
}

async function cmdCriar({ id, nomeBruto }) {
  const existente = buscarJogador(id)
  if (existente) {
    return `⚠️ Você já tem um personagem: *${existente.nome}*.\nCada jogador pode ter apenas um.`
  }
  const nome = nomeBruto.replace(/\s+/g, ' ').trim()
  if (!nome) return 'Use assim: *!criar SeuNome*\nExemplo: !criar Kael'
  if (nome.length < CRIACAO.nomeMin || nome.length > CRIACAO.nomeMax) {
    return `⚠️ O nome precisa ter de ${CRIACAO.nomeMin} a ${CRIACAO.nomeMax} letras.`
  }
  if (!/^[\p{L}\p{N}_ ]+$/u.test(nome)) {
    return '⚠️ Use só letras, números, espaço ou _ no nome.'
  }
  if (nomeEmUso(nome)) {
    return `⚠️ O nome *${nome}* já está em uso. Escolha outro.`
  }
  pendentes.set(id, { nome, expira: Date.now() + CRIACAO.pendenciaMs })
  return (
    `⚔️ *${NOME_JOGO}*\n${LINHA}\n` +
    `Nome escolhido: *${nome}*\n\n` +
    `🎭 *ESCOLHA SUA CLASSE*\n\n${textoClasses()}\n\n${LINHA}\n` +
    'Responda com: *!classe NÚMERO*\nExemplo: !classe 1'
  )
}

async function cmdClasses() {
  return `🎭 *CLASSES DO ${NOME_JOGO}*\n${LINHA}\n\n${textoClasses()}`
}

async function cmdClasse({ id, args }) {
  if (buscarJogador(id)) return '⚠️ Você já tem um personagem.'
  const pend = pendentes.get(id)
  if (!pend || pend.expira < Date.now()) {
    pendentes.delete(id)
    return 'Primeiro use *!criar SeuNome* para começar.'
  }
  if (args.length === 0) {
    return `Escolha sua classe:\n\n${textoClasses()}\n\nExemplo: *!classe 1*`
  }
  const chave = acharClasse(args.join(' '))
  if (!chave) {
    return '⚠️ Classe não encontrada. Use o número (1 a 12) ou o nome.\nVeja a lista com *!classes*'
  }
  if (nomeEmUso(pend.nome)) {
    pendentes.delete(id)
    return `⚠️ O nome *${pend.nome}* acabou de ser usado por outro jogador. Faça *!criar* de novo.`
  }
  const c = CLASSES[chave]
  const jogador = {
    id,
    nome: pend.nome,
    classe: chave,
    nivel: 1,
    xp: 0,
    hp: c.hp, hpMax: c.hp,
    mp: c.mp, mpMax: c.mp,
    ataque: c.ataque,
    defesa: c.defesa,
    agilidade: c.agilidade,
    ouro: CRIACAO.ouroInicial,
    pontos: 0,
    criadoEm: Date.now(),
    ultimoTreino: 0,
    base: { hp: c.hp, mp: c.mp, ataque: c.ataque, defesa: c.defesa, agilidade: c.agilidade },
  }
  if (!criarJogador(jogador)) return '⚠️ Você já tem um personagem.'
  pendentes.delete(id)
  await salvar()
  return (
    `🎉 *PERSONAGEM CRIADO!*\n${LINHA}\n` +
    `👤 ${jogador.nome}\n🎭 ${c.emoji} ${c.nome}\n${LINHA}\n` +
    '*Primeiros passos:*\n' +
      '1️⃣ *!treinar* → ganha XP\n' +
      '2️⃣ *!cacar* → XP e ouro\n' +
      '3️⃣ *!daily* → prêmio todo dia\n' +
      '4️⃣ *!convite CÓDIGO* → se um amigo te chamou, vocês dois ganham\n' +
      '5️⃣ *!perfil* e *!ajuda* → seu personagem e todos os comandos'
  )
}

const trocasPendentes = new Map()

async function aplicarTrocaClasse(j, chave) {
  const { ITENS } = await import('./loja.js')
  const antiga = CLASSES[j.classe]
  const nova = CLASSES[chave]
  if (!antiga || !nova) return '⚠️ Classe inválida. O cartão não foi gasto.'
  if (chave === j.classe) return '⚠️ Você já é dessa classe. O cartão não foi gasto.'
  const b = j.base || { hp: antiga.hp, mp: antiga.mp, ataque: antiga.ataque, defesa: antiga.defesa, agilidade: antiga.agilidade }
  j.hpMax = (j.hpMax || 0) + nova.hp - b.hp
  j.mpMax = (j.mpMax || 0) + nova.mp - b.mp
  j.ataque = (j.ataque || 0) + nova.ataque - b.ataque
  j.defesa = (j.defesa || 0) + nova.defesa - b.defesa
  j.agilidade = (j.agilidade || 0) + nova.agilidade - b.agilidade
  j.base = { hp: nova.hp, mp: nova.mp, ataque: nova.ataque, defesa: nova.defesa, agilidade: nova.agilidade }
  j.hp = Math.min(j.hp || 0, j.hpMax)
  j.mp = Math.min(j.mp || 0, j.mpMax)
  let aviso = ''
  const arma = j.equip && j.equip.arma
  const itArma = arma && ITENS[arma]
  if (itArma && itArma.classe && itArma.classe !== chave) {
    j.ataque -= itArma.bonus
    j.equip.arma = null
    j.inventario[arma] = (j.inventario[arma] || 0) + 1
    aviso = '\n🎒 ' + itArma.nome + ' voltou para a mochila (era da classe antiga).'
  }
  // MDS V2: armadura exclusiva
  const armV2 = j.equip?.armadura
  const itArmV2 = armV2 && ITENS[armV2]
  if (itArmV2?.classe && itArmV2.classe !== chave) {
    j.defesa -= itArmV2.bonus
    j.equip.armadura = null
    j.inventario[armV2] = (j.inventario[armV2] || 0) + 1
    aviso += '\n🎒 ' + itArmV2.nome + ' voltou para a mochila (classe antiga).'
  }
  j.inventario.cartao_troca_classe -= 1
  if (j.inventario.cartao_troca_classe <= 0) delete j.inventario.cartao_troca_classe
  j.classe = chave
  j.trocouClasse = (j.trocouClasse || 0) + 1
  trocasPendentes.delete(j.id)
  await salvar()
  return '✅ *CLASSE TROCADA!*\n' + LINHA + '\n' + nova.emoji + ' ' + nova.nome + '\n🎫 Cartão usado (uso único).' + aviso
}

async function cmdTrocarClasse({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  j.inventario ??= {}
  if (!(j.inventario.cartao_troca_classe > 0)) {
    return '⚠️ Você não tem um 🎫 *Cartão de Troca de Classe* (ou já usou o seu).'
  }
  const a0 = (args[0] || '').toLowerCase()
  if (a0 === 'confirmar') {
    const p = trocasPendentes.get(id)
    if (!p || p.expira < Date.now()) {
      trocasPendentes.delete(id)
      return '⚠️ Nada para confirmar. Use *!trocarclasse NÚMERO* primeiro.'
    }
    return await aplicarTrocaClasse(j, p.chave)
  }
  if (args.length === 0) {
    return '🎫 *TROCA DE CLASSE*\n' + LINHA + '\n' + textoClasses() + '\n\nUse: *!trocarclasse NÚMERO*\n⚠️ O cartão é de uso único.'
  }
  const chave = acharClasse(args.join(' '))
  if (!chave) return '⚠️ Classe não encontrada. Use o número (1 a 12) ou o nome.\nVeja a lista com *!classes*'
  if (chave === j.classe) return '⚠️ Você já é dessa classe.'
  const c = CLASSES[chave]
  trocasPendentes.set(id, { chave, expira: Date.now() + 2 * 60 * 1000 })
  return '🎫 *TROCA DE CLASSE*\n' + LINHA + '\nVocê vai virar: ' + c.emoji + ' *' + c.nome + '*\n⚠️ O cartão é de *uso único* e some ao usar.\nNível, XP, pontos e itens continuam.\n' + LINHA + '\nPara confirmar: *!trocarclasse confirmar*\n(vale por 2 minutos)'
}

async function cmdSpawn({ id, args }) {
  if (!_ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  if ((args[0] || '').toLowerCase() !== 'berkas') return 'Use: *!spawn berkas*'
  const x = await _spawnBerkas()
  if (!x) return '⚠️ O Berkas já está vivo. Use *!boss* para ver.'
  return '👹 *BERKAS INVOCADO!*\nUse *!boss* para ver e *!atacar* para lutar.'
}
async function cmdPerfil({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const c = CLASSES[j.classe]
  return (
    `⚔️ *${NOME_JOGO}* ⚔️\n${LINHA}\n` +
    `👤 *Nome:* ${j.nome}\n` +
    `🎭 *Classe:* ${c.emoji} ${c.nome}\n` +
    `⭐ *Nível:* ${j.nivel}\n` +
    `✨ *Experiência:* ${j.xp}/${xpParaProximoNivel(j.nivel)}\n` +
    `❤️ *Vida:* ${j.hp}/${j.hpMax}\n` +
    `🔵 *Mana:* ${j.mp}/${j.mpMax}\n` +
    `⚔️ *Ataque:* ${j.ataque}\n` +
    `🛡️ *Defesa:* ${j.defesa}\n` +
    `💨 *Agilidade:* ${j.agilidade}\n` +
    `💰 *Ouro:* ${j.ouro}\n${LINHA}`
  )
}

async function cmdStatus({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const c = CLASSES[j.classe]
  const need = xpParaProximoNivel(j.nivel)
  const linha = (emoji, rotulo, atual, base) => {
    const dif = atual - base
    return `${emoji} *${rotulo}:* ${atual} (base ${base}${dif > 0 ? `, +${dif}` : ''})`
  }
  const falta = (j.ultimoTreino || 0) + TREINO.intervaloMs - Date.now()
  const treino = falta > 0 ? `⏳ Próximo treino em ${tempo(falta)}` : '✅ Treino disponível! Use *!treinar*'
  return (
    `📊 *STATUS DE ${j.nome.toUpperCase()}*\n${LINHA}\n` +
    `🎭 ${c.emoji} ${c.nome} | ⭐ Nível ${j.nivel}\n` +
    `✨ XP: ${j.xp}/${need}\n[${barra(j.xp, need)}]\n` +
    `📈 Faltam ${need - j.xp} XP para o nível ${j.nivel + 1}\n${LINHA}\n` +
    `${linha('❤️', 'Vida máx', j.hpMax, j.base.hp)}\n` +
    `${linha('🔵', 'Mana máx', j.mpMax, j.base.mp)}\n` +
    `${linha('⚔️', 'Ataque', j.ataque, j.base.ataque)}\n` +
    `${linha('🛡️', 'Defesa', j.defesa, j.base.defesa)}\n` +
    `${linha('💨', 'Agilidade', j.agilidade, j.base.agilidade)}\n` +
    `💰 *Ouro:* ${j.ouro}\n` +
    `🎯 *Pontos de atributo:* ${j.pontos}\n${LINHA}\n` +
    `📅 Criado em: ${dataBR(j.criadoEm)}\n${treino}`
  )
}

async function cmdTreinar({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const agora = Date.now()
  const falta = (j.ultimoTreino || 0) + TREINO.intervaloMs - agora
  if (falta > 0) {
    return `⏳ Você está cansado! Descanse mais *${tempo(falta)}* antes de treinar de novo.`
  }
  j.ultimoTreino = agora
  const ganho =
    TREINO.xpBase +
    Math.floor(Math.random() * (TREINO.xpAleatorio + 1)) +
    j.nivel * TREINO.xpPorNivel
  j.xp += ganho
  const niveisAntes = j.nivel
  const subiu = subirNiveis(j)
  await salvar()

  let resposta = `🏋️ *TREINAMENTO CONCLUÍDO!*\n${LINHA}\n✨ Você ganhou *${ganho} XP*\n`
  if (subiu > 0) {
    resposta +=
      `\n🌟🌟🌟 *LEVEL UP!* 🌟🌟🌟\n` +
      `⭐ Nível ${niveisAntes} ➜ *${j.nivel}*\n` +
      `🎯 +${subiu * NIVEL.pontosPorNivel} pontos de atributo\n` +
      `❤️ HP máx +${subiu * NIVEL.hpPorNivel} | 🔵 MP máx +${subiu * NIVEL.mpPorNivel}\n` +
      `💖 Vida e mana totalmente recuperadas!\n\n`
  }
  const need = xpParaProximoNivel(j.nivel)
  resposta +=
    `📈 XP: ${j.xp}/${need}\n[${barra(j.xp, need)}]\n` +
    `Faltam *${need - j.xp} XP* para o nível ${j.nivel + 1}\n${LINHA}\n` +
    `⏳ Próximo treino em ${tempo(TREINO.intervaloMs)}`
  return resposta
}

async function cmdRanking() {
  const lista = todosJogadores()
    .sort((a, b) => b.nivel - a.nivel || b.xp - a.xp)
    .slice(0, 10)
  if (lista.length === 0) {
    return `🏆 O ranking está vazio. Seja o primeiro: *!criar SeuNome*`
  }
  const medalhas = ['🥇', '🥈', '🥉']
  const linhas = lista.map((j, i) => {
    const c = CLASSES[j.classe]
    return `${medalhas[i] || `*${i + 1}º*`} ${j.nome} ${c.emoji}\n     ⭐ Nível ${j.nivel} | ✨ ${j.xp} XP`
  })
  return `🏆 *RANKING - ${NOME_JOGO}*\n${LINHA}\n\n${linhas.join('\n')}\n\n${LINHA}`
}

function listaComandos() {
  return (
    '📜 *COMANDOS*\n' +
    '• *!criar Nome* - criar personagem\n' +
    '• *!classes* - ver as classes\n' +
    '• *!classe N* - escolher a classe\n' +
    '• *!perfil* - ver seu perfil\n' +
    '• *!status* - atributos e evolução\n' +
    '• *!treinar* - ganhar XP (a cada 30 min)\n' +
    '• *!ranking* - top 10 jogadores\n' +
    '• *!rpg* - menu principal\n' +
    '• *!loja* - comprar itens\n' +
    '• *!inventario* - mochila e equipamentos\n' +
    '• *!equipar id* / *!desequipar* - armas e armaduras\n' +
    '• *!usar id* - usar poções\n' +
    '• *!vender id* - vender itens\n' +
    '• *!distribuir atributo N* - gastar pontos\n' +
    '• *!dungeon N* - dungeons com chefes (1h)\n' +
    '• *!daily* - recompensa diária com sequência\n' +
    '• *!missoes* - missões do dia\n' +
    '• *!duelar Nome* - desafiar um jogador (PvP)\n' +
    '• *!aceitar* / *!recusar* - responder a um desafio\n' +
    '• *!arena* - ranking de vitórias no PvP\n' +
    '• *!guilda* - criar, entrar e gerenciar guildas\n' +
    '• *!guildas* - ranking das guildas\n' +
    '• *!ajuda* - esta lista'
  )
}

async function cmdRpg({ id }) {
  const j = buscarJogador(id)
  let topo = `⚔️ *${NOME_JOGO}* ⚔️\n${LINHA}\n`
  if (j) {
    const c = CLASSES[j.classe]
    topo +=
      `👤 ${j.nome} | ${c.emoji} ${c.nome}\n` +
      `⭐ Nível ${j.nivel} | ✨ ${j.xp}/${xpParaProximoNivel(j.nivel)} XP\n` +
      `❤️ ${j.hp}/${j.hpMax} | 🔵 ${j.mp}/${j.mpMax} | 💰 ${j.ouro}\n${LINHA}\n`
  } else {
    topo += `Você ainda não tem personagem.\nUse *!criar SeuNome* para começar!\n${LINHA}\n`
  }
  return topo + listaComandos()
}

async function cmdAjuda() {
  return `⚔️ *AJUDA - ${NOME_JOGO}*\n${LINHA}\n${listaComandos()}`
}

// Para adicionar um comando novo no futuro: crie a função e coloque aqui.
const COMANDOS = {
  ...(process.env.MDS_EXPANSAO === '1' ? comandosExp : {}),
  '!criar': cmdCriar,
  '!classes': cmdClassesBonito,
  '!classe': cmdClasse,
  '!perfil': cmdPerfilBonito,
  '!p': cmdPerfilBonito,
  '!status': cmdStatusBonito,
  '!treinar': cmdTreinar,
  '!ranking': cmdRankingBonito,
  '!top': cmdRankingBonito,
  '!rpg': cmdRpgBonito,
  '!menu': cmdRpgBonito,
  '!ajuda': cmdComandos,
  '!drops': cmdDrops,
  '!drop': cmdDrops,
  '!mundial': cmdMundial,
  '!am': cmdAtaqueMundial,
  '!ataquemundial': cmdAtaqueMundial,
  '!anuncio': cmdAnuncio,
  '!convidar': cmdConvidar,
  '!convite': cmdConvite,
  '!conquistas': cmdConquistas,
  '!titulo': cmdTitulo,
  '!relampago': cmdRelampago,
  '!meuid': cmdMeuId,
  '!admin': cmdAdmin,
  '!ferramentas': cmdFerramentas,
  '!ferramenta': cmdFerramentas,
  '!spawn': cmdSpawn,
  '!dar': cmdDar,
  '!backup': cmdBackup,
  '!jogadores': cmdJogadores,
  '!ver': cmdVer,
  '!setnivel': cmdSetNivel,
  '!tirar': cmdTirar,
  '!darcartao': cmdDarCartao,
  '!banir': cmdBanir,
  '!desbanir': cmdDesbanir,
  '!manutencao': cmdManutencao,
  '!resetar': cmdResetar,
  '!squad': cmdSquad,
  '!dungeonsquad': cmdDungeonSquad,
  '!setssquad': cmdSetsSquad,
  '!itensclasse': cmdItensClasse,
  '!masmorra': cmdMasmorra,
  '!masmorraagora': cmdMasmorraAgora,
  '!masmorrarank': cmdMasmorraRank,
  '!fragmentos': cmdFragmentos,
  '!curar': cmdCurar,
  '!resetcd': cmdResetCd,
  '!pet': cmdPet,
  '!pets': cmdPet,
  '!torre': cmdTorre,
  '!torretop': cmdTorreTop,
  '!cacar': cmdCacar,
  '!bestiario': cmdBestiario,
  '!bestiário': cmdBestiario,
  '!descansar': cmdDescansar,
  '!boss': cmdBoss,
  '!atacar': cmdAtacar,
  '!evento': cmdEvento,
  '!eventos': cmdEvento,
  '!skill': cmdSkill,
  '!skills': cmdSkill,
  '!passiva': cmdPassiva,
  '!int': cmdInt,
  '!afinidade': cmdAfinidade,
  '!habilidade': cmdSkill,
  '!evoluir': cmdEvoluir,
  '!comandos': cmdComandos,
  '!aprimorar': cmdAprimorar,
  '!trocarclasse': cmdTrocarClasse,
  '!help': cmdComandos,
  '!guilda': cmdGuilda,
  '!gld': cmdGuilda,
  '!guildas': cmdGuildas,
  '!duelar': cmdDuelar,
  '!desafiar': cmdDuelar,
  '!aceitar': cmdAceitar,
  '!recusar': cmdRecusar,
  '!arena': cmdArena,
  '!daily': cmdDaily,
  '!diario': cmdDaily,
  '!missoes': cmdMissoes,
  '!missao': cmdMissoes,
  '!dungeon': cmdDungeon,
  '!dg': cmdDungeon,
  '!masmorras': cmdDungeon,
  '!distribuir': cmdDistribuir,
  '!loja': cmdLoja,
  '!comprar': cmdComprar,
  '!inventario': cmdInventario,
  '!inv': cmdInventarioVisual,
  '!equipar': cmdEquipar,
  '!desequipar': cmdDesequipar,
  '!usar': cmdUsar,
  '!vender': cmdVender,
  '!correio': cmdCorreio,
  '!armazem': cmdArmazem,
  '!armazém': cmdArmazem,
  '!vendersobras': cmdVenderSobras,
  '!forja': cmdForja,
  '!afk': cmdAfk,
  '!topconvites': cmdTopConvites,
  '!sorteio': cmdSorteio,
  '!participar': cmdParticipar,
  '!vip': cmdVip,
  '!casar': cmdCasar,
  '!aceitarcasamento': cmdAceitarCasamento,
  '!recusarcasamento': cmdRecusarCasamento,
  '!divorciar': cmdDivorciar,
  '!grupo': cmdGrupo,
  '!minerar': cmdMinerar,
  '!pescar': cmdPescar,
  '!colher': cmdColher,
  '!mundo': cmdMundo,
  '!desafios': cmdDesafios,
  '!leilao': cmdLeilao,
  '!leiloar': cmdLeiloar,
  '!anunciar': cmdAnunciar,
  '!mercado': cmdMercado,
  '!comprarmercado': cmdComprarMercado,
  '!veranuncio': cmdVerAnuncio,
  '!cancelaranuncio': cmdCancelarAnuncio,
  '!lance': cmdLance,
  '!cancelarleilao': cmdCancelarLeilao,
  '!comprarleilao': cmdComprarLeilao,
  '!horda': cmdHorda,
  '!defender': cmdDefender,
  '!raid': cmdRaid,
  '!atacarraid': cmdAtacarRaid,
}

export async function sombras(sock, msg, m, texto, jid) {
  iniciarAnuncios(sock)
  if (!GRUPOS_PERMITIDOS.includes(jid) && !(!jid.endsWith('@g.us') && /^!comandos(\s|$)/.test(texto || ''))) return false
  const partes = texto.split(/\s+/)
  const cmd = partes[0]
  if (!Object.hasOwn(COMANDOS, cmd)) return false

  try {
    await carregar()
    const id = pegarId(sock, msg, jid)
    if (!id) return false
    const bruto = (m.conversation || m.extendedTextMessage?.text || '').trim()
    const resposta = (await guardaAcesso(cmd, id)) || await COMANDOS[cmd]({
      id,
      args: partes.slice(1),
      nomeBruto: bruto.replace(/^\S+\s*/, ''),
    })
    if (resposta) {
      if (cmd === '!comandos' && jid.endsWith('@g.us')) {
        const quem = msg.key.participantAlt || msg.key.participantPn || msg.key.participant
        await sock.sendMessage(quem, { text: resposta })
        await sock.sendMessage(jid, { text: '📩 Mandei os comandos no seu PV!' }, { quoted: msg })
      } else {
        if (resposta && typeof resposta === 'object' && resposta.paginasInventario) {
          try {
            for await (const pagina of resposta.paginasInventario) {
              await sock.sendMessage(jid, { image: pagina.imagem, caption: pagina.legenda || '' }, { quoted: msg })
            }
          } catch (e) {
            console.log('[inventario paginas] erro:', e?.message)
            await sock.sendMessage(jid, { text: resposta.textoAlternativo || 'Não consegui enviar todas as páginas. Use !inv número.' }, { quoted: msg })
          }
        } else if (resposta && typeof resposta === 'object' && resposta.imagem) {
        await sock.sendMessage(jid, { image: resposta.imagem, caption: resposta.legenda || '' }, { quoted: msg })
      } else {
        const foto = cmd === '!perfil' ? await fotoPerfil(id) : null
        if (foto) {
          try { await sock.sendMessage(jid, { image: foto, caption: resposta }, { quoted: msg }) }
          catch (e) { await sock.sendMessage(jid, { text: resposta }, { quoted: msg }) }
        } else {
          await sock.sendMessage(jid, { text: resposta }, { quoted: msg })
        }
      }
      }
    }
  } catch (erro) {
    console.log('[sombras] erro:', erro)
    try {
      await sock.sendMessage(jid, { text: '❌ Algo deu errado no RPG. Tente de novo.' })
    } catch {}
  }
  return true
}

// ===== FOTOS DO PERFIL =====
// número (final do ID) -> arquivo na pasta fotos/. Quem estiver aqui NUNCA vê a foto da classe.
const FOTOS_PESSOAIS = {}

async function fotoPerfil(id) {
  try {
    const j = buscarJogador(id)
    if (!j) return null
    const fs = await import('node:fs')
    const { fileURLToPath } = await import('node:url')
    const dir = fileURLToPath(new URL('../fotos/', import.meta.url))
    const num = String(id || '').replace(/\D/g, '')
    const pessoal = Object.entries(FOTOS_PESSOAIS).find(([fim]) => num.endsWith(fim))
    const arq = dir + (pessoal ? pessoal[1] : j.classe + '.jpg')
    return fs.existsSync(arq) ? fs.readFileSync(arq) : null
  } catch (e) { return null }
}

// ===== SETS: aplica o bônus depois de equipar/desequipar =====
for (const nome of ['!equipar', '!desequipar']) {
  const f = COMANDOS[nome]
  if (typeof f === 'function') {
    COMANDOS[nome] = async (ctx) => {
      let r = await f(ctx)
      try {
        const j = buscarJogador(ctx.id)
        if (j && sincronizarSets(j)) await salvar()
        // arma lendária/mítica/divina: mostra o atributo especial e o FC dela
        if (nome === '!equipar' && j && typeof r === 'string' && r.startsWith('✅ *EQUIPADO!*')) {
          const a = infoArma(j)
          if (a && r.includes(a.item)) r += `\n✨ *${a.emoji} ${a.nome}* +${a.pct}% ${a.rotulo} (${a.raridade})\n💥 +${a.fc} FC`
        }
      } catch (e) { console.log('[sets] erro:', e.message) }
      return r
    }
  } else console.log('[sets] aviso: ' + nome + ' não está no COMANDOS')
}
COMANDOS['!sets'] = cmdSets

registrarItens();
iniciarBackupExp();

instalarV1(COMANDOS)
instalarV2(COMANDOS)
