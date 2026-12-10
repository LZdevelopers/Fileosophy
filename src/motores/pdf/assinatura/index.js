/**
 * Assinatura digital de PDF com certificado A1 (.pfx/.p12), no padrão PAdES
 * (CAdES destacado), tudo no navegador: o certificado e a senha não saem do
 * aparelho nem ficam guardados.
 */
import { abrirCertificado } from './certificado.js'
import { assinarCms } from './cms.js'
import { bytesCobertos, contarAssinaturas, gravarAssinatura, prepararAssinatura } from './incremental.js'

export { abrirCertificado, contarAssinaturas }

/**
 * Assina `pdf` (Uint8Array) com o certificado aberto por abrirCertificado.
 *   opcoes: { motivo?, local?, visivel, pagina, canto, mostrarDocumento, data? }
 * Devolve os bytes do PDF assinado.
 */
export async function assinarPdf(pdf, certificado, opcoes = {}) {
  const { forge, chave, cadeia, info } = certificado
  // Espaço da assinatura: a cadeia de certificados vai junto, mais a assinatura e os atributos.
  const cadeiaBytes = cadeia.reduce((a, c) => a + forge.asn1.toDer(forge.pki.certificateToAsn1(c)).length(), 0)
  const reservar = cadeiaBytes + Math.ceil(chave.n.bitLength() / 8) + 4096
  const documento = opcoes.mostrarDocumento ? (info.cnpj ? `CNPJ ${info.cnpj}` : info.cpf ? `CPF ${info.cpf}` : null) : null
  const preparo = await prepararAssinatura(pdf, { ...opcoes, nome: info.nome, documento, reservar })
  const der = assinarCms(forge, { dados: bytesCobertos(preparo), chave, cadeia })
  return gravarAssinatura(preparo, der)
}
