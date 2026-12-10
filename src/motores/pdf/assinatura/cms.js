/**
 * A assinatura em si: um CMS SignedData "destacado" (CAdES-BES, o que o
 * PAdES pede), montado à mão em ASN.1 com o node-forge:
 *   - resumo SHA-256 dos bytes do PDF (fora o espaço da própria assinatura);
 *   - atributos assinados: tipo do conteúdo, resumo e o certificado de quem
 *     assina (signingCertificateV2). A data vai no /M do PDF: o PAdES não
 *     quer o atributo signingTime;
 *   - RSA PKCS#1 v1.5 com SHA-256 e a cadeia de certificados junto.
 */
import { deBinario, paraBinario } from './certificado.js'

const OID = {
  data: '1.2.840.113549.1.7.1',
  signedData: '1.2.840.113549.1.7.2',
  contentType: '1.2.840.113549.1.9.3',
  messageDigest: '1.2.840.113549.1.9.4',
  signingCertificateV2: '1.2.840.113549.1.9.16.2.47',
  sha256: '2.16.840.1.101.3.4.2.1',
  rsaEncryption: '1.2.840.113549.1.1.1',
}

/** Uint8Array com o CMS (DER) que assina `dados`. `cadeia[0]` é o certificado de quem assina. */
export function assinarCms(forge, { dados, chave, cadeia }) {
  const { asn1 } = forge
  const U = asn1.Class.UNIVERSAL
  const T = asn1.Type
  const seq = (v) => asn1.create(U, T.SEQUENCE, true, v)
  const set = (v) => asn1.create(U, T.SET, true, v)
  const oid = (o) => asn1.create(U, T.OID, false, asn1.oidToDer(o).getBytes())
  const octetos = (b) => asn1.create(U, T.OCTETSTRING, false, b)
  const inteiro = (n) => asn1.create(U, T.INTEGER, false, String.fromCharCode(n))
  const contexto = (n, v) => asn1.create(asn1.Class.CONTEXT_SPECIFIC, n, true, v)
  const sha256 = (bin) => forge.md.sha256.create().update(bin).digest().getBytes()

  const certAsn1 = cadeia.map((c) => forge.pki.certificateToAsn1(c))
  const titular = certAsn1[0]
  // Emissor e número de série do titular, exatamente como estão no certificado.
  const tbs = titular.value[0]
  const k = tbs.value[0].tagClass === asn1.Class.CONTEXT_SPECIFIC ? 1 : 0
  const serie = () => asn1.fromDer(asn1.toDer(tbs.value[k]))
  const emissor = () => asn1.fromDer(asn1.toDer(tbs.value[k + 2]))
  const algSha256 = () => seq([oid(OID.sha256)])

  const atributos = [
    seq([oid(OID.contentType), set([oid(OID.data)])]),
    seq([oid(OID.messageDigest), set([octetos(sha256(paraBinario(dados)))])]),
    // SigningCertificateV2 { certs { ESSCertIDv2 { certHash, issuerSerial { [4] emissor, série } } } }
    seq([oid(OID.signingCertificateV2), set([seq([seq([seq([octetos(sha256(asn1.toDer(titular).getBytes())), seq([seq([contexto(4, [emissor()])]), serie()])])])])])]),
  ]
  // DER: os itens de um SET OF vão em ordem crescente de bytes.
  const ordenados = atributos.map((a) => asn1.toDer(a).getBytes()).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  // Assina-se o SET de atributos (com a etiqueta de SET, não a [0] do SignerInfo).
  const paraAssinar = asn1.toDer(set(ordenados.map((d) => asn1.fromDer(d)))).getBytes()
  const assinatura = chave.sign(forge.md.sha256.create().update(paraAssinar))

  const signerInfo = seq([
    inteiro(1),
    seq([emissor(), serie()]),
    algSha256(),
    contexto(
      0,
      ordenados.map((d) => asn1.fromDer(d)),
    ),
    seq([oid(OID.rsaEncryption), asn1.create(U, T.NULL, false, '')]),
    octetos(assinatura),
  ])
  const signedData = seq([inteiro(1), set([algSha256()]), seq([oid(OID.data)]), contexto(0, certAsn1), set([signerInfo])])
  return deBinario(asn1.toDer(seq([oid(OID.signedData), contexto(0, [signedData])])).getBytes())
}
