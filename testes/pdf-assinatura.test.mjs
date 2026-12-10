import assert from 'node:assert/strict'
import { createHash, createPublicKey, verify } from 'node:crypto'
import { test } from 'node:test'
import forge from 'node-forge'
import { PDFDocument, PDFName, StandardFonts } from 'pdf-lib'
import { abrirCertificado, assinarPdf, contarAssinaturas } from '../src/motores/pdf/assinatura/index.js'

/** AC de teste + certificado de pessoa física no formato da ICP-Brasil, num .pfx. */
function pfxDeTeste(senha, { algoritmo = '3des' } = {}) {
  const ac = forge.pki.rsa.generateKeyPair(2048)
  const usuario = forge.pki.rsa.generateKeyPair(2048)
  const agora = new Date()
  const certAc = forge.pki.createCertificate()
  certAc.publicKey = ac.publicKey
  certAc.serialNumber = '01'
  certAc.validity.notBefore = new Date(agora.getTime() - 86400000)
  certAc.validity.notAfter = new Date(agora.getTime() + 365 * 86400000)
  const nomeAc = [{ name: 'commonName', value: 'AC Teste Hipotetic' }, { name: 'organizationName', value: 'Teste' }]
  certAc.setSubject(nomeAc)
  certAc.setIssuer(nomeAc)
  certAc.setExtensions([{ name: 'basicConstraints', cA: true }, { name: 'keyUsage', keyCertSign: true, cRLSign: true }])
  certAc.sign(ac.privateKey, forge.md.sha256.create())

  const cert = forge.pki.createCertificate()
  cert.publicKey = usuario.publicKey
  cert.serialNumber = '0a1b2c'
  cert.validity.notBefore = certAc.validity.notBefore
  cert.validity.notAfter = certAc.validity.notAfter
  cert.setSubject([{ name: 'commonName', value: 'JOSÉ DA SILVA:12345678909' }, { name: 'organizationName', value: 'Teste' }])
  cert.setIssuer(nomeAc)
  // otherName 2.16.76.1.3.1: nascimento (8) + CPF (11) + NIS (11) + RG (15) + órgão/UF (6)
  const { asn1 } = forge
  const outro = (oid, texto) =>
    asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, asn1.oidToDer(oid).getBytes()),
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, texto)]),
    ])
  const san = asn1.toDer(asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [outro('2.16.76.1.3.1', `01011990${'12345678909'}${'0'.repeat(11)}${'0'.repeat(15)}SSPSP `)])).getBytes()
  cert.setExtensions([{ name: 'keyUsage', digitalSignature: true, nonRepudiation: true }, { id: '2.5.29.17', value: san }])
  cert.sign(ac.privateKey, forge.md.sha256.create())
  const p12 = forge.pkcs12.toPkcs12Asn1(usuario.privateKey, [cert, certAc], senha, { algorithm: algoritmo })
  const der = asn1.toDer(p12).getBytes()
  return { bytes: Uint8Array.from(der, (c) => c.charCodeAt(0)), certAcPem: forge.pki.certificateToPem(certAc), certPem: forge.pki.certificateToPem(cert) }
}

async function pdfDeTeste({ objectStreams }) {
  const doc = await PDFDocument.create()
  const f = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < 2; i += 1) doc.addPage([595, 842]).drawText(`Contrato, página ${i + 1}`, { x: 72, y: 760, size: 18, font: f })
  return doc.save({ useObjectStreams: objectStreams })
}

