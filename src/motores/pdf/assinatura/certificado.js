/**
 * Certificado digital A1 (.pfx / .p12): abre com a senha e diz de quem é.
 * Usa o node-forge, que lê também os .pfx antigos do Windows (3DES e RC2),
 * que o WebCrypto não abre. Nada é guardado: a chave fica só na memória.
 */
import { ErroAmigavel } from '../../../nucleo/tarefa.js'
import { t } from '../../../i18n/index.js'

export const carregarForge = async () => {
  const modulo = await import('node-forge')
  return modulo.default ?? modulo
}

/** Bytes (Uint8Array) ⇄ "binary string" do forge. */
export const paraBinario = (u8) => {
  let s = ''
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  return s
}
export const deBinario = (s) => {
  const u8 = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i += 1) u8[i] = s.charCodeAt(i)
  return u8
}

const OID_CPF = '2.16.76.1.3.1' // ICP-Brasil, pessoa física: nascimento(8) + CPF(11) + …
const OID_CNPJ = '2.16.76.1.3.3' // ICP-Brasil, pessoa jurídica: CNPJ(14)
const OID_RESPONSAVEL = '2.16.76.1.3.2' // nome do responsável pela pessoa jurídica

const formatarCpf = (c) => c.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
const formatarCnpj = (c) => c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')

/** CPF, CNPJ e responsável que a ICP-Brasil põe no "nome alternativo" do certificado. */
function dadosIcpBrasil(forge, cert) {
  const ext = cert.extensions.find((e) => e.name === 'subjectAltName')
  const saida = {}
  if (!ext?.value) return saida
  try {
    const seq = forge.asn1.fromDer(ext.value)
    for (const nome of seq.value) {
      // otherName: [0] { type-id OID, [0] EXPLICIT valor }
      if (nome.tagClass !== forge.asn1.Class.CONTEXT_SPECIFIC || nome.type !== 0 || !Array.isArray(nome.value)) continue
      const oid = forge.asn1.derToOid(nome.value[0].value)
      let v = nome.value[1]
      while (v && Array.isArray(v.value)) v = v.value[0]
      const texto = typeof v?.value === 'string' ? v.value : ''
      if (oid === OID_CPF && /^\d{19}/.test(texto)) saida.cpf = formatarCpf(texto.slice(8, 19))
      else if (oid === OID_CNPJ && /^\d{14}/.test(texto)) saida.cnpj = formatarCnpj(texto.slice(0, 14))
      else if (oid === OID_RESPONSAVEL && texto.trim()) saida.responsavel = texto.trim()
    }
  } catch {
    /* nome alternativo em formato inesperado: só não mostramos CPF/CNPJ */
  }
  return saida
}

const campo = (nome, chave) => nome.getField(chave)?.value ?? null

/**
 * Abre o .pfx/.p12. Devolve { forge, chave, certificado, cadeia (forge certs,
 * o do titular primeiro), info: { nome, cpf?, cnpj?, responsavel?, emissor,
 * desde, ate, vencido, aindaNaoVale, icpBrasil } }.
 */
export async function abrirCertificado(bytes, senha) {
  const forge = await carregarForge()
  let p12
  try {
    const asn1 = forge.asn1.fromDer(paraBinario(bytes))
    p12 = forge.pkcs12.pkcs12FromAsn1(asn1, false, senha ?? '')
  } catch (erro) {
    const msg = String(erro?.message ?? '')
    if (/password|mac could not|invalid.*password/i.test(msg)) throw new ErroAmigavel(t('Senha do certificado incorreta.'), 'senha')
    if (/RSAPrivateKey|private key/i.test(msg)) throw new ErroAmigavel(t('A chave deste certificado não é RSA (provavelmente ECDSA), e ainda não conseguimos assinar com ela.'))
    if (/unsupported|not supported/i.test(msg)) throw new ErroAmigavel(t('Este certificado usa uma criptografia que não conseguimos abrir no navegador. Exporte de novo o .pfx (com a chave privada) e tente outra vez.'))
    throw new ErroAmigavel(t('Não foi possível ler o certificado. Escolha o arquivo .pfx ou .p12 do seu certificado A1.'))
  }
  const sacos = (tipo) => Object.values(p12.getBags({ bagType: tipo }))[0] ?? []
  const chaves = [...sacos(forge.pki.oids.pkcs8ShroudedKeyBag), ...sacos(forge.pki.oids.keyBag)].filter((b) => b.key)
  const certs = sacos(forge.pki.oids.certBag).map((b) => b.cert).filter(Boolean)
  if (!chaves.length) {
    const temChaveDesconhecida = [...sacos(forge.pki.oids.pkcs8ShroudedKeyBag), ...sacos(forge.pki.oids.keyBag)].length > 0
    throw new ErroAmigavel(
      temChaveDesconhecida
        ? t('A chave deste certificado não é RSA (provavelmente ECDSA), e ainda não conseguimos assinar com ela.')
        : t('Este arquivo não tem a chave privada. Exporte o certificado “com a chave privada” (.pfx) e tente de novo.'),
    )
  }
  const chave = chaves[0].key
  // O certificado do titular é o que tem a mesma chave pública.
  const titular = certs.find((c) => c.publicKey?.n && c.publicKey.n.equals(chave.n) && c.publicKey.e.equals(chave.e))
  if (!titular) throw new ErroAmigavel(t('O arquivo tem uma chave privada, mas não o certificado dela.'))
  // Cadeia: do titular para cima, seguindo o emissor.
  const cadeia = [titular]
  for (let atual = titular; cadeia.length < 8; ) {
    if (atual.isIssuer(atual)) break
    const pai = certs.find((c) => !cadeia.includes(c) && atual.isIssuer(c))
    if (!pai) break
    cadeia.push(pai)
    atual = pai
  }
  const agora = new Date()
  const icp = dadosIcpBrasil(forge, titular)
  const cn = campo(titular.subject, 'CN') ?? campo(titular.subject, 'O') ?? t('Titular sem nome')
  // Na ICP-Brasil o CN costuma ser "NOME:CPF" ou "EMPRESA:CNPJ".
  const nome = String(cn).replace(/:\d{11,14}$/, '').trim()
  return {
    forge,
    chave,
    certificado: titular,
    cadeia,
    info: {
      nome,
      ...icp,
      emissor: campo(titular.issuer, 'CN') ?? campo(titular.issuer, 'O') ?? '',
      desde: titular.validity.notBefore,
      ate: titular.validity.notAfter,
      vencido: titular.validity.notAfter < agora,
      aindaNaoVale: titular.validity.notBefore > agora,
      icpBrasil: cadeia.some((c) => /ICP-Brasil/i.test(campo(c.subject, 'O') ?? '') || /ICP-Brasil/i.test(campo(c.issuer, 'O') ?? '')),
    },
  }
}
