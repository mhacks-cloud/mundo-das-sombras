// MDS V1 - LIGAÇÃO COM A CAÇADA
// Envolve o !cacar original (sem alterar o arquivo batalha.js) para:
//  • registrar o abate no Bestiário
//  • avançar os Contratos do dia
//  • aplicar bênçãos (Sabedoria/Fortuna) e elixires (Sábio/Fortuna)
// Se qualquer coisa aqui falhar, a caçada original continua valendo normalmente.
import {
  buscarJogador, salvar, estado, fmt, LINHA, subirNiveis,
} from './v1_util.js'
import { registrarAbate, importarHistorico } from './v1_bestiario.js'
import { progredirContratos } from './v1_contratos.js'
import { sincronizarGloria, bonusXpPct, bonusOuroPct } from './v1_gloria.js'
import { bonusBuffXp, bonusBuffOuro } from './v1_alquimia.js'
import { xpMontaria } from './v2_montarias.js'

const RE_NOME = /(\S+) Você enfrentou \*(.+?)\*/
const RE_GANHO = /\+(\d+) XP \| 💰 \+(\d+) ouro/
const RE_CRIT = /🎯 (\d+) crítico/
const RE_TOPO = /\n━+\n⏳ Próxima caçada/

// lê o texto da caçada e devolve o que aconteceu
export function lerCacada(texto) {
  const nome = RE_NOME.exec(texto)
  const ganho = RE_GANHO.exec(texto)
  const crit = RE_CRIT.exec(texto)
  return {
    emoji: nome ? nome[1] : '',
    nome: nome ? nome[2].replace(/\s*☠️.*$/, '').trim() : null,
    vitoria: texto.includes('VITÓRIA!'),
    elite: texto.includes('ELITE!'),
    xp: ganho ? Number(ganho[1]) : 0,
    ouro: ganho ? Number(ganho[2]) : 0,
    criticos: crit ? Number(crit[1]) : 0,
  }
}

export function envolverCacar(original) {
  return async (ctx) => {
    const antes = buscarJogador(ctx.id)?.ultimaCaca
    let info = null
    const resposta = await original({ ...ctx, mdsV1Capturar: evento => { info = evento } })
    try {
      const j = buscarJogador(ctx.id)
      if (!j || typeof resposta !== 'string' || j.ultimaCaca === antes) return resposta
      if (!info?.nome) return resposta

      importarHistorico(j, info.vitoria ? info.nome : null)
      const e = estado(j)
      e.stats.cacadas += 1
      const linhas = []
      let ev = { critico: info.criticos }

      if (info.vitoria) {
        e.stats.vitorias += 1
        e.stats.criticos += info.criticos
        if (info.elite) e.stats.elites += 1
        if ((info.lendario || /\[LEND/i.test(info.nome))) e.stats.lendarios += 1

        // bênçãos e elixires
        const pctXp = bonusXpPct(j) + bonusBuffXp(j)
        const pctOuro = bonusOuroPct(j) + bonusBuffOuro(j)
        const extraXp = Math.floor(info.xp * pctXp)
        const extraOuro = Math.floor(info.ouro * pctOuro)
        if (extraXp > 0 || extraOuro > 0) {
          const nivelAntes = j.nivel
          j.xp += extraXp
          j.ouro += extraOuro
          const subiu = subirNiveis(j)
          linhas.push(`✨ *Bônus:* +${fmt(extraXp)} XP | 💰 +${fmt(extraOuro)} ouro`)
          if (subiu > 0) linhas.push(`🌟 *LEVEL UP!* Nível ${nivelAntes} ➜ *${j.nivel}*`)
        }

        linhas.push(...registrarAbate(j, info.nome, info.emoji))
        linhas.push(...xpMontaria(j, { elite: info.elite, lendario: (info.lendario || /\[LEND/i.test(info.nome)) }))
        ev = {
          vitoria: 1, critico: info.criticos, elite: info.elite ? 1 : 0,
          ouro: info.ouro + extraOuro, xp: info.xp + extraXp,
        }
      }

      linhas.push(...progredirContratos(j, ev))
      const g = sincronizarGloria(j)
      if (g > 0) linhas.push(`💠 +${g} Glória por nível! Veja *!gloria*`)
      await salvar()

      if (!linhas.length) return resposta
      const bloco = `\n${linhas.join('\n')}`
      return RE_TOPO.test(resposta)
        ? resposta.replace(RE_TOPO, (m) => `${bloco}${m}`)
        : resposta + bloco
    } catch (erro) {
      console.log('[MDS V1] erro no gancho da caçada (a caçada original foi mantida):', erro)
      return resposta
    }
  }
}
