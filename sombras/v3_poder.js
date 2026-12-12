// MDS PODER - calcula o poder (FC) pelo que o personagem REALMENTE vale em combate
// Antes: usava so os numeros "crus" (ataque, defesa...). Agora usa os atributos efetivos (arma de classe, INT do mago,
// passiva, pet), conta equipamento de classe/corrompido, aprimoramento e nivel. Ajuste os pesos aqui.
import { ITENS } from './loja.js'
import { buscarJogador, todosJogadores } from './banco.js'
import { aplicarPassivaAtributos } from './passivas.js'
import { bonusPet } from './pets.js'
import { bonusArma, fcEquipamentos, fmt } from './poder.js'

// ===== PESOS =====
const PESO = { atk: 2, def: 1.5, agi: 1, hp: 1 / 5, mp: 1 / 10 }
const POR_NIVEL = 10                  // cada nivel vale 10 de poder (o teto e 200 = 2.000)
const POR_APRIMORO = 25               // cada +1 de aprimoramento
const MARCOS_APRIMORO = { 10: 150, 20: 400, 30: 1000 } // bonus extra por marco, por peca
const MULT_CLASSE = { corrompido: 2.5, alto: 1, comum: 0.5, forja: 0.3 } // % do bonus do item que vira poder
const FORA_DA_CLASSE = 0.3            // item de outra classe vale so isso

function efetivos(j) {
  const p = bonusPet(j) || {}
  const base = { atk: (j.ataque || 0) + (p.atk || 0), def: (j.defesa || 0) + (p.def || 0), agi: (j.agilidade || 0) + (p.agi || 0) }
  const a = bonusArma(j, base)
  base.atk += a.atk; base.def += a.def; base.agi += a.agi
  return aplicarPassivaAtributos(j, base)
}

function fcClasse(j) {
  let t = 0
  for (const k of Object.values(j.equip || {})) {
    const it = typeof k === 'string' ? ITENS[k] : null
    if (!it || it.raridade || /\[(raro|épico|epico|lendário|lendario|mítico|mitico|divino)\]/i.test(it.nome || '')) continue // esses ja contam na FC por raridade
    let m = 0
    if (it.corrompido) m = MULT_CLASSE.corrompido
    else if (it.classe) m = (it.fatorClasse || 1.2) >= 1.5 ? MULT_CLASSE.alto : MULT_CLASSE.comum
    else if (it.forja) m = MULT_CLASSE.forja
    if (it.classe && it.classe !== j.classe && !(j.classe === 'necromante' && it.classe === 'mago')) m *= FORA_DA_CLASSE
    t += (it.bonus || 0) * m
  }
  return Math.round(t)
}

function fcAprimoro(j) {
  let t = 0
  for (const reg of Object.values(j.aprimoro || {})) {
    const n = reg && Array.isArray(reg.inc) ? reg.inc.length : 0
    t += n * POR_APRIMORO
    for (const [marco, bonus] of Object.entries(MARCOS_APRIMORO)) if (n >= Number(marco)) t += bonus
  }
  return t
}

export function detalhePoder(j) {
  const e = efetivos(j)
  const atributos = Math.round(e.atk * PESO.atk + e.def * PESO.def + e.agi * PESO.agi + (j.hpMax || 0) * PESO.hp + (j.mpMax || 0) * PESO.mp)
  const equip = (fcEquipamentos(j) || 0) + fcClasse(j)
  const aprimoro = fcAprimoro(j)
  const nivel = Math.round(Math.min(j.nivel || 1, 200) * POR_NIVEL)
  return { efetivos: e, atributos, equip, aprimoro, nivel, total: atributos + equip + aprimoro + nivel }
}

globalThis.__poderNovo = (j) => detalhePoder(j).total

async function cmdPoder({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  const d = detalhePoder(j)
  const todos = todosJogadores()
  const acima = todos.filter((x) => detalhePoder(x).total > d.total).length
  const L = '━━━━━━━━━━━━━━━━━━'
  return `💥 *PODER (FC) — ${j.nome}*\n${L}\n🏆 *${fmt(d.total)}*  (#${acima + 1} de ${todos.length})\n${L}\n` +
    `⚔️ Atributos em combate: *${fmt(d.atributos)}*\n   Atq ${fmt(d.efetivos.atk)} · Def ${fmt(d.efetivos.def)} · Agi ${fmt(d.efetivos.agi)} · Vida ${fmt(j.hpMax)}\n` +
    `🛡️ Equipamento (raridade/classe/corrompido): *${fmt(d.equip)}*\n` +
    `🔨 Aprimoramento: *${fmt(d.aprimoro)}*\n` +
    `⭐ Nível ${j.nivel}: *${fmt(d.nivel)}*\n${L}\n` +
    `💡 Sobe usando equipamento da sua classe, aprimorando (+10, +20 e +30 dão bônus extra) e com os equipamentos corrompidos.`
}

export function instalarPoder(COMANDOS) {
  COMANDOS['!poder'] = cmdPoder
  COMANDOS['!fc'] = cmdPoder
}
