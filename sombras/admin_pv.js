// Comandos de admin usados no privado (PV) do bot
import { ehAdmin } from './admin.js'
import { enviarParaGrupos } from './anuncios.js'

const CMDS_PV = /^!(anunciar|pvid)(\s|$)/i

export function ehComandoPV(jid, texto) {
  return typeof jid === 'string' && !jid.endsWith('@g.us') && CMDS_PV.test(texto || '')
}

export async function cmdPvId({ id }) {
  return '🆔 Seu ID aqui no privado: *' + id + '*\n' + (ehAdmin(id) ? '👑 Você é administrador.' : 'Você não é admin.')
}

export async function cmdAnunciar({ id, args, nomeBruto }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const msg = (nomeBruto || (args || []).join(' ')).trim()
  if (!msg) return 'Use: *!anunciar texto*\nEx: !anunciar Hoje à noite tem evento!'
  const n = await enviarParaGrupos('📢 *ANÚNCIO*\n━━━━━━━━━━━━\n' + msg)
  if (!n) return '⚠️ Não consegui enviar: o bot ainda não conhece o grupo. Mande qualquer comando no grupo e tente de novo.'
  return '✅ Anúncio enviado em ' + n + ' grupo(s).'
}
