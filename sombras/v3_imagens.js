// MDS IMAGENS - banners para: Dungeon (vitoria/derrota), Masmorra (vitoria/derrota), Chefe (spawn/derrotado)
// Nao mexe nas regras do jogo: so troca a mensagem de texto por imagem + legenda quando o resultado combina.
// Para trocar uma imagem, substitua o arquivo em  imagens/eventos/  (mesmo nome, .jpg).
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PASTA = join(dirname(fileURLToPath(import.meta.url)), '..', 'imagens', 'eventos')
const cache = {}
const img = (n) => { if (cache[n] !== undefined) return cache[n]; try { cache[n] = fs.readFileSync(join(PASTA, n + '.jpg')) } catch { cache[n] = null } return cache[n] }
const LIM = 1000                       // acima disso a imagem vai sozinha e o texto vai logo depois

// resultado de COMANDOS (sabemos qual comando foi, entao dungeon e masmorra nao se confundem)
const CMDS = {
  dungeon: { cmds: ['!dungeon', '!dg', '!dungeonsquad'], vit: /DUNGEON CONCLUÍDA/, der: /VOCÊ CAIU|O SQUAD CAIU/ },
  masmorra: { cmds: ['!masmorra', '!mmc'], vit: /MASMORRA CONQUISTADA|MASMORRA CONCLUÍDA/, der: /A MASMORRA VENCEU|VOCÊ CAIU|O SQUAD CAIU/ },
}
// avisos e respostas em texto que passam por sock.sendMessage (spawn de chefe, chefe derrotado)
const SPAWN = /CHEFE DE MUNDO SURGIU|CHEFE MUNDIAL APARECEU|RAID! .*APARECEU|BERKAS INVOCADO/
const DERROTADO = /O CHEFE DE MUNDO CAIU|O CHEFE CAIU!|foi DERROTADO por todos|O VOID FOI DERROTADO|DERROTADO!\*/

let sockUlt = null
async function mandar(sock, jid, buf, texto, opts) {
  if (texto.length <= LIM) return sock.sendMessage(jid, { image: buf, caption: texto }, opts)
  await sock.sendMessage(jid, { image: buf }, opts)
  return sock.sendMessage(jid, { text: texto })
}

export function instalarImagens(COMANDOS) {
  for (const g of Object.values(CMDS)) for (const c of g.cmds) {
    const orig = COMANDOS[c]; if (typeof orig !== 'function') continue
    COMANDOS[c] = async (a) => {
      const r = await orig(a)
      if (typeof r !== 'string') return r
      const alvo = g.vit.test(r) ? (g === CMDS.dungeon ? 'dungeon_vitoria' : 'masmorra_vitoria') : g.der.test(r) ? (g === CMDS.dungeon ? 'dungeon_derrota' : 'masmorra_derrota') : null
      const b = alvo && img(alvo); if (!b) return r
      if (r.length <= LIM) return { imagem: b, legenda: r }
      if (sockUlt && a.jid) { try { await sockUlt.sendMessage(a.jid, { image: b }); return r } catch {} }
      return { imagem: b, legenda: r }
    }
  }
}

const feitos = new WeakSet()
export function hookImagens(sock) {
  try {
    if (!sock || typeof sock.sendMessage !== 'function') return false
    sockUlt = sock
    if (feitos.has(sock)) return false
    feitos.add(sock)
    const orig = sock.sendMessage.bind(sock)
    sock.sendMessage = async (jid, content, ...resto) => {
      try {
        const t = content && typeof content.text === 'string' && !content.image && !content.video && !content.delete && !content.react ? content.text : null
        if (t) {
          const alvo = DERROTADO.test(t) ? 'chefe_derrotado' : SPAWN.test(t) ? 'chefe_spawn' : null
          const b = alvo && img(alvo)
          if (b) {
            if (t.length <= LIM) return await orig(jid, { image: b, caption: t }, ...resto)
            await orig(jid, { image: b }, ...resto)
          }
        }
      } catch (e) { console.log('[imagens]', e?.message) }
      return orig(jid, content, ...resto)
    }
  } catch (e) { console.log('[imagens] hook:', e?.message) }
  return false
}
export const _t = { CMDS, SPAWN, DERROTADO }
