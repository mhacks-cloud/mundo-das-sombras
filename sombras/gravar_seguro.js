// Gravação segura de JSON: escreve num arquivo temporário e só depois troca pelo original.
// Se o celular/Termux fechar no meio da gravação, o arquivo antigo continua intacto
// (antes, o arquivo podia ficar cortado e o estado era perdido sem aviso).
import fs from 'fs'

export function gravarJSON(arq, obj, indent) {
  const tmp = arq + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(obj, null, indent))
  fs.renameSync(tmp, arq)
}
