import { readFileSync, writeFileSync } from 'node:fs'
import { conta, salvar } from '../slot.js'
import { CLASSES, ZONAS, RARIDADES, NOMES, INV_MAX, xpNec, valorVenda } from './dados.js'
import { darXp, gerarItem } from './motor.js'
import { pegar, marcar, listar } from './store.js'

function barra(v, max, n = 10) {
  const p = Math.max(0, Math.min(n, Math.round((v / max) * n)))
  return '▰'.repeat(p) + '▱'.repeat(n - p)
}

function txtItem(it) {
  const R = RARIDADES[it.rar]
  const b = []
  if (it.atk) b.push('+' + it.atk + ' atk')
  if (it.def) b.push('+' + it.def + ' def')
  if (it.hp) b.push('+' + it.hp + ' hp')
  if (it.crit) b.push('+' + (it.crit * 100).toFixed(1) + '% crit')
  return R.emoji + ' ' + it.nome + ' (' + R.nome + ') ' + b.join(' ')
}

function guardar(f, c, it) {
  if (f.inv.length >= INV_MAX) {
    const v = valorVenda(it)
    c.saldo += v
    return txtItem(it) + ' (inventário cheio, vendido por ' + v + ')'
  }
  f.inv.push(it)
  return txtItem(it)
}

function montar(slot, rar, tier) {
  const k = tier * RARIDADES[rar].mult
  const it = { slot, rar, tier, nome: NOMES[slot][tier - 1] }
  if (slot === 'arma') {
    it.atk = Math.round(5 * k)
  } else if (slot === 'armadura') {
    it.def = Math.round(2.5 * k)
    it.hp = Math.round(10 * k)
  } else {
    it.crit = Math.round(0.012 * k * 1000) / 1000
    it.atk = Math.round(2 * k)
  }
  return it
}

function diaHoje() {
  return Math.floor((Date.now() - 3 * 3600000) / 86400000)
}

function metas(f) {
  const n = f.nivel
  const xp = (x) => Math.max(10, Math.round(xpNec(n) * x))
  return [
    { nome: 'Derrotar 10 monstros', chave: 'abates', alvo: 10, ouro: 40 + n * 3, xp: xp(0.06) },
    { nome: 'Limpar 1 masmorra', chave: 'masmorras', alvo: 1, ouro: 80 + n * 5, xp: xp(0.1) },
    { nome: 'Ganhar ' + (200 + n * 10) + ' moedas no RPG', chave: 'ouroTotal', alvo: 200 + n * 10, ouro: 50 + n * 3, xp: xp(0.06) },
  ]
}

function missoes(ctx) {
  const { f, c, p } = ctx
  const hoje = diaHoje()
  if (!f.miss || f.miss.dia !== hoje) {
    f.miss = {
      dia: hoje,
      base: { abates: f.est.abates || 0, masmorras: f.est.masmorras || 0, ouroTotal: f.est.ouroTotal || 0 },
      feitas: [false, false, false],
      bonus: false,
    }
  }
  const M = metas(f)
  const prog = M.map((m) => Math.min(m.alvo, (f.est[m.chave] || 0) - f.miss.base[m.chave]))
  let extra = ''
  if ((p[1] || '').toLowerCase() === 'coletar') {
    let n = 0
    M.forEach((m, i) => {
      if (!f.miss.feitas[i] && prog[i] >= m.alvo) {
        f.miss.feitas[i] = true
        c.saldo += m.ouro
        darXp(f, m.xp)
        n++
      }
    })
    if (!n) return 'Nenhuma missão pronta pra coletar ainda. Veja o progresso com !missoes'
    extra = '\n🎁 Coletou ' + n + ' missão(ões)!'
    if (!f.miss.bonus && f.miss.feitas.every(Boolean)) {
      f.miss.bonus = true
      const b = 100 + f.nivel * 5
      c.saldo += b
      extra += '\n🌟 *Bônus por fazer todas:* +' + b + ' moedas!'
    }
    salvar()
  }
  return '📜 *MISSÕES DO DIA*\n\n' + M.map((m, i) =>
    (f.miss.feitas[i] ? '✅' : prog[i] >= m.alvo ? '🎁' : '▫️') + ' ' + m.nome + '\n   ' +
    barra(prog[i], m.alvo) + ' ' + prog[i] + '/' + m.alvo + ' · 💰' + m.ouro + ' ✨' + m.xp + 'xp'
  ).join('\n') + extra + '\n\n!missoes coletar · reseta à meia-noite\n💰 Saldo: *' + c.saldo + '*'
}

