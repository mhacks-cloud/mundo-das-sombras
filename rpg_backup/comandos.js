import { conta, salvar, numero } from '../slot.js'
import { grupoPermitido } from '../grupos.js'
import { CLASSES, ZONAS, RARIDADES, NIVEL_MAX, INV_MAX, xpNec, custoCura, valorVenda } from './dados.js'
import { novoPersonagem, stats, aplicarRegen, lutar, darXp, recompensa, gerarItem } from './motor.js'
import { pegar, definir, marcar, listar } from './store.js'
import { extras } from './extra.js'
import { guildaCmds } from './guilda.js'
import './bichos.js'

const GRUPO_RPG = (process.env.MDS_GRUPO_2 || 'GRUPO_NAO_CONFIGURADO')
const CD_CACAR_MS = 45000
const CD_MASMORRA_MS = 30 * 60000
const DROP_CACAR = 0.3
const DESCANSO_SALA = 0.2
const SEM_PERSONAGEM = 'Você ainda não tem personagem. Use !classe'

function barra(v, max, n = 10) {
  const p = Math.max(0, Math.min(n, Math.round((v / max) * n)))
  return '▰'.repeat(p) + '▱'.repeat(n - p)
}

function txtItem(it) {
  if (!it) return '_vazio_'
  const R = RARIDADES[it.rar]
  const b = []
  if (it.atk) b.push('+' + it.atk + ' atk')
  if (it.def) b.push('+' + it.def + ' def')
  if (it.hp) b.push('+' + it.hp + ' hp')
  if (it.crit) b.push('+' + (it.crit * 100).toFixed(1) + '% crit')
  return R.emoji + ' ' + it.nome + ' (' + R.nome + ') ' + b.join(' ')
}

function rodape(f, c) {
  const S = stats(f)
  return '\n❤️ ' + barra(f.hp, S.hpMax) + ' ' + f.hp + '/' + S.hpMax + '\n💰 Saldo: *' + c.saldo + '*'
}

function monstroDe(z) {
  return z.monstros[Math.floor(Math.random() * z.monstros.length)]
}

function fichaTexto(f, chave, saldo) {
  const S = stats(f)
  const C = CLASSES[f.classe]
  const z = ZONAS[f.zona]
  const xpLinha = f.nivel >= NIVEL_MAX
    ? '✨ *NÍVEL MÁXIMO*'
    : '✨ ' + barra(f.xp, xpNec(f.nivel)) + ' ' + f.xp + '/' + xpNec(f.nivel)
  return '╔══════════════════╗\n' +
    '  ⚔️ *OTOBETS · RPG*\n' +
    '╚══════════════════╝\n\n' +
    '👤 @' + chave + '\n' +
    C.emoji + ' ' + f.classe.toUpperCase() + ' · Nível *' + f.nivel + '*\n' +
    xpLinha + '\n' +
    '❤️ ' + barra(f.hp, S.hpMax) + ' ' + f.hp + '/' + S.hpMax + '\n' +
    '━━━━━━━━━━━━━━━━━━\n' +
    '⚔️ Ataque ' + S.atk + '  🛡️ Defesa ' + S.def + '  🎯 Crítico ' + Math.round(S.crit * 100) + '%\n' +
    '✨ Habilidade: ' + C.hab.nome + '\n' +
    '━━━━━━━━━━━━━━━━━━\n' +
    '🗡️ ' + txtItem(f.eq.arma) + '\n' +
    '🥋 ' + txtItem(f.eq.armadura) + '\n' +
    '📿 ' + txtItem(f.eq.amuleto) + '\n' +
    '━━━━━━━━━━━━━━━━━━\n' +
    '📍 ' + z.emoji + ' ' + z.nome + '\n' +
    '🏆 Vitórias: ' + f.est.vitorias + '  💀 Derrotas: ' + f.est.derrotas + '  🏰 Masmorras: ' + f.est.masmorras + '\n' +
    '💰 Moedas: *' + saldo + '*'
}

function menu() {
  return '⚔️ *OTOBETS · RPG*\n\n' +
    '!classe  escolher classe\n' +
    '!ficha  !ficha @fulano\n' +
    '!zona  ver e trocar de zona\n' +
    '!cacar  caçar monstros (45s)\n' +
    '!masmorra  2 salas + chefe (30 min)\n' +
    '!inv  !equipar N  !vender N|lixo\n' +
    '!curar  enche a vida por moedas\n' +
    '!toprpg  ranking\n' +
    '!missoes  !boss  !forjar  !guilda\n\n' +
    'As moedas são as mesmas do cassino.'
}