/** Confere uma assinatura do PDF: o que ela cobre, o resumo e a assinatura RSA. */
function conferir(bytes, indice, certPem) {
  const texto = Buffer.from(bytes).toString('latin1')
  const faixas = [...texto.matchAll(/\/ByteRange \[(\d+) (\d+) (\d+) (\d+)\]/g)].map((m) => m.slice(1).map(Number))
  const [a, b, c, d] = faixas[indice]
  assert.equal(a, 0)
  assert.equal(texto[b], '<')
  assert.equal(texto[c - 1], '>')
  const coberto = Buffer.concat([Buffer.from(bytes.subarray(a, b)), Buffer.from(bytes.subarray(c, c + d))])
  const der = Buffer.from(texto.slice(b + 1, c - 1).replace(/(00)+$/, ''), 'hex')
  // Lê o CMS: SignerInfo → atributos assinados e assinatura.
  const cms = forge.asn1.fromDer(der.toString('binary'))
  const signedData = cms.value[1].value[0]
  const signerInfo = signedData.value[signedData.value.length - 1].value[0]
  const attrs = signerInfo.value[3]
  const resumo = attrs.value.find((x) => forge.asn1.derToOid(x.value[0].value) === '1.2.840.113549.1.9.4').value[1].value[0].value
  assert.equal(Buffer.from(resumo, 'binary').toString('hex'), createHash('sha256').update(coberto).digest('hex'), 'o resumo é o dos bytes cobertos')
  const comoSet = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SET, true, attrs.value)
  const ok = verify('sha256', Buffer.from(forge.asn1.toDer(comoSet).getBytes(), 'binary'), createPublicKey(certPem), Buffer.from(signerInfo.value[5].value, 'binary'))
  assert.ok(ok, 'a assinatura RSA confere com o certificado')
  return { coberto: d + c - (c - b), total: bytes.length, b, c, d }
}

const SENHA = 'senha-de-teste'
const pfx = pfxDeTeste(SENHA)

test('assinatura: abre o .pfx (3DES) e lê nome, CPF e emissor', async () => {
  const c = await abrirCertificado(pfx.bytes, SENHA)
  assert.equal(c.info.nome, 'JOSÉ DA SILVA')
  assert.equal(c.info.cpf, '123.456.789-09')
  assert.equal(c.info.emissor, 'AC Teste Hipotetic')
  assert.equal(c.cadeia.length, 2)
  assert.equal(c.info.vencido, false)
  await assert.rejects(abrirCertificado(pfx.bytes, 'errada'), /Senha do certificado incorreta/)
})

test('assinatura: .pfx moderno (AES-256) também abre', async () => {
  const moderno = pfxDeTeste('x', { algoritmo: 'aes256' })
  const c = await abrirCertificado(moderno.bytes, 'x')
  assert.equal(c.info.nome, 'JOSÉ DA SILVA')
})

for (const objectStreams of [false, true]) {
  test(`assinatura: PDF com ${objectStreams ? 'xref em stream' : 'tabela xref'} — original intacto, cobre tudo, confere`, async () => {
    const original = await pdfDeTeste({ objectStreams })
    const cert = await abrirCertificado(pfx.bytes, SENHA)
    const assinado = await assinarPdf(original, cert, { visivel: true, pagina: 'ultima', canto: 'inferior-direito', motivo: 'Concordo com o contrato' })
    assert.deepEqual(assinado.subarray(0, original.length), original, 'os bytes originais não mudam')
    const r = conferir(assinado, 0, pfx.certPem)
    assert.equal(r.c + r.d, r.total, 'a assinatura cobre até o fim do arquivo')
    // O PDF abre e tem o campo de assinatura na última página.
    const doc = await PDFDocument.load(assinado, { updateMetadata: false })
    assert.equal(await contarAssinaturas(doc), 1)
    const annots = doc.getPages()[1].node.lookup(PDFName.of('Annots'))
    assert.equal(annots.size(), 1)
  })
}

test('assinatura: assinar de novo mantém a primeira válida', async () => {
  const original = await pdfDeTeste({ objectStreams: true })
  const cert = await abrirCertificado(pfx.bytes, SENHA)
  const uma = await assinarPdf(original, cert, { visivel: true, canto: 'inferior-esquerdo' })
  const duas = await assinarPdf(uma, cert, { visivel: false })
  assert.deepEqual(duas.subarray(0, uma.length), uma)
  conferir(duas, 0, pfx.certPem)
  const r = conferir(duas, 1, pfx.certPem)
  assert.equal(r.c + r.d, duas.length)
  assert.equal(await contarAssinaturas(await PDFDocument.load(duas, { updateMetadata: false })), 2)
})