function forjar(ctx) {
  const { f, c, p } = ctx
  const ajuda = '⚒️ *FORJA*\nJunte 3 itens da mesma raridade e ganhe 1 da raridade seguinte.\nUse: !forjar 1 2 3 (números do !inv)\nCusto: 30 × (raridade+1) × tier'
  const ns = p.slice(1).map((x) => parseInt(x))
  if (ns.length !== 3 || ns.some((n) => !Number.isInteger(n) || n < 1 || n > f.inv.length) || new Set(ns).size !== 3) return ajuda
  const its = ns.map((n) => f.inv[n - 1])
  const rar = its[0].rar
  if (its.some((i) => i.rar !== rar)) return 'Os 3 itens precisam ter a mesma raridade.'
  if (rar >= RARIDADES.length - 1) return 'Lendário já é o máximo.'
  const tier = Math.max(...its.map((i) => i.tier))
  const custo = 30 * (rar + 1) * tier
  if (c.saldo < custo) return 'Faltam moedas. A forja custa *' + custo + '* e você tem *' + c.saldo + '*.'
  const slot = its[Math.floor(Math.random() * 3)].slot
  f.inv = f.inv.filter((_, i) => !ns.includes(i + 1))
  c.saldo -= custo
  const novo = montar(slot, rar + 1, tier)
  f.inv.push(novo)
  salvar()
  return '⚒️ *FORJA!*\n3 itens viraram:\n' + txtItem(novo) + '\n📦 Item #' + f.inv.length + '\n💸 Custo: ' + custo + '\n💰 Saldo: *' + c.saldo + '*'
}

const ARQ_BOSS = 'rpg_boss.json'
const DURACAO = 2 * 3600000
const CD_INVOCAR = 3 * 3600000
const CD_ATAQUE = 3 * 60000
const BOSSES = [['Titã do Prejuízo', '🗿'], ['Hidra das Dívidas', '🐲'], ['Golem do Pix', '🤖'], ['Kraken do Crash', '🦑'], ['Leviatã do Jackpot', '🐋']]

let bosses = {}
try { bosses = JSON.parse(readFileSync(ARQ_BOSS, 'utf8')) } catch { bosses = {} }

function gravarBoss() {
  try { writeFileSync(ARQ_BOSS, JSON.stringify(bosses)) } catch (e) { console.log(e) }
}

function estado(jid) {
  const b = bosses[jid]
  if (b && b.ativo && Date.now() > b.fim) {
    b.ativo = false
    b.fugiu = true
    b.proximo = Date.now() + CD_INVOCAR
    gravarBoss()
  }
  return bosses[jid] || null
}

function bossTxt(b, ctx) {
  const top = Object.entries(b.dano).sort((x, y) => y[1].dano - x[1].dano).slice(0, 5)
  ctx.ids = top.map(([, v]) => v.jid).filter(Boolean)
  return b.emoji + ' *' + b.nome + '*\n❤️ ' + barra(b.hp, b.hpMax) + ' ' + b.hp + '/' + b.hpMax +
    '\n⏳ Foge em ' + Math.ceil((b.fim - Date.now()) / 60000) + ' min' +
    (top.length ? '\n\n🏅 *Maior dano*\n' + top.map(([k, v], i) => (i + 1) + '. @' + k + ' · ' + v.dano).join('\n') : '') +
    '\n\n!boss atacar'
}

function golpe(S, classe) {
  const C = CLASSES[classe]
  let d = 0
  let crits = 0
  for (let r = 1; r <= 5; r++) {
    const crit = Math.random() < S.crit
    const hab = r === 3
    d += Math.round(S.atk * (hab ? C.hab.mult : 1) * (crit ? 2 : 1) * (0.9 + Math.random() * 0.2))
    if (crit) crits++
  }
  return { d, crits }
}