function classe(ctx) {
  const { p, jid, chave, f } = ctx
  if (f) return 'Você já tem personagem. Use !ficha'
  const esc = (p[1] || '').toLowerCase()
  if (!Object.hasOwn(CLASSES, esc)) {
    return '🎭 *ESCOLHA SUA CLASSE*\n\n' +
      Object.entries(CLASSES).map(([n, C]) => C.emoji + ' *' + n + '*: ' + C.desc + ' (' + C.hab.nome + ')').join('\n') +
      '\n\nUse: !classe guerreiro\nA escolha é definitiva!'
  }
  definir(jid, chave, novoPersonagem(esc))
  return '🎉 @' + chave + ' virou ' + CLASSES[esc].emoji + ' *' + esc + '*!\nUse !cacar pra começar a aventura.'
}

function ficha(ctx) {
  const { m, jid, chave, f } = ctx
  const ci = m.extendedTextMessage?.contextInfo
  const alvoJid = ci?.mentionedJid?.[0] || ci?.participant || null
  const k = alvoJid ? numero(alvoJid) : chave
  const alvo = alvoJid ? pegar(jid, k) : f
  if (!alvo) return alvoJid ? 'Essa pessoa ainda não tem personagem.' : SEM_PERSONAGEM
  aplicarRegen(alvo)
  if (alvoJid) ctx.ids = [alvoJid]
  return fichaTexto(alvo, k, conta(jid, k, alvoJid).saldo)
}

function zona(ctx) {
  const { p, f } = ctx
  const n = parseInt(p[1])
  if (!Number.isInteger(n)) {
    return '🗺️ *ZONAS*\n\n' +
      ZONAS.map((z, i) =>
        (i === f.zona ? '➡️ ' : '    ') + (i + 1) + '. ' + z.emoji + ' ' + z.nome + ' · nv ' + z.nivelMin + (f.nivel < z.nivelMin ? ' 🔒' : '')
      ).join('\n') +
      '\n\nUse !zona 2 pra viajar.\nMasmorra recomendada: nível da zona + 3.'
  }
  if (n < 1 || n > ZONAS.length) return 'Essa zona não existe.'
  const z = ZONAS[n - 1]
  if (f.nivel < z.nivelMin) return '🔒 ' + z.nome + ' exige nível ' + z.nivelMin + '. Você é nível ' + f.nivel + '.'
  f.zona = n - 1
  return '📍 Você viajou para ' + z.emoji + ' *' + z.nome + '*.'
}

function dropar(f, c, z, bonus) {
  const it = gerarItem(z.tier, Math.random, bonus)
  if (f.est.melhorDrop === null || it.rar > f.est.melhorDrop) f.est.melhorDrop = it.rar
  if (f.inv.length >= INV_MAX) {
    const v = valorVenda(it)
    c.saldo += v
    return '\n🎁 Drop: ' + txtItem(it) + '\n📦 Inventário cheio, vendido por ' + v + ' moedas.'
  }
  f.inv.push(it)
  return '\n🎁 *DROP!* ' + txtItem(it) + '\n📦 Item #' + f.inv.length + ' (!equipar ' + f.inv.length + ')'
}

function cacar(ctx) {
  const { f, c, chave, S } = ctx
  const agora = Date.now()
  const falta = CD_CACAR_MS - (agora - f.ultimaCaca)
  if (falta > 0) return '⏳ Descansando. Volte em *' + Math.ceil(falta / 1000) + 's*.'
  if (f.hp < S.hpMax * 0.2) {
    return '🩸 Ferido demais. Use !curar (' + custoCura(f.nivel) + ' moedas) ou espere a vida voltar.' + rodape(f, c)
  }
  f.ultimaCaca = agora
  const z = ZONAS[f.zona]
  const C = CLASSES[f.classe]
  const mon = monstroDe(z)
  const r = lutar(S, f.hp, f.classe, mon)
  f.hp = r.hp
  f.regenEm = agora
  let t = '⚔️ *CAÇADA* · ' + z.emoji + ' ' + z.nome + '\n@' + chave + ' vs ' + mon.emoji + ' *' + mon.nome + '*\n'
  t += '🔁 ' + r.turnos + ' turnos' + (r.habs ? ' · ✨' + r.habs + 'x ' + C.hab.nome : '') + (r.crits ? ' · 💥' + r.crits + ' crit' : '') + '\n'
  if (r.vitoria) {
    const g = recompensa(f, z, mon)
    c.saldo += g.ouro
    f.est.vitorias++
    f.est.abates++
    f.est.ouroTotal += g.ouro
    const subiu = darXp(f, g.xp)
    t += '\n🏆 *VITÓRIA!* +' + g.xp + ' XP · +' + g.ouro + ' moedas'
    if (subiu) t += '\n🆙 *LEVEL UP!* Nível ' + f.nivel + ' (vida restaurada)'
    if (Math.random() < DROP_CACAR) t += dropar(f, c, z, 0)
  } else if (r.morreu) {
    const multa = Math.min(c.saldo, 5 + f.nivel * 2)
    c.saldo -= multa
    f.est.derrotas++
    f.hp = 1
    t += '\n💀 *DERROTA!* Você desmaiou e perdeu ' + multa + ' moedas.'
  } else {
    t += '\n🏃 A luta se arrastou e você fugiu sem ganhar nada.'
  }
  salvar()
  return t + rodape(f, c)
}

