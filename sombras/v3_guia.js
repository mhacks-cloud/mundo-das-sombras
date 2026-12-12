// MDS GUIA - ajuda para jogador novo. !guia mostra o passo a passo (com o que voce ja fez) e paginas de ajuda por assunto.
//  !guia [combate|itens|dimensoes|extras|social]   · ao concluir os 10 passos: premio unico
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

const L = '━━━━━━━━━━━━━━━━━━'
const sa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const PASSOS = [
  ['Caçar seu primeiro monstro', '!cacar', (j) => Object.keys(j.bestiario || {}).length > 0 || (j.ultimaCaca || 0) > 0],
  ['Equipar uma arma', '!inv e !equipar ID', (j) => !!j.equip?.arma],
  ['Chegar ao nível 5', '!cacar várias vezes', (j) => (j.nivel || 1) >= 5],
  ['Ver suas missões do dia', '!diarias', (j) => !!j.diarias?.dia],
  ['Completar 1 missão diária', '!diarias', (j) => (j.diarias?.feitas?.length || 0) > 0 || (j.diarias?.bau)],
  ['Entrar na Torre', '!torre', (j) => (j.torre?.andar || 0) > 0],
  ['Chegar ao nível 10', '!cacar e dungeons', (j) => (j.nivel || 1) >= 10],
  ['Pescar ou minerar', '!pescar / !minerar', (j) => (j.ativ?.pesca?.total || 0) + (j.ativ?.mineracao?.total || 0) > 0],
  ['Abrir o Passe de Batalha', '!passe', (j) => !!j.passe?.mes],
  ['Chegar ao nível 20', 'continue subindo!', (j) => (j.nivel || 1) >= 20],
]
const PAGINAS = {
  combate: `⚔️ *COMBATE*\n• *!cacar* a cada 2 min: a base do jogo.\n• Vida baixa? *!descansar* ou *!usar pocao_vida*.\n• *!skills* mostra suas habilidades de classe; *!status* seus números.\n• *!torre* sobe andares; *!dungeon* tem chefes e prêmios; *!duelar* é PvP.\n• Elites, lendários e corrompidos aparecem na caçada: perigosos, mas pagam mais.`,
  itens: `🎒 *ITENS*\n• *!inv* mostra a mochila; *!equipar ID* e *!desequipar slot*.\n• *!aprimorar slot* melhora o equipamento com Pedra Bruta.\n• *!loja*, *!comprar*, *!vender*; o *!mercado* é entre jogadores.\n• Runas (*!runas*) dão bônus; *!runa fundir* e *!runa reforjar* melhoram.\n• Peixes e minérios vendem bem no *!vender*.`,
  dimensoes: `🌀 *DIMENSÕES* (nível 62+)\n• *!dimensao* lista as 6 dimensões; *!dimensao entrar N* é uma masmorra de 10 salas.\n• *!senhor* é o chefe mundial que aparece 3x por dia.\n• *!dimensao forja* cria armas dimensionais da sua classe; *!setdim* os sets de armadura.\n• *!cartas* é o álbum de monstros; *!talentos* a árvore de talentos.\n• *!infinita* é a torre sem fim, com ranking semanal.`,
  extras: `🎁 *EXTRAS*\n• *!diarias*: 3 missões por dia e o Baú do Dia.\n• *!passe*: 50 níveis por mês, a trilha VIP dá mais.\n• *!pescar* e *!minerar*: renda extra.\n• *!semana*: placar semanal com prêmios.\n• *!conqdim*: conquistas das dimensões.\n• *!advento*, *!arvore* e *!krampus* no evento de Natal.`,
  social: `👥 *SOCIAL*\n• *!squad* e *!guilda* para jogar em grupo.\n• *!ranking* / *!top* mostram os melhores.\n• *!titulo* troca o título do perfil.\n• *!pet* cuida do seu mascote.\n• Grupos: o RPG roda no grupo principal; chefes têm grupo próprio.`,
}
function texto(j) {
  const f = PASSOS.map((p) => !!p[2](j)), feitos = f.filter(Boolean).length
  const prox = f.findIndex((x) => !x)
  return `📘 *GUIA DO AVENTUREIRO* (${feitos}/${PASSOS.length})\n${L}\n${PASSOS.map((p, i) => `${f[i] ? '✅' : i === prox ? '👉' : '⬜'} ${p[0]}${f[i] ? '' : ` — _${p[1]}_`}`).join('\n')}\n${L}\n${prox < 0 ? '🎉 Guia completo!' : `Próximo passo: *${PASSOS[prox][0]}*`}\n📚 Ajuda por assunto: *!guia combate* · *itens* · *dimensoes* · *extras* · *social*\n${j.guiaPremio ? '' : '🎁 Complete os 10 passos e ganhe um prêmio único!'}`
}
async function cmdGuia({ id, args }) {
  const j = buscarJogador(id); if (!j) return `📘 *BEM-VINDO AO MUNDO DAS SOMBRAS!*\n${L}\nPrimeiro passo: crie seu personagem com *!criar SeuNome*.\nDepois use *!cacar* para lutar e *!guia* para ver os próximos passos.`
  const a = sa(args?.[0]); if (PAGINAS[a]) return PAGINAS[a]
  if (a === 'dimensao') return PAGINAS.dimensoes
  let extra = ''
  if (!j.guiaPremio && PASSOS.every((p) => p[2](j))) {
    j.guiaPremio = Date.now(); j.ouro = (j.ouro || 0) + 50000; j.inventario ??= {}
    for (const [k, q] of [['poeira_gashapon', 5], ['ficha_gashapon', 2], ['pocao_vida_suprema', 3]]) if (ITENS[k]) j.inventario[k] = (j.inventario[k] || 0) + q
    j.titulosExtra ??= []; if (!j.titulosExtra.includes('📘 Aventureiro Experiente')) j.titulosExtra.push('📘 Aventureiro Experiente')
    await salvar(); extra = `\n\n🎁 *GUIA COMPLETO!* +${fmt(50000)} ouro, 5 poeiras, 2 fichas, 3 poções supremas e o título *📘 Aventureiro Experiente*.`
  }
  return texto(j) + extra
}
export function instalarGuia(COMANDOS) { for (const n of ['!guia', '!ajuda', '!tutorial']) if (!COMANDOS[n]) COMANDOS[n] = cmdGuia; COMANDOS['!guia'] = cmdGuia }
export const _t = { texto, PASSOS, cmdGuia }