function finalizar(ctx, b) {
  const { jid } = ctx
  b.ativo = false
  b.proximo = Date.now() + CD_INVOCAR
  const ents = Object.entries(b.dano).sort((x, y) => y[1].dano - x[1].dano)
  const total = ents.reduce((s, [, v]) => s + v.dano, 0) || 1
  const ids = []
  let t = '\n🏆 *BOSS DERROTADO!* ' + b.emoji + ' ' + b.nome + '\n\n'
  ents.forEach(([k, v], i) => {
    const pj = pegar(jid, k)
    const cc = conta(jid, k, v.jid)
    const share = v.dano / total
    const ouro = Math.round(60 + b.nivelMed * 4 + (100 + b.nivelMed * 10) * ents.length * share)
    cc.saldo += ouro
    let linha = (i + 1) + '. @' + k + ' · ' + v.dano + ' dano · +' + ouro + ' moedas'
    if (pj) {
      const xp = Math.round(xpNec(pj.nivel) * 0.15)
      darXp(pj, xp)
      linha += ' · +' + xp + ' XP\n   🎁 ' + guardar(pj, cc, gerarItem(ZONAS[pj.zona].tier, Math.random, i === 0 ? 5 : 2.5))
      marcar()
    }
    if (v.jid) ids.push(v.jid)
    t += linha + '\n'
  })
  salvar()
  ctx.ids = ids
  return t + '\n👑 @' + ents[0][0] + ' foi o MVP e ganhou um item melhor!'
}

function boss(ctx) {
  const { jid, p, f, c, chave, quemJid, S } = ctx
  const sub = (p[1] || '').toLowerCase()
  const b = estado(jid)
  const ativo = b && b.ativo

  if (sub === 'invocar') {
    if (ativo) return 'Já tem um boss na área!\n\n' + bossTxt(b, ctx)
    if (b && b.proximo > Date.now()) return '⏳ A área está calma. O próximo boss pode surgir em *' + Math.ceil((b.proximo - Date.now()) / 60000) + ' min*.'
    if (f.nivel < 3) return 'Invocar o boss exige nível 3.'
    const niveis = listar(jid).map((x) => x.f.nivel).sort((x, y) => y - x).slice(0, 5)
    const soma = niveis.reduce((s, n) => s + n, 0)
    const med = Math.max(1, Math.round(soma / niveis.length))
    const [nome, emoji] = BOSSES[Math.floor(Math.random() * BOSSES.length)]
    const hpMax = Math.max(1500, 500 * soma)
    bosses[jid] = { ativo: true, nome, emoji, hpMax, hp: hpMax, atk: 10 + med * 4, nivelMed: med, fim: Date.now() + DURACAO, dano: {} }
    gravarBoss()
    return '🚨 *UM BOSS APARECEU!* 🚨\n\n' + bossTxt(bosses[jid], ctx) + '\n\nTodo mundo pode atacar! O prêmio é dividido pelo dano causado.'
  }

  if (sub === 'atacar') {
    if (!ativo) return b && b.fugiu ? '💨 O último boss fugiu. Use !boss invocar quando o tempo passar.' : 'Não tem boss agora. Use !boss invocar'
    const falta = CD_ATAQUE - (Date.now() - (f.ultimoBoss || 0))
    if (falta > 0) return '⏳ Recuperando o fôlego. Volte em *' + Math.ceil(falta / 1000) + 's*.'
    if (f.hp < S.hpMax * 0.3) return '🩸 Vida baixa demais pra enfrentar o boss. Use !curar'
    f.ultimoBoss = Date.now()
    const g = golpe(S, f.classe)
    b.hp = Math.max(0, b.hp - g.d)
    const reg = b.dano[chave] || { dano: 0, jid: quemJid }
    reg.dano += g.d
    reg.jid = quemJid || reg.jid
    b.dano[chave] = reg
    const dm = Math.max(1, Math.round(b.atk * (0.9 + Math.random() * 0.2)) - Math.floor(S.def / 2))
    f.hp = Math.max(1, f.hp - dm)
    f.regenEm = Date.now()
    let t = '⚔️ @' + chave + ' atacou ' + b.emoji + ' *' + b.nome + '*\n💥 ' + g.d + ' de dano' + (g.crits ? ' (' + g.crits + ' crit)' : '') + '\n🩸 O boss te acertou: -' + dm + ' vida\n'
    t += b.hp <= 0 ? finalizar(ctx, b) : '\n' + bossTxt(b, ctx)
    gravarBoss()
    return t
  }

  if (ativo) return bossTxt(b, ctx)
  if (b && b.proximo > Date.now()) return '⏳ Sem boss agora. O próximo pode ser invocado em *' + Math.ceil((b.proximo - Date.now()) / 60000) + ' min*.'
  return '🐲 *BOSS DO GRUPO*\n!boss invocar (nível 3+)\n!boss atacar (a cada 3 min)\n\nTodo mundo ataca junto e o prêmio é dividido pelo dano.'
}

export const extras = {
  '!missoes': { fn: missoes, pers: true },
  '!boss': { fn: boss, pers: true },
  '!forjar': { fn: forjar, pers: true },
}
