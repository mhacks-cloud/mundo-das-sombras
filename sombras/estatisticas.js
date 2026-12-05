// ESTATISTICAS DE TENTATIVAS (vitoria/derrota e onde caiu)
import fs from 'fs'

const ARQ = process.env.STATS_ARQ || 'dados/estatisticas.json'

function ler() {
  try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch (e) { return {} }
}

function gravar(dados) {
  const tmp = ARQ + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(dados))
  fs.renameSync(tmp, ARQ)
}

export function registrarTentativa(chave, venceu, sala, totalSalas) {
  const dados = ler()
  dados[chave] ??= { entradas: 0, vitorias: 0, quedas: {} }
  const s = dados[chave]
  s.entradas += 1
  if (venceu) {
    s.vitorias += 1
  } else {
    const rotulo = !sala ? 'Desconhecida' : sala > totalSalas ? 'Chefe' : 'Sala ' + sala
    s.quedas[rotulo] = (s.quedas[rotulo] || 0) + 1
  }
  gravar(dados)
}

export function resumoTentativas(chave) {
  const s = ler()[chave]
  if (!s || !s.entradas) return ''
  const pct = Math.round((s.vitorias / s.entradas) * 100)
  let linha = '📊 *Estatísticas:* ' + s.entradas + ' tentativas | ✅ ' + s.vitorias + ' (' + pct + '%) | ❌ ' + (s.entradas - s.vitorias)
  const top = Object.entries(s.quedas).sort((a, b) => b[1] - a[1])[0]
  if (top) linha += '\n💀 Onde mais caem: ' + top[0] + ' (' + top[1] + 'x)'
  return linha
}
