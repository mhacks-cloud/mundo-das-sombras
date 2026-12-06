// MDS V1 - INSTALADOR
// Liga os comandos novos ao bot. É chamado uma vez no final do index.js:
//     instalarV1(COMANDOS)
// Regras de segurança:
//  • nunca substitui um comando que já existe (mantém o original e avisa no console)
//  • todo comando novo roda protegido: se der erro, o bot não cai
import { seguro, LINHA, VERSAO, NOME_JOGO, ehAdmin, acharPorNome, buscarJogador, salvar, estado, fmt, semAcento, parseValor, inteiro } from './v1_util.js'
import { cmdBanco, cmdPagar } from './v1_banco.js'
import { cmdContratos } from './v1_contratos.js'
import { cmdBestiario } from './v1_bestiario.js'
import { cmdGloria, ganharGloria } from './v1_gloria.js'
import { cmdAlquimia, cmdElixir } from './v1_alquimia.js'
import { cmdRankings, cmdPoder, cmdPainel } from './v1_rankings.js'
import { envolverCacar } from './v1_cacada.js'

async function cmdMds() {
  return (
    `╔══════════════════╗\n   ⚔️ *${NOME_JOGO}* ⚔️\n   ✨ *${VERSAO}* ✨\n╚══════════════════╝\n\n` +
    `🧭 *!painel* — resumo do herói e tempos\n` +
    `📜 *!contratos* — 3 missões novas por dia\n` +
    `📖 *!bestiario* — enciclopédia original; *!marcos* — recompensas\n` +
    `✨ *!gloria* — bênçãos permanentes\n` +
    `⚗️ *!alquimia* e *!elixir* — poções especiais\n` +
    `🏦 *!banco* — guarde ouro e ganhe juros\n` +
    `💸 *!pagar Nome valor* — enviar ouro\n` +
    `🏆 *!rankings* — salão da fama\n` +
    `💪 *!poder* — seu poder de combate\n` +
    `🗺️ *!reinos* — novos reinos\n` +
    `🐎 *!montaria* — estábulo e evolução\n` +
    `🔥 *!forjar* — equipamentos dos reinos\n${LINHA}\n` +
    '📖 Todos os comandos: *!comandos*'
  )
}

async function cmdVersao() {
  return (
    `✨ *${NOME_JOGO} — ${VERSAO}*\n${LINHA}\n` +
    'Sistemas: Painel, Contratos, Bestiário, Glória, Alquimia, Banco, Rankings, Reinos, Forja e Montarias.\n' +
    'Veja tudo com *!mds*'
  )
}

// comandos de administrador do V1
async function cmdMdsAdmin({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const sub = semAcento(args[0] || '')
  if (sub === 'gloria') {
    const n = parseValor(args[args.length - 1])
    const r = acharPorNome(args.slice(1, -1).join(' '))
    if (!n || r.erro) return 'Use: *!mdsadmin gloria Nome N*' + (r?.erro ? `\n⚠️ ${r.erro}` : '')
    estado(r.j)
    ganharGloria(r.j, n)
    await salvar()
    return `✅ ${n} de Glória para *${r.j.nome}*.`
  }
  return '🛠️ *ADMIN MDS V1*\n• *!mdsadmin gloria Nome N*'
}

const NOVOS = {
  '!mds': cmdMds,
  '!versao': cmdVersao,
  '!mdsadmin': cmdMdsAdmin,
  '!painel': cmdPainel,
  '!heroi': cmdPainel,
  '!contratos': cmdContratos,
  '!contrato': cmdContratos,
  '!marcos': cmdBestiario,
  '!gloria': cmdGloria,
  '!alquimia': cmdAlquimia,
  '!elixir': cmdElixir,
  '!elixires': cmdElixir,
  '!banco': cmdBanco,
  '!pagar': cmdPagar,
  '!rankings': cmdRankings,
  '!poder': cmdPoder,
}

export function instalarV1(COMANDOS) {
  let ok = 0
  for (const [nome, fn] of Object.entries(NOVOS)) {
    if (Object.hasOwn(COMANDOS, nome)) {
      console.log(`[MDS V1] ${nome} já existe no bot; mantive o original.`)
      continue
    }
    COMANDOS[nome] = seguro(nome, fn)
    ok += 1
  }
  if (typeof COMANDOS['!cacar'] === 'function') {
    COMANDOS['!cacar'] = envolverCacar(COMANDOS['!cacar'])
  } else {
    console.log('[MDS V1] aviso: !cacar não encontrado, bestiário e contratos não vão avançar.')
  }
  console.log(`[MDS V1] ✅ carregado (${ok} comandos novos)`)
}