function masmorra(ctx) {
  const { f, c, chave, S } = ctx
  const agora = Date.now()
  const falta = CD_MASMORRA_MS - (agora - f.ultimaMasmorra)
  if (falta > 0) return '⏳ A masmorra está fechada. Volte em *' + Math.ceil(falta / 60000) + ' min*.'
  if (f.hp < S.hpMax * 0.5) return 'Entre na masmorra com pelo menos 50% de vida. Use !curar.' + rodape(f, c)
  f.ultimaMasmorra = agora
  const z = ZONAS[f.zona]
  const fila = [monstroDe(z), monstroDe(z), z.chefe]
  let t = '🏰 *MASMORRA* · ' + z.emoji + ' ' + z.nome + '\n@' + chave + ' entrou (recomendado: nível ' + (z.nivelMin + 3) + ')\n\n'
  let xp = 0
  let ouro = 0
  let venceu = true
  for (let i = 0; i < fila.length; i++) {
    const mon = fila[i]
    const chefe = i === fila.length - 1
    const r = lutar(S, f.hp, f.classe, mon)
    f.hp = r.hp
    if (r.vitoria) {
      const g = recompensa(f, z, mon, chefe ? 2.5 : 1)
      xp += g.xp
      ouro += g.ouro
      t += '✅ ' + mon.emoji + ' ' + mon.nome + ' (❤️ ' + f.hp + ')\n'
      if (!chefe) f.hp = Math.min(S.hpMax, f.hp + Math.round(S.hpMax * DESCANSO_SALA))
    } else {
      venceu = false
      t += (r.morreu ? '💀 Caiu para ' : '🏃 Fugiu de ') + mon.emoji + ' ' + mon.nome + '\n'
      break
    }
  }
  f.regenEm = agora
  if (venceu) {
    ouro = Math.round(ouro * 1.5)
    c.saldo += ouro
    f.est.vitorias++
    f.est.masmorras++
    f.est.ouroTotal += ouro
    const subiu = darXp(f, xp)
    t += '\n🏆 *MASMORRA LIMPA!* +' + xp + ' XP · +' + ouro + ' moedas'
    if (subiu) t += '\n🆙 *LEVEL UP!* Nível ' + f.nivel
    t += dropar(f, c, z, 1.5)
  } else {
    const multa = Math.min(c.saldo, 10 + f.nivel * 4)
    c.saldo -= multa
    f.est.derrotas++
    if (f.hp <= 0) f.hp = 1
    t += '\n💀 Você foi expulso da masmorra e perdeu ' + multa + ' moedas.'
  }
  salvar()
  return t + rodape(f, c)
}

function curar(ctx) {
  const { f, c, S } = ctx
  if (f.hp >= S.hpMax) return '❤️ Sua vida já está cheia.'
  const custo = custoCura(f.nivel)
  if (c.saldo < custo) return 'Você precisa de ' + custo + ' moedas pra curar. Ou espere a vida voltar sozinha.'
  c.saldo -= custo
  f.hp = S.hpMax
  f.regenEm = Date.now()
  salvar()
  return '💊 Curado por ' + custo + ' moedas!' + rodape(f, c)
}

function inv(ctx) {
  const { f } = ctx
  if (!f.inv.length) return '📦 Inventário vazio. Cace monstros pra conseguir itens!'
  return '📦 *INVENTÁRIO* (' + f.inv.length + '/' + INV_MAX + ')\n\n' +
    f.inv.map((it, i) => (i + 1) + '. ' + txtItem(it)).join('\n') +
    '\n\n!equipar N · !vender N · !vender lixo (comum e incomum)'
}

