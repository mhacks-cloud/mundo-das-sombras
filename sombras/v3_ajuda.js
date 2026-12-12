// MDS AJUDA POR CATEGORIA: !ajuda combate | pets | dimensoes | economia | social | extras | admin  (so mostra comandos que existem no seu bot)
import { ehAdmin } from './admin.js'
const L = '━━━━━━━━━━━━━━━━━━'
const CATS = {
  combate: ['⚔️ COMBATE', [['!cacar', 'caçar monstros (XP, ouro e drops)'], ['!dungeon', 'dungeons com chefe'], ['!torre', 'torre de andares'], ['!duelar', 'duelo PvP'], ['!arena', 'ranking de PvP'], ['!chefao', 'chefe de mundo'], ['!hardcore', 'torre hardcore'], ['!skill', 'habilidades'], ['!passiva', 'passivas'], ['!curar', 'curar'], ['!descansar', 'recuperar vida']]],
  pets: ['🐾 PETS E OVOS', [['!pet', 'seu pet (treinar, trocar, adotar)'], ['!ovo', 'ovos e incubadora'], ['!ovo ninho', 'ovo grátis do dia'], ['!ovo chocar', 'abrir ovos prontos'], ['!ovo fundir', '4 ovos viram 1 melhor'], ['!rinha', 'duelo de pets']]],
  dimensoes: ['🌀 DIMENSÕES', [['!dimensao', 'masmorras dimensionais'], ['!senhor', 'chefe dimensional'], ['!infinita', 'dimensão infinita'], ['!setdim', 'sets dimensionais'], ['!cartas', 'álbum de cartas'], ['!talentos', 'árvore de talentos'], ['!passe', 'passe de batalha'], ['!conqdim', 'conquistas das dimensões'], ['!semana', 'ranking da semana']]],
  economia: ['💰 ECONOMIA', [['!loja', 'comprar itens'], ['!vender', 'vender itens'], ['!inventario', 'sua mochila'], ['!equipar', 'equipar item'], ['!forja', 'forjar'], ['!runa', 'runas e encantamentos'], ['!pescar', 'pescaria'], ['!minerar', 'mineração'], ['!troca', 'trocar itens e ouro com outro jogador'], ['!daily', 'prêmio diário'], ['!diarias', 'missões diárias']]],
  social: ['👥 SOCIAL', [['!perfil', 'seu cartão'], ['!status', 'seus atributos'], ['!ranking', 'top jogadores'], ['!guilda', 'guildas'], ['!convite', 'convidar amigos'], ['!skin', 'skins animadas do !p'], ['!visual', 'personalizar o !p inteiro'], ['!borda', 'trocar a borda do !p'], ['!titulo', 'trocar título'], ['!conquistas', 'conquistas']]],
  extras: ['✨ EXTRAS', [['!renascer', 'renascer e ganhar estrelas'], ['!clima', 'clima do mundo'], ['!guia', 'passo a passo do jogo'], ['!natal', 'evento de Natal'], ['!advento', 'calendário do advento'], ['!arvore', 'árvore de Natal'], ['!eventos', 'eventos ativos']]],
  admin: ['👑 ADMIN', [['!dar', 'dar ouro/xp/item'], ['!curar', 'curar jogador'], ['!anunciar', 'anúncio no grupo'], ['!eventoxp', 'evento de XP'], ['!eventodrop', 'evento de drops'], ['!climaadmin', 'forçar clima'], ['!renadmin', 'estrelas do renascer'], ['!dimadmin', 'admin das dimensões'], ['!presentear', 'presentear'], ['!espiar', 'ver jogador']]],
}
export function montar(COMANDOS, cat) {
  const c = CATS[cat]; if (!c) return null
  const lin = c[1].filter(([cmd]) => COMANDOS[cmd.split(' ')[0]]).map(([cmd, d]) => `• *${cmd}* — ${d}`)
  return `${c[0]}\n${L}\n${lin.join('\n') || '_nada disponível_'}\n${L}\nOutras categorias: *!ajuda ${Object.keys(CATS).filter((k) => k !== cat && k !== 'admin').join(' | ')}*`
}
function envolver(COMANDOS) {
  for (const nome of ['!ajuda', '!comandos']) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__ajuda) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const a = String(ctx.args?.[0] || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      const mapa = { dimensao: 'dimensoes', dimensoes: 'dimensoes', dim: 'dimensoes', pet: 'pets', pets: 'pets', ovos: 'pets', loja: 'economia', economia: 'economia', ouro: 'economia', batalha: 'combate', combate: 'combate', pvp: 'combate', social: 'social', perfil: 'social', extras: 'extras', extra: 'extras', admin: 'admin' }
      const cat = mapa[a]
      if (cat) { if (cat === 'admin' && !ehAdmin(ctx.id)) return '⛔ Só administradores.'; return montar(COMANDOS, cat) }
      const r = await orig(ctx)
      return typeof r === 'string' ? r + `\n\n📂 *Por categoria:* !ajuda combate · pets · dimensoes · economia · social · extras` : r
    }, orig, { __ajuda: true })
  }
}
export function instalarAjuda(COMANDOS) { for (const ms of [2000, 12000, 70000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.() }
export const _t = { montar, envolver, CATS }