function equipar(ctx) {
  const { f, p } = ctx
  const n = parseInt(p[1])
  if (!Number.isInteger(n) || n < 1 || n > f.inv.length) return 'Use: !equipar N (os números estão em !inv)'
  const it = f.inv[n - 1]
  const antigo = f.eq[it.slot]
  f.eq[it.slot] = it
  f.inv.splice(n - 1, 1)
  if (antigo) f.inv.push(antigo)
  const S = stats(f)
  f.hp = Math.min(f.hp, S.hpMax)
  return '✅ Equipado: ' + txtItem(it) + (antigo ? '\n↩️ Guardado: ' + txtItem(antigo) : '') +
    '\n⚔️ Ataque ' + S.atk + ' · 🛡️ Defesa ' + S.def + ' · ❤️ Vida máx ' + S.hpMax + ' · 🎯 Crítico ' + Math.round(S.crit * 100) + '%'
}

function vender(ctx) {
  const { f, c, p } = ctx
  const alvo = (p[1] || '').toLowerCase()
  if (alvo === 'lixo') {
    const lixo = f.inv.filter((it) => it.rar <= 1)
    if (!lixo.length) return 'Você não tem itens comuns ou incomuns pra vender.'
    const total = lixo.reduce((s, it) => s + valorVenda(it), 0)
    f.inv = f.inv.filter((it) => it.rar > 1)
    c.saldo += total
    salvar()
    return '💰 Vendeu ' + lixo.length + ' itens por *' + total + '* moedas.\n💰 Saldo: *' + c.saldo + '*'
  }
  const n = parseInt(alvo)
  if (!Number.isInteger(n) || n < 1 || n > f.inv.length) return 'Use: !vender N ou !vender lixo'
  const it = f.inv[n - 1]
  if (it.rar >= 3 && p[2] !== 'sim') {
    return '⚠️ ' + txtItem(it) + '\nÉ um item valioso. Pra vender mesmo, use: !vender ' + n + ' sim'
  }
  const v = valorVenda(it)
  f.inv.splice(n - 1, 1)
  c.saldo += v
  salvar()
  return '💰 Vendeu ' + txtItem(it) + ' por *' + v + '* moedas.\n💰 Saldo: *' + c.saldo + '*'
}

function top(ctx) {
  const lista = listar(ctx.jid)
    .sort((a, b) => b.f.nivel - a.f.nivel || b.f.xp - a.f.xp)
    .slice(0, 10)
  if (!lista.length) return 'Ninguém criou personagem ainda. Use !classe'
  const med = ['🥇', '🥈', '🥉']
  ctx.ids = lista.map((x) => conta(ctx.jid, x.chave).jid).filter(Boolean)
  return '🏆 *TOP RPG*\n\n' + lista.map((x, i) =>
    (med[i] || (i + 1) + '.') + ' @' + x.chave + ' · nv ' + x.f.nivel + ' ' + CLASSES[x.f.classe].emoji + ' ' + x.f.classe
  ).join('\n')
}

const COMANDOS = {
  '!rpg': { fn: menu },
  '!classe': { fn: classe },
  '!ficha': { fn: ficha },
  '!toprpg': { fn: top },
  '!zona': { fn: zona, pers: true },
  '!cacar': { fn: cacar, pers: true },
  '!masmorra': { fn: masmorra, pers: true },
  '!curar': { fn: curar, pers: true },
  '!inv': { fn: inv, pers: true },
  '!equipar': { fn: equipar, pers: true },
  '!vender': { fn: vender, pers: true },
}

Object.assign(COMANDOS, extras)
Object.assign(COMANDOS, guildaCmds)

export async function rpg(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  const p = texto.split(/\s+/)
  if (!Object.hasOwn(COMANDOS, p[0])) return false
  if (jid !== GRUPO_RPG) return false

  const cmd = COMANDOS[p[0]]
  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const f = pegar(jid, chave)
  const ctx = { m, jid, p, chave, quemJid, c: conta(jid, chave, quemJid), f, S: null, ids: quemJid ? [quemJid] : [] }

  let resposta
  try {
    if (cmd.pers && !f) {
      resposta = SEM_PERSONAGEM
    } else {
      if (f) ctx.S = aplicarRegen(f)
      resposta = cmd.fn(ctx)
      if (f) marcar()
    }
  } catch (e) {
    console.log('Erro no RPG:', e)
    resposta = '❌ Deu erro no RPG. Tente de novo.'
  }
  await sock.sendMessage(jid, { text: resposta, mentions: ctx.ids }, { quoted: msg })
  return true
}
