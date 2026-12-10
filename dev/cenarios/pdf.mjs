import assert from 'node:assert/strict'
import { createHash, createPublicKey, verify } from 'node:crypto'
import forge from 'node-forge'
import { PDFDocument, PDFName, StandardFonts } from 'pdf-lib'
import { unzipSync } from 'fflate'
import { ajustes, arquivoPdf, enviar, formato, lerPdf, pdfTeste, SVG } from './comum.mjs'

const bytesDoResultado = (t, i = 0) => t.js(`return await __t.bytes(${i})`)

/** Editor de PDF: Páginas → Cabeçalho e rodapé → “Numerar no pé” ({n} / {total}). */
async function numerarNoPe(t) {
  await t.clicar('Páginas')
  await t.js(`document.querySelector('main [data-topico="margens"]').click()`)
  await t.clicar('Numerar no pé')
}
/** Toque (apertar e soltar) num ponto da página n, em frações da largura/altura. */
const tocar = (n, fx, fy, seletor = null) => `const c = document.querySelector('main [data-pagina="${n}"]'); const r = c.getBoundingClientRect()
  const alvo = ${seletor ? `c.querySelector(${JSON.stringify(seletor)})` : 'c'}
  const x = r.left + r.width * ${fx}; const y = r.top + r.height * ${fy}
  alvo.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, button: 0 }))
  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x, clientY: y, button: 0 }))`
/** Arrasta na página n de (fx0, fy0) até (fx1, fy1). */
const arrastarNaPagina = (n, fx0, fy0, fx1, fy1) => `const c = document.querySelector('main [data-pagina="${n}"]'); const r = c.getBoundingClientRect()
  const p = (fx, fy) => ({ bubbles: true, button: 0, clientX: r.left + r.width * fx, clientY: r.top + r.height * fy })
  c.dispatchEvent(new PointerEvent('pointerdown', p(${fx0}, ${fy0})))
  for (let k = 1; k <= 6; k += 1) window.dispatchEvent(new PointerEvent('pointermove', p(${fx0} + (${fx1} - ${fx0}) * k / 6, ${fy0} + (${fy1} - ${fy0}) * k / 6)))
  window.dispatchEvent(new PointerEvent('pointerup', p(${fx1}, ${fy1})))`
/** Onde cada imagem é desenhada na página 1: matriz [a, b, c, d, e, f] (pdf.js). */
async function imagensDaPagina(bytes) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const d = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, verbosity: 0 }).promise
  const ops = await (await d.getPage(1)).getOperatorList()
  const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]]
  let ctm = [1, 0, 0, 1, 0, 0]
  const pilha = []
  const saida = []
  ops.fnArray.forEach((fn, i) => {
    const a = ops.argsArray[i]
    if (fn === pdfjs.OPS.save) pilha.push(ctm)
    else if (fn === pdfjs.OPS.restore) ctm = pilha.pop() ?? ctm
    else if (fn === pdfjs.OPS.transform) ctm = mul(a, ctm)
    else if (fn === pdfjs.OPS.paintImageXObject || fn === pdfjs.OPS.paintInlineImageXObject) saida.push(ctm.map((v) => Math.round(v * 10) / 10))
  })
  return saida
}
/** Texto da página 1 com a posição de cada pedaço (pdf.js). */
async function itensDaPagina(bytes) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const d = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, verbosity: 0 }).promise
  const c = await (await d.getPage(1)).getTextContent()
  return c.items.filter((i) => i.str.trim()).map((i) => ({ t: i.str, x: Math.round(i.transform[4] * 10) / 10, y: Math.round(i.transform[5] * 10) / 10 }))
}
/** Arquivo do resultado (ZIP de escritório) aberto: { caminho → texto }. */
async function zipDoResultado(t) {
  const z = unzipSync(new Uint8Array(await bytesDoResultado(t)))
  return { nomes: Object.keys(z), texto: (c) => (z[c] ? Buffer.from(z[c]).toString('utf8') : null), bruto: z }
}
/** PDF com uma tabela (cabeçalho em negrito centralizado, bordas) e um parágrafo. */
async function pdfTabela() {
  const doc = await PDFDocument.create()
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const p = doc.addPage([595.28, 841.89])
  p.drawText('Relatorio de vendas', { x: 72, y: 760, size: 20, font: negrito })
  const col = [72, 250, 400, 540]
  ;['Produto', 'Qtd', 'Valor'].forEach((t, k) => p.drawText(t, { x: (col[k] + col[k + 1]) / 2 - negrito.widthOfTextAtSize(t, 10) / 2, y: 700, size: 10, font: negrito }))
  ;[['Caneta', '10', 'R$ 5,00'], ['Caderno', '3', 'R$ 1.234,50']].forEach((l, i) => l.forEach((t, k) => p.drawText(t, { x: col[k] + 5, y: 680 - i * 20, size: 10, font: helv })))
  for (let i = 0; i <= 3; i += 1) p.drawLine({ start: { x: 72, y: 714 - i * 20 }, end: { x: 540, y: 714 - i * 20 }, thickness: 0.75 })
  p.drawText('Observacao final depois da tabela.', { x: 72, y: 600, size: 12, font: helv })
  return Buffer.from(await doc.save()).toString('base64')
}
/** PNG gerado na página (bytes). */
const pngNaPagina = (w, h, desenho) => `const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h}; const x = c.getContext('2d')
  ${desenho}
  return [...new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer())]`

/** .pfx (3DES, como o do Windows) com AC de teste e certificado no formato ICP-Brasil. */
function pfxDeTeste(senha) {
  const ac = forge.pki.rsa.generateKeyPair(2048)
  const eu = forge.pki.rsa.generateKeyPair(2048)
  const nomeAc = [{ name: 'commonName', value: 'AC Teste' }, { name: 'organizationName', value: 'ICP-Brasil' }]
  const certAc = forge.pki.createCertificate()
  Object.assign(certAc, { publicKey: ac.publicKey, serialNumber: '01' })
  certAc.validity.notBefore = new Date(Date.now() - 86400000)
  certAc.validity.notAfter = new Date(Date.now() + 86400000 * 30)
  certAc.setSubject(nomeAc)
  certAc.setIssuer(nomeAc)
  certAc.setExtensions([{ name: 'basicConstraints', cA: true }])
  certAc.sign(ac.privateKey, forge.md.sha256.create())
  const cert = forge.pki.createCertificate()
  Object.assign(cert, { publicKey: eu.publicKey, serialNumber: '02' })
  cert.validity.notBefore = certAc.validity.notBefore
  cert.validity.notAfter = certAc.validity.notAfter
  cert.setSubject([{ name: 'commonName', value: 'ANA TESTE:11122233396' }, { name: 'organizationName', value: 'ICP-Brasil' }])
  cert.setIssuer(nomeAc)
  cert.sign(ac.privateKey, forge.md.sha256.create())
  const der = forge.asn1.toDer(forge.pkcs12.toPkcs12Asn1(eu.privateKey, [cert, certAc], senha, { algorithm: '3des' })).getBytes()
  return { base64: Buffer.from(der, 'binary').toString('base64'), certPem: forge.pki.certificateToPem(cert) }
}

/** Confere a última assinatura do PDF: cobre o arquivo todo, o resumo bate e a RSA confere. */
function conferirAssinatura(bytes, certPem) {
  const texto = Buffer.from(bytes).toString('latin1')
  const [a, b, c, d] = [...texto.matchAll(/\/ByteRange \[(\d+) (\d+) (\d+) (\d+)\]/g)].pop().slice(1).map(Number)
  assert.equal(a, 0)
  assert.equal(c + d, bytes.length, 'cobre até o fim do arquivo')
  const coberto = Buffer.concat([Buffer.from(bytes.slice(0, b)), Buffer.from(bytes.slice(c, c + d))])
  const cms = forge.asn1.fromDer(Buffer.from(texto.slice(b + 1, c - 1).replace(/(00)+$/, ''), 'hex').toString('binary'))
  const sd = cms.value[1].value[0]
  const si = sd.value[sd.value.length - 1].value[0]
  const resumo = si.value[3].value.find((x) => forge.asn1.derToOid(x.value[0].value) === '1.2.840.113549.1.9.4').value[1].value[0].value
  assert.equal(Buffer.from(resumo, 'binary').toString('hex'), createHash('sha256').update(coberto).digest('hex'))
  const atributos = Buffer.from(forge.asn1.toDer(forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SET, true, si.value[3].value)).getBytes(), 'binary')
  assert.ok(verify('sha256', atributos, createPublicKey(certPem), Buffer.from(si.value[5].value, 'binary')), 'a assinatura RSA confere')
}

export default [
  {
    nome: 'pdf/editor: unir 2 + 3 páginas na ordem (endereço antigo /pdf/unir)',
    pagina: '/pdf/unir',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(2, { prefixo: 'Alfa' }), 'a.pdf')}, ${arquivoPdf(await pdfTeste(3, { prefixo: 'Beta' }), 'b.pdf')}])`)
      await t.aguardar('document.querySelectorAll("main ol[aria-label=\\"Ordem das páginas\\"] > li").length === 5', 15000)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.equal(r.paginas, 5)
      assert.ok(r.textos[0].includes('Alfa 1') && r.textos[2].includes('Beta 1'), r.textos.join(' | '))
    },
  },
  {
    nome: 'pdf/editor: dividir em cada página e a cada 2 páginas',
    pagina: '/pdf/dividir',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(3))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('Baixar')
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('Um PDF por página')).click()")
      await t.confirmarBaixar()
      await t.aguardarResultado()
      assert.equal((await t.js('return await __t.resultados()')).length, 3)
      await t.clicar('Ajustar e refazer')
      await t.clicar('Baixar')
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('A cada N páginas')).click()")
      await t.js("__t.digitar('Páginas em cada parte', '2')")
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const rs = await t.js('return await __t.resultados()')
      assert.equal(rs.length, 2)
      assert.ok(rs[0].nome.endsWith('-parte-1.pdf'), rs[0].nome)
      assert.equal((await lerPdf(await bytesDoResultado(t, 0))).paginas, 2)
      assert.equal((await lerPdf(await bytesDoResultado(t, 1))).paginas, 1)
    },
  },
  {
    nome: 'pdf/editor: extrair 3 e 1, nessa ordem',
    pagina: '/pdf/dividir',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(3))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('Baixar')
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('Digitar')).click()")
      await t.js("__t.digitar('Páginas', '3, 1')")
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('Um PDF')).click()")
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.equal(r.paginas, 2)
      assert.ok(r.textos[0].includes('Pagina 3') && r.textos[1].includes('Pagina 1'), r.textos.join(' | '))
    },
  },
  {
    nome: 'converter: PDF de 2 páginas → JPG (ZIP com uma por página)',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTeste(2))}]`)
      await formato(t, 'JPG')
      await t.clicar('Converter')
      await t.aguardarResultado()
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'zip')
      const zip = unzipSync(new Uint8Array(await bytesDoResultado(t)))
      const nomes = Object.keys(zip).sort()
      assert.deepEqual(nomes, ['doc-pagina-1.jpg', 'doc-pagina-2.jpg'])
      assert.ok(nomes.every((n) => zip[n][0] === 0xff && zip[n][1] === 0xd8), 'as páginas deveriam ser JPEG')
    },
  },
  {
    nome: 'converter: 2 imagens juntas em um PDF A4',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[__t.arquivo(await __t.imagem(800, 600, 'image/jpeg'), 'a.jpg'), __t.arquivo(await __t.imagem(400, 700), 'b.png')]`)
      await formato(t, 'PDF', null)
      await t.js("[...document.querySelectorAll('main label')].find((l) => l.textContent.startsWith('Juntar as imagens')).click()")
      await t.clicar('Converter')
      await t.aguardarResultado()
      assert.equal((await t.js('return await __t.resultados()')).length, 1)
      const r = await lerPdf(await bytesDoResultado(t))
      assert.equal(r.paginas, 2)
      const { width, height } = r.doc.getPage(0).getSize()
      assert.deepEqual([Math.round(width), Math.round(height)], [842, 595], 'a 1ª imagem é deitada: A4 paisagem')
    },
  },
  {
    nome: 'converter: PDF para TXT',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTeste(2))}]`)
      await formato(t, 'TXT')
      await t.clicar('Converter')
      await t.aguardarResultado()
      const texto = await t.js('return await __t.texto()')
      assert.ok(texto.includes('Pagina 1') && texto.includes('Pagina 2'), texto)
    },
  },
  {
    nome: 'pdf/editor: numerar, “2 / 3” na página 2',
    pagina: '/pdf/numerar-marca-dagua',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(3))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await numerarNoPe(t)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.ok(r.textos[1].includes('2 / 3'), r.textos[1])
    },
  },
  {
    nome: 'pdf/editor: marca d’água em todas as páginas',
    pagina: '/pdf/numerar-marca-dagua',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(2))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('Páginas')
      await t.js("document.querySelector('main [data-topico=\"marca\"]').click()")
      await t.js("[...document.querySelectorAll('main label')].find((l) => l.textContent.trim() === 'Escrever em todas as páginas').click()")
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.ok(
        r.textos.every((x) => x.includes('CONFIDENCIAL')),
        r.textos.join(' | '),
      )
    },
  },
  {
    nome: 'pdf/senha: proteger (AES-256) e remover com senha errada e certa',
    pagina: '/pdf/senha',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTeste(3))}]`)
      await t.js(`__t.digitar('Senha para abrir', 'segredo1'); __t.digitar('Repita a senha', 'segredo1')`)
      await t.clicar('Proteger PDF')
      await t.aguardarResultado()
      const protegido = await bytesDoResultado(t)
      assert.ok(Buffer.from(protegido).includes('/Encrypt'), 'deveria estar criptografado')

      await t.navegar('/pdf/senha')
      await t.clicar('Remover senha')
      await enviar(t, `[${arquivoPdf(Buffer.from(protegido).toString('base64'), 'protegido.pdf')}]`)
      await t.js(`__t.digitar('Senha do PDF', 'errada')`)
      await t.clicar('Desbloquear')
      await t.aguardar('document.querySelector("[role=alert]")?.textContent.includes("Senha incorreta")', 30000)
      await t.js(`__t.digitar('Senha do PDF', 'segredo1')`)
      await t.clicar('Desbloquear')
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.ok(!r.cifrado, 'ainda criptografado')
      assert.equal(r.paginas, 3)
    },
  },
  {
    nome: 'pdf/comprimir: foto grande recomprimida, texto preservado',
    pagina: '/pdf/comprimir',
    async executar(t) {
      const jpg = await t.js(`return [...new Uint8Array(await (await __t.imagem(3000, 2000, 'image/jpeg', { qualidade: 0.98 })).arrayBuffer())]`)
      const doc = await PDFDocument.create()
      const img = await doc.embedJpg(new Uint8Array(jpg))
      const p = doc.addPage([595, 842])
      p.drawImage(img, { x: 20, y: 400, width: 555, height: 370 })
      p.drawText('Texto que deve continuar', { x: 40, y: 100, size: 20, font: await doc.embedFont(StandardFonts.Helvetica) })
      const original = Buffer.from(await doc.save())
      await enviar(t, `[${arquivoPdf(original.toString('base64'), 'foto.pdf')}]`)
      await t.clicar('Comprimir PDF')
      await t.aguardarResultado()
      const bytes = await bytesDoResultado(t)
      assert.ok(bytes.length < original.length * 0.6, `pouca redução: ${bytes.length} de ${original.length}`)
      assert.ok((await lerPdf(bytes)).textos[0].includes('Texto que deve continuar'))
    },
  },
  {
    nome: 'pdf/comprimir: sob medida reduz as fotos até o DPI e tira anexos e dados privados',
    pagina: '/pdf/comprimir',
    async executar(t) {
      const jpg = await t.js(`return [...new Uint8Array(await (await __t.imagem(3000, 2000, 'image/jpeg', { qualidade: 0.95 })).arrayBuffer())]`)
      const doc = await PDFDocument.create()
      const img = await doc.embedJpg(new Uint8Array(jpg))
      const p = doc.addPage([595, 842])
      p.drawImage(img, { x: 20, y: 400, width: 555, height: 370 })
      p.drawText('Texto que deve continuar', { x: 40, y: 100, size: 20, font: await doc.embedFont(StandardFonts.Helvetica) })
      doc.catalog.set(PDFName.of('PieceInfo'), doc.context.obj({ Illustrator: { Private: 1 } }))
      await doc.attach(new TextEncoder().encode('segredo'), 'anexo.txt', { mimeType: 'text/plain' })
      await enviar(t, `[${arquivoPdf(Buffer.from(await doc.save()).toString('base64'), 'foto.pdf')}]`)
      await t.clicar('Sob medida')
      await t.aguardar('document.querySelector("[data-sob-medida]")', 5000)
      await t.js(`__t.digitar('Resolução máxima', 72)`)
      await t.js(`[...document.querySelectorAll('main label')].find((l) => l.textContent.startsWith('Anexos')).click()`)
      await t.clicar('Comprimir PDF')
      await t.aguardarResultado()
      assert.match(await t.js(`return document.querySelector('section[aria-label=Resultado]').innerText`), /1 anexo/)
      const bytes = await bytesDoResultado(t)
      const saida = await PDFDocument.load(new Uint8Array(bytes), { updateMetadata: false })
      // 555 × 370 pt a 72 DPI = 555 × 370 px.
      const [, xo] = [...saida.context.enumerateIndirectObjects()].find(([, o]) => o.dict?.get(PDFName.of('Subtype'))?.asString?.() === '/Image')
      assert.deepEqual([xo.dict.get(PDFName.of('Width')).asNumber(), xo.dict.get(PDFName.of('Height')).asNumber()], [555, 370])
      assert.ok(!saida.catalog.has(PDFName.of('PieceInfo')), 'dados privados saíram')
      assert.ok(!saida.catalog.lookup(PDFName.of('Names'))?.has?.(PDFName.of('EmbeddedFiles')), 'anexo saiu')
      assert.ok((await lerPdf(bytes)).textos[0].includes('Texto que deve continuar'))
    },
  },
  {
    nome: 'pdf/extrair-imagens: JPEG sai igual, PNG com transparência, repetidas e pequenas não',
    pagina: '/pdf/extrair-imagens',
    async executar(t) {
      const jpg = await t.js(`return [...new Uint8Array(await (await __t.imagem(800, 600, 'image/jpeg', { qualidade: 0.9 })).arrayBuffer())]`)
      // PNG 300 × 200: metade esquerda vermelha, metade direita transparente.
      const png = await t.js(`const c = new OffscreenCanvas(300, 200); const x = c.getContext('2d'); x.fillStyle = '#ff0000'; x.fillRect(0, 0, 150, 200)
        return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())]`)
      const icone = await t.js(`const c = new OffscreenCanvas(20, 20); c.getContext('2d').fillRect(0, 0, 20, 20); return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())]`)
      const doc = await PDFDocument.create()
      const foto = await doc.embedJpg(new Uint8Array(jpg))
      const figura = await doc.embedPng(new Uint8Array(png))
      const pequena = await doc.embedPng(new Uint8Array(icone))
      const p1 = doc.addPage([595, 842])
      p1.drawImage(foto, { x: 20, y: 400, width: 400, height: 300 })
      p1.drawImage(pequena, { x: 20, y: 20, width: 10, height: 10 })
      const p2 = doc.addPage([595, 842])
      p2.drawImage(foto, { x: 20, y: 400, width: 200, height: 150 })
      p2.drawImage(figura, { x: 20, y: 100, width: 150, height: 100 })
      await enviar(t, `[${arquivoPdf(Buffer.from(await doc.save()).toString('base64'), 'album.pdf')}]`)
      await t.clicar('Extrair imagens')
      await t.aguardarResultado()
      const r = await t.js('return await __t.resultados()')
      assert.deepEqual(r.map((x) => [x.nome, x.tipo, x.largura, x.altura]), [
        ['album-pagina-1-1.jpg', 'jpg', 800, 600],
        ['album-pagina-2-1.png', 'png', 300, 200],
      ])
      assert.deepEqual(await bytesDoResultado(t, 0), jpg, 'o JPEG sai com os bytes originais')
      const px = await t.js(`const a = document.querySelectorAll('section[aria-label=Resultado] a[download]')[1]
        const bmp = await createImageBitmap(await (await fetch(a.href)).blob()); const c = new OffscreenCanvas(bmp.width, bmp.height); const x = c.getContext('2d'); x.drawImage(bmp, 0, 0)
        return [[...x.getImageData(50, 100, 1, 1).data], [...x.getImageData(250, 100, 1, 1).data]]`)
      assert.deepEqual(px, [[255, 0, 0, 255], [0, 0, 0, 0]], 'vermelho de um lado, transparente do outro')
    },
  },
  {
    nome: 'pdf/grupos: a categoria PDF em Organizar, Otimizar, Segurança e Conteúdo',
    pagina: '/ferramentas#pdf',
    async executar(t) {
      await t.aguardar('document.querySelector("[data-grupo]")', 10000)
      const grupos = await t.js(`return [...document.querySelectorAll('main [data-grupo]')].map((s) => [s.querySelector('h2').textContent, [...s.querySelectorAll('li a')].map((a) => a.getAttribute('href'))])`)
      assert.deepEqual(grupos.map(([g]) => g), ['Organizar', 'Otimizar', 'Segurança', 'Conteúdo'])
      const todos = grupos.flatMap(([, l]) => l)
      for (const h of ['/pdf/unir', '/pdf/dividir', '/pdf/organizar', '/pdf/comparar', '/pdf/comprimir', '/pdf/metadados', '/pdf/senha', '/pdf/assinar', '/pdf/extrair-imagens', '/pdf/ocr', '/pdf/numerar', '/pdf/marca-dagua', '/pdf/preencher']) assert.ok(todos.includes(h), `falta ${h}`)
      assert.ok(await t.js(`return [...document.querySelectorAll('main a')].some((a) => a.getAttribute('href') === '/pdf/editor')`), 'o editor fica em destaque no topo')
    },
  },
  {
    nome: 'pdf/atalhos: /pdf/numerar abre no cabeçalho e rodapé',
    pagina: '/pdf/numerar',
    async executar(t) {
      // O atalho já entra num projeto novo: não passa por "Meus projetos".
      assert.ok(await t.js(`return Boolean(history.state?.projeto) && !document.querySelector('[data-meus-projetos]')`), 'entra direto num projeto novo')
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(3))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      assert.ok(await t.js(`return [...document.querySelectorAll('label')].some((l) => l.textContent.startsWith('Cabeçalho e rodapé em todas as páginas'))`), 'abre no tópico Cabeçalho e rodapé')
    },
  },
  {
    nome: 'pdf/atalhos: /pdf/dividir abre em Organizar e baixa um PDF por página',
    pagina: '/pdf/dividir',
    async executar(t) {
      assert.ok(await t.js(`return Boolean(history.state?.projeto) && !document.querySelector('[data-meus-projetos]')`), 'entra direto num projeto novo')
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(3))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      assert.ok(await t.js(`return document.querySelector('[data-topico="organizar"]')?.getAttribute('aria-selected') === 'true'`), 'abre em Páginas › Organizar')
      await t.clicar('Baixar')
      await t.aguardar(`[...document.querySelectorAll('[role=radio]')].some((r) => r.textContent.startsWith('Um PDF por página'))`, 5000)
      assert.equal(await t.js(`return [...document.querySelectorAll('[role=radio]')].find((r) => r.textContent.startsWith('Um PDF por página')).getAttribute('aria-checked')`), 'true')
    },
  },
  {
    nome: 'pdf/assinatura-digital: abre o .pfx, assina em PAdES e a assinatura confere',
    pagina: '/pdf/assinatura-digital',
    async executar(t) {
      const pfx = pfxDeTeste('segredo')
      await enviar(t, `[${arquivoPdf(await pdfTeste(2))}]`)
      await t.aguardar(`document.querySelector('[data-arquivo-certificado]')`, 10000)
      assert.match(await t.js(`return document.querySelector('main').innerText`), /Escolha o seu certificado/)
      await t.js(`__t.enviar([new File([Uint8Array.from(atob('${pfx.base64}'), (c) => c.charCodeAt(0))], 'meu.pfx')], '[data-arquivo-certificado]')`)
      // Senha errada: avisa e não abre.
      await t.js(`__t.digitar('Senha do certificado', 'errada')`)
      await t.clicar('Abrir certificado')
      await t.aguardar(`document.querySelector('main').innerText.includes('Senha do certificado incorreta')`, 15000)
      await t.js(`__t.digitar('Senha do certificado', 'segredo')`)
      await t.clicar('Abrir certificado')
      await t.aguardar(`document.querySelector('[data-certificado]')`, 15000)
      const info = await t.js(`return document.querySelector('[data-certificado]').innerText`)
      assert.match(info, /ANA TESTE/)
      assert.match(info, /AC Teste/)
      await t.js(`__t.digitar('Motivo (opcional)', 'Aprovo o documento')`)
      await t.clicar('Assinar PDF')
      await t.aguardarResultado()
      assert.match(await t.js(`return document.querySelector('section[aria-label=Resultado]').innerText`), /assinado por ANA TESTE/)
      const bytes = new Uint8Array(await bytesDoResultado(t))
      conferirAssinatura(bytes, pfx.certPem)
      const doc = await PDFDocument.load(bytes, { updateMetadata: false })
      const campo = doc.getPages()[1].node.lookup(PDFName.of('Annots')).lookup(0)
      assert.equal(campo.get(PDFName.of('FT')).asString(), '/Sig')
      assert.match(Buffer.from(bytes).toString('latin1'), /\/SubFilter \/ETSI\.CAdES\.detached/)
      // O certificado e a senha não ficam guardados no navegador (localStorage nem IndexedDB).
      await t.esperar(1500)
      const salvo = await t.js(`const saida = [JSON.stringify(Object.entries(localStorage))]
        for (const { name } of await indexedDB.databases()) {
          const db = await new Promise((ok, falha) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = falha })
          for (const loja of db.objectStoreNames) {
            const tudo = await new Promise((ok) => { const r = db.transaction(loja).objectStore(loja).getAll(); r.onsuccess = () => ok(r.result) })
            saida.push(JSON.stringify(tudo, (k, v) => (v instanceof Blob ? 'blob:' + v.size : v)))
          }
          db.close()
        }
        return saida.join('\\n')`)
      assert.ok(salvo.includes('blob:'), 'a varredura achou o que a ferramenta guarda (o PDF)')
      assert.ok(!salvo.includes('segredo'), 'a senha não fica guardada')
      assert.ok(!salvo.includes(`blob:${Buffer.from(pfx.base64, 'base64').length}`), 'o .pfx não fica guardado')
    },
  },
  {
    nome: 'pdf/metadados: título e autor somem',
    pagina: '/pdf/metadados',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(1, { titulo: 'Relatorio Secreto', autor: 'Fulano' }))}])`)
      await t.aguardar('document.querySelector("main").innerText.includes("Versão do PDF")', 15000)
      const campos = await t.js('return [...document.querySelectorAll("main input")].map((i) => i.value).join("|")')
      assert.ok(campos.includes('Relatorio Secreto') && campos.includes('Fulano'), campos)
      await t.clicar('Remover todos os metadados')
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.equal(r.doc.getTitle(), undefined)
      assert.equal(r.doc.getAuthor(), undefined)
    },
  },
  {
    nome: 'pdf/editor: organizar, juntar, salvar e voltar (pelo endereço antigo)',
    pagina: '/pdf/organizar',
    async executar(t) {
      // O endereço antigo abre o editor novo.
      assert.ok((await t.js('return document.querySelector("h1").textContent')).includes('Editor de PDF'))
      const paginas = 'document.querySelectorAll("main ol[aria-label=\\"Ordem das páginas\\"] > li").length'
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(3))}])`)
      await t.aguardar(`${paginas} === 3`, 15000)
      await t.js(`document.querySelector('[aria-label="Excluir a página 1"]').click()`)
      await t.aguardar(`${paginas} === 2`)
      await t.js(`document.querySelector('[aria-label="Girar a página 1"]').click()`)
      // Junta outro PDF no fim.
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(2, { prefixo: 'Beta' }), 'b.pdf')}])`)
      await t.aguardar(`${paginas} === 4`, 15000)
      // Sai e volta: o projeto continua.
      await t.esperar(900)
      await t.navegar('/pdf/editor')
      await t.aguardar(`${paginas} === 4`, 20000)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.equal(r.paginas, 4)
      assert.deepEqual(r.rotacoes, [90, 0, 0, 0])
      assert.ok(r.textos[0].includes('Pagina 2') && r.textos[2].includes('Beta 1'), r.textos.join(' | '))
    },
  },
  {
    nome: 'pdf/editor: texto, número da página e um PDF por página',
    pagina: '/pdf/editor',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(2))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.esperar(500)
      await t.clicar('Texto')
      await t.js(`const c = document.querySelector('main [data-pagina="1"]'); const r = c.getBoundingClientRect();
        c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width * 0.3, clientY: r.top + r.height * 0.5 }))`)
      await t.aguardar('document.querySelectorAll("main textarea").length > 0')
      await t.js(`__t.digitar('Texto', 'Aprovado em 2026')`)
      await numerarNoPe(t)
      await t.clicar('Baixar')
      await t.nomeNoModal('contrato')
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('Um PDF por página')).click()")
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const rs = await t.js('return await __t.resultados()')
      assert.deepEqual(rs.map((r) => r.nome), ['contrato-1.pdf', 'contrato-2.pdf'])
      const p1 = await lerPdf(await bytesDoResultado(t, 0))
      assert.equal(p1.paginas, 1)
      assert.ok(p1.textos[0].includes('Aprovado em 2026') && p1.textos[0].includes('1 / 2'), p1.textos[0])
      assert.ok((await lerPdf(await bytesDoResultado(t, 1))).textos[0].includes('2 / 2'))
    },
  },
  {
    nome: 'pdf/comparar: acha a página alterada',
    pagina: '/pdf/comparar',
    async executar(t) {
      const a = await pdfTeste(3, { textos: ['Contrato versao um', 'Clausula de prazo', 'Assinaturas'] })
      const b = await pdfTeste(3, { textos: ['Contrato versao um', 'Clausula de multa', 'Assinaturas'] })
      await t.js(`const inputs = document.querySelectorAll('main input[type=file]')
        for (const [i, b64] of [[0, '${a}'], [1, '${b}']]) {
          const dt = new DataTransfer()
          dt.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'v' + i + '.pdf', { type: 'application/pdf' }))
          inputs[i].files = dt.files
          inputs[i].dispatchEvent(new Event('change', { bubbles: true }))
        }`)
      await t.clicar('Comparar')
      await t.aguardar('document.querySelector("main").innerText.includes("1 página com diferenças")', 30000)
      const texto = await t.js('return document.querySelector("main").innerText')
      assert.ok(/prazo/.test(texto) && /multa/.test(texto), texto.slice(0, 400))
    },
  },
  {
    nome: 'pdf/ocr: PDF escaneado vira pesquisável',
    pagina: '/pdf/ocr',
    async executar(t) {
      // Uma página que é só imagem, como um documento escaneado.
      const png = await t.js(`const c = document.createElement('canvas'); c.width = 1240; c.height = 600; const x = c.getContext('2d')
        x.fillStyle = '#fff'; x.fillRect(0, 0, 1240, 600); x.fillStyle = '#000'
        x.font = 'bold 72px Arial'; x.fillText('RECIBO DE TESTE 2026', 60, 200)
        x.font = '48px Arial'; x.fillText('Valor total pago', 60, 360)
        return [...new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer())]`)
      const doc = await PDFDocument.create()
      const img = await doc.embedPng(new Uint8Array(png))
      doc.addPage([595, 288]).drawImage(img, { x: 0, y: 0, width: 595, height: 288 })
      await enviar(t, `[${arquivoPdf(Buffer.from(await doc.save()).toString('base64'), 'scan.pdf')}]`)
      await t.clicar('Reconhecer texto')
      await t.aguardarResultado(240000)
      const r = await lerPdf(await bytesDoResultado(t))
      assert.ok(/RECIBO/i.test(r.textos[0]) && /TESTE/i.test(r.textos[0]), r.textos[0])
    },
  },
  {
    nome: 'pdf/editor: negrito e tamanho só no trecho selecionado do texto',
    pagina: '/pdf/editor',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(1))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.esperar(500)
      await t.clicar('Texto')
      await t.js(`const c = document.querySelector('main [data-pagina="1"]'); const r = c.getBoundingClientRect();
        c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width * 0.3, clientY: r.top + r.height * 0.5 }))`)
      await t.aguardar('document.activeElement?.matches("[data-texto-na-pagina]")', 15000)
      // Teclado de verdade: escreve e seleciona "mundo" com Shift+setas.
      await t.teclar('Olá mundo bonito')
      await t.tecla('End')
      for (let i = 0; i < 7; i += 1) await t.tecla('ArrowLeft')
      for (let i = 0; i < 5; i += 1) await t.tecla('ArrowLeft', { shift: true })
      await t.aguardar('document.querySelector("[data-alcance-estilo=trecho]")', 5000)
      // Clique de verdade no painel: o texto continua em edição e o trecho continua marcado.
      await t.js(`document.querySelector('[data-painel-opcoes] [data-alternar=negrito]').scrollIntoView({ block: 'center' })`)
      await t.esperar(200)
      await t.clicarEm('[data-painel-opcoes] [data-alternar=negrito]')
      await t.aguardar('document.querySelector("[data-painel-opcoes] [data-alternar=negrito]").getAttribute("aria-pressed") === "true"', 5000)
      const campo = await t.js(`const d = document.querySelector('main [data-texto-na-pagina]'); return { spans: [...d.querySelectorAll('span')].map((s) => [s.textContent, s.dataset.e]), marcado: typeof CSS.highlights === 'undefined' || CSS.highlights.has('hpdf-selecao') }`)
      assert.deepEqual(campo.spans, [['Olá ', '{}'], ['mundo', '{"negrito":true}'], [' bonito', '{}']])
      assert.ok(campo.marcado, 'o trecho selecionado continua marcado enquanto o painel tem o foco')
      // Tamanho só do trecho.
      await t.js(`__t.digitar('Tamanho', 24)`)
      await t.aguardar(`[...document.querySelectorAll('main [data-texto-na-pagina] span')].some((s) => s.textContent === 'mundo' && s.dataset.e.includes('"tamanho":24'))`, 5000)
      // Sai da edição (outra ferramenta) e confere a prévia: só "mundo" em negrito.
      await t.clicar('Selecionar')
      await t.aguardar('!document.querySelector("main [data-texto-na-pagina]")', 5000)
      const previa = await t.js(`return [...document.querySelectorAll('main [data-pagina="1"] svg text')].map((x) => [x.textContent, x.style.fontWeight, x.style.fontSize])`)
      assert.deepEqual(previa.filter(([tx]) => /Olá|mundo|bonito/.test(tx)), [['Olá ', '400', '14px'], ['mundo', '700', '24px'], [' bonito', '400', '14px']])
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      // No PDF: "mundo" com a Arimo negrito em 24 pt; o resto na normal em 14 pt.
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
      const d = await pdfjs.getDocument({ data: new Uint8Array(await bytesDoResultado(t)), isEvalSupported: false, verbosity: 0, fontExtraProperties: true }).promise
      const pg = await d.getPage(1)
      await pg.getOperatorList()
      const itens = (await pg.getTextContent()).items.filter((i) => /Olá|mundo|bonito/.test(i.str)).map((i) => ({ t: i.str.trim(), fonte: pg.commonObjs.get(i.fontName).name, tam: Math.round(Math.hypot(i.transform[0], i.transform[1])) }))
      const de = (s) => itens.find((i) => i.t === s)
      assert.ok(/Bold/i.test(de('mundo')?.fonte) && de('mundo').tam === 24, JSON.stringify(itens))
      assert.ok(!/Bold/i.test(de('Olá')?.fonte) && de('Olá').tam === 14 && !/Bold/i.test(de('bonito')?.fonte), JSON.stringify(itens))
    },
  },
  {
    nome: 'pdf/editor: edita o texto do próprio PDF (sai o antigo, o resto fica no lugar)',
    pagina: '/pdf/editor',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(1))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('Texto')
      await t.aguardar(`document.querySelector('main [data-bloco="editavel"][data-texto-bloco^="Pagina 1"]')`, 20000)
      await t.js(`const b = document.querySelector('main [data-bloco="editavel"][data-texto-bloco^="Pagina 1"]'); const r = b.getBoundingClientRect()
        b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 5, clientY: r.top + 5, button: 0 }))`)
      await t.aguardar('document.querySelector("main [data-texto-na-pagina]")', 15000)
      await t.js(`__t.digitar('Texto', 'Capítulo 1 revisado')`)
      await t.esperar(600)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const bytes = await bytesDoResultado(t)
      const itens = await itensDaPagina(bytes)
      const todo = itens.map((i) => i.t).join(' ')
      assert.ok(todo.includes('Capítulo 1 revisado'), todo)
      assert.ok(!todo.includes('Pagina 1'), `o texto antigo deveria sair do arquivo: ${todo}`)
      const linha = itens.find((i) => i.t.startsWith('Linha de teste'))
      assert.deepEqual([linha.x, linha.y], [72, 720], 'o resto do texto não se mexe')
      const novo = itens.find((i) => i.t.startsWith('Cap'))
      assert.ok(Math.abs(novo.x - 72) < 0.6 && Math.abs(novo.y - 760) < 0.6, `o texto novo fica no lugar do antigo: ${novo.x}, ${novo.y}`)
    },
  },
  {
    nome: 'pdf/editor: move a imagem do PDF (a mesma imagem, sem duplicar)',
    pagina: '/pdf/editor',
    async executar(t) {
      const png = await t.js(pngNaPagina(200, 100, "x.fillStyle = '#2563eb'; x.fillRect(0, 0, 200, 100); x.fillStyle = '#fff'; x.fillRect(20, 20, 60, 60)"))
      const doc = await PDFDocument.create()
      const f = await doc.embedFont(StandardFonts.Helvetica)
      const pag = doc.addPage([595.28, 841.89])
      pag.drawText('Relatorio com foto', { x: 72, y: 760, size: 20, font: f })
      pag.drawImage(await doc.embedPng(new Uint8Array(png)), { x: 100, y: 500, width: 200, height: 100 })
      await t.js(`__t.enviar([${arquivoPdf(Buffer.from(await doc.save()).toString('base64'))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('Imagens')
      await t.aguardar(`document.querySelector('main [data-imagem-pagina]')`, 20000)
      await t.js(`const b = document.querySelector('main [data-imagem-pagina]'); const r = b.getBoundingClientRect()
        b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 10, clientY: r.top + 10, button: 0 }))`)
      await t.aguardar(`document.querySelector('main [data-elemento="imagem"]')`, 15000)
      // Shift+→ duas vezes: 20 pt para a direita.
      await t.js(`for (let i = 0; i < 2; i += 1) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }))`)
      await t.esperar(500)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const bytes = await bytesDoResultado(t)
      const imgs = await imagensDaPagina(bytes)
      assert.equal(imgs.length, 1, `uma imagem só (a original saiu do lugar antigo): ${JSON.stringify(imgs)}`)
      assert.deepEqual(imgs[0], [200, 0, 0, 100, 120, 500])
      assert.ok((await lerPdf(bytes)).textos[0].includes('Relatorio com foto'))
    },
  },
  {
    nome: 'pdf/editor: preenche o formulário e grava o valor no campo',
    pagina: '/pdf/editor',
    async executar(t) {
      const doc = await PDFDocument.create()
      const pag = doc.addPage([595.28, 841.89])
      const form = doc.getForm()
      form.createTextField('nome').addToPage(pag, { x: 72, y: 700, width: 240, height: 24 })
      form.createCheckBox('aceito').addToPage(pag, { x: 72, y: 650, width: 16, height: 16 })
      await t.js(`__t.enviar([${arquivoPdf(Buffer.from(await doc.save()).toString('base64'))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('Campos')
      await t.aguardar(`document.querySelector('main input[data-campo="nome"]')`, 15000)
      await t.js(`const i = document.querySelector('main input[data-campo="nome"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'Maria Souza'); i.dispatchEvent(new Event('input', { bubbles: true }))
        document.querySelector('main input[data-campo="aceito"]').click()`)
      await t.esperar(500)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      const f = r.doc.getForm()
      assert.equal(f.getTextField('nome').getText(), 'Maria Souza')
      assert.equal(f.getCheckBox('aceito').isChecked(), true)
    },
  },
  {
    nome: 'pdf/editor: marca-texto, forma e comentário de verdade no PDF',
    pagina: '/pdf/editor',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(1))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('Anotar')
      await t.esperar(800) // a página carrega as linhas de texto (o marca-texto encaixa nelas)
      await t.js(arrastarNaPagina(1, 0.1, 0.143, 0.5, 0.147))
      await t.aguardar(`document.querySelector('main [data-elemento="marcacao"]')`, 10000)
      // Esc tira a seleção (o painel volta a ser o da ferramenta).
      await t.js(`document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`)
      await t.aguardar(`document.querySelector('main [data-modo-anotar="comentario"]')`, 5000)
      await t.js(`document.querySelector('main [data-modo-anotar="comentario"]').click()`)
      await t.js(tocar(1, 0.7, 0.3))
      await t.aguardar(`[...document.querySelectorAll('main label')].some((l) => l.textContent.trim() === 'Comentário')`, 10000)
      await t.js(`__t.digitar('Comentário', 'Conferir este valor')`)
      await t.clicar('Formas')
      await t.js(arrastarNaPagina(1, 0.2, 0.5, 0.6, 0.6))
      await t.aguardar(`document.querySelector('main [data-elemento="retangulo"]')`, 10000)
      await t.esperar(500)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      const anotacoes = r.doc.getPage(0).node.Annots()
      assert.ok(anotacoes && anotacoes.size() === 1, 'um comentário (anotação /Text)')
      const a = r.doc.context.lookup(anotacoes.get(0))
      assert.equal(a.get(PDFName.of('Subtype')).toString(), '/Text')
      assert.ok(a.get(PDFName.of('Contents')).decodeText().includes('Conferir este valor'))
      const extg = r.doc.getPage(0).node.Resources().lookup(PDFName.of('ExtGState'))
      assert.ok(extg && [...extg.entries()].some(([, v]) => String(r.doc.context.lookup(v).get(PDFName.of('BM'))) === '/Multiply'), 'o marca-texto multiplica (não cobre o texto)')
      assert.ok(r.textos[0].includes('Pagina 1'), 'o texto continua lá')
    },
  },
  {
    nome: 'pdf/editor: busca acha o texto nas duas páginas',
    pagina: '/pdf/editor',
    async executar(t) {
      await t.js(`__t.enviar([${arquivoPdf(await pdfTeste(2))}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.js(`const i = document.querySelector('main [data-busca-campo]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'acentuação'); i.dispatchEvent(new Event('input', { bubbles: true }))`)
      await t.aguardar(`document.querySelector('main [data-busca-total]')?.textContent === '1/2'`, 15000)
      await t.aguardar(`document.querySelectorAll('main [data-busca]').length >= 1`, 10000)
    },
  },
  {
    nome: 'pdf/editor: OCR na página digitalizada e PDF pesquisável',
    pagina: '/pdf/editor',
    async executar(t) {
      const png = await t.js(pngNaPagina(1240, 600, "x.fillStyle = '#fff'; x.fillRect(0, 0, 1240, 600); x.fillStyle = '#000'; x.font = 'bold 72px Arial'; x.fillText('RECIBO DE TESTE 2026', 60, 200); x.font = '48px Arial'; x.fillText('Valor total pago', 60, 360)"))
      const doc = await PDFDocument.create()
      const img = await doc.embedPng(new Uint8Array(png))
      doc.addPage([595, 288]).drawImage(img, { x: 0, y: 0, width: 595, height: 288 })
      await t.js(`__t.enviar([${arquivoPdf(Buffer.from(await doc.save()).toString('base64'), 'scan.pdf')}])`)
      await t.aguardar(`document.querySelector('main canvas[aria-label="Página 1"]')`, 15000)
      await t.clicar('OCR')
      await t.clicar('Reconhecer esta página')
      await t.aguardar(`document.querySelector('main [data-ocr-resultado]')`, 240000)
      await t.clicar('Baixar')
      await t.confirmarBaixar()
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.ok(/RECIBO/i.test(r.textos[0]) && /TESTE/i.test(r.textos[0]), r.textos[0])
    },
  },
  {
    nome: 'converter: PDF → PPTX equilibrado (um slide por página, texto em caixas editáveis)',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTeste(2))}]`)
      await formato(t, 'PPTX')
      assert.match(await t.js(`return document.querySelector('main [data-aviso-conversao]').textContent`), /caixas de texto editáveis/)
      await t.clicar('Converter')
      await t.aguardarResultado()
      const z = await zipDoResultado(t)
      assert.ok(z.texto('[Content_Types].xml').includes('presentationml.presentation.main+xml'))
      assert.match(z.texto('ppt/presentation.xml'), /<p:sldSz cx="7560056" cy="10692003"\/>/)
      const s1 = z.texto('ppt/slides/slide1.xml')
      const s2 = z.texto('ppt/slides/slide2.xml')
      assert.ok(s1.includes('<a:t>Pagina 1</a:t>') && s1.includes('<a:t>Linha de teste com acentuacao simples.</a:t>'), s1.slice(0, 400))
      assert.ok(s2.includes('<a:t>Pagina 2</a:t>'))
      assert.match(s1, /typeface="Arial"/)
      // Só texto na página: o fundo sem o texto fica branco e não entra como imagem.
      assert.ok(!z.nomes.some((n) => n.startsWith('ppt/media/')), z.nomes.join(' '))
    },
  },
  {
    nome: 'converter: PDF → PPTX fidelidade visual (página como imagem de fundo)',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTeste(1))}]`)
      await formato(t, 'PPTX')
      await ajustes(t)
      await t.clicar('Fidelidade visual')
      assert.match(await t.js(`return document.querySelector('main [data-aviso-conversao]').textContent`), /não é editável/)
      await t.clicar('Converter')
      await t.aguardarResultado()
      const z = await zipDoResultado(t)
      const s1 = z.texto('ppt/slides/slide1.xml')
      assert.ok(s1.includes('<p:bg>') && !s1.includes('<a:t>'), s1.slice(0, 400))
      const midia = z.nomes.find((n) => n.startsWith('ppt/media/'))
      assert.ok(midia && z.bruto[midia][0] === 0xff && z.bruto[midia][1] === 0xd8, 'o fundo deveria ser um JPEG')
    },
  },
  {
    nome: 'converter: PDF com tabela → DOCX com tabela de verdade',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTabela(), 'vendas.pdf')}]`)
      await formato(t, 'DOCX')
      await t.clicar('Converter')
      await t.aguardarResultado()
      const doc = (await zipDoResultado(t)).texto('word/document.xml')
      assert.equal((doc.match(/<w:tbl>/g) ?? []).length, 1)
      assert.equal((doc.match(/<w:gridCol /g) ?? []).length, 3)
      const celulas = [...doc.matchAll(/<w:tc>(.*?)<\/w:tc>/g)].map((m) => [...m[1].matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((x) => x[1]).join('').trim())
      assert.deepEqual(celulas, ['Produto', 'Qtd', 'Valor', 'Caneta', '10', 'R$ 5,00', 'Caderno', '3', 'R$ 1.234,50'])
      assert.ok(doc.includes('w:val="Heading1"') && doc.indexOf('Relatorio de vendas') < doc.indexOf('<w:tbl>'))
      assert.ok(doc.indexOf('Observacao final') > doc.indexOf('</w:tbl>'))
    },
  },
  {
    nome: 'converter: PDF com tabela → ODT (OpenDocument válido, com a tabela)',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTabela(), 'vendas.pdf')}]`)
      await formato(t, 'ODT')
      await t.clicar('Converter')
      await t.aguardarResultado()
      const bytes = new Uint8Array(await bytesDoResultado(t))
      // O "mimetype" é o primeiro arquivo do ZIP e vai sem compressão (exigência do ODF).
      assert.equal(Buffer.from(bytes.slice(30, 38)).toString(), 'mimetype')
      assert.equal(bytes[8] | (bytes[9] << 8), 0)
      const z = await zipDoResultado(t)
      assert.equal(z.texto('mimetype'), 'application/vnd.oasis.opendocument.text')
      const c = z.texto('content.xml')
      assert.ok(c.includes('<table:table ') && c.includes('Caderno') && c.includes('Observacao final'))
      assert.ok(z.texto('META-INF/manifest.xml').includes('content.xml'))
    },
  },
  {
    nome: 'converter: PDF com tabela → XLSX com números de verdade',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTabela(), 'vendas.pdf')}]`)
      await formato(t, 'XLSX')
      await t.clicar('Converter')
      await t.aguardarResultado()
      const z = await zipDoResultado(t)
      const folha = z.texto('xl/worksheets/sheet1.xml')
      const linhas = [...folha.matchAll(/<row r="(\d+)">(.*?)<\/row>/g)].map((m) => [...m[2].matchAll(/<c r="([A-Z]+)\d+"[^>]*>(?:<v>([^<]*)<\/v>|<is><t[^>]*>([^<]*)<\/t><\/is>)<\/c>/g)].map((c) => `${c[1]}=${c[2] ?? c[3]}`).join(' '))
      assert.ok(linhas.includes('A=Produto B=Qtd C=Valor'), linhas.join(' | '))
      assert.ok(linhas.includes('A=Caderno B=3 C=1234.5'), linhas.join(' | '))
      assert.ok(linhas.includes('A=Observacao final depois da tabela.'), linhas.join(' | '))
    },
  },
  {
    nome: 'converter: PDF → SVG com o texto selecionável',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${arquivoPdf(await pdfTeste(1))}]`)
      await formato(t, 'SVG')
      await t.clicar('Converter')
      await t.aguardarResultado()
      const svg = await t.js('return await __t.texto()')
      assert.ok(svg.startsWith('<?xml') && svg.includes('<svg ') && svg.includes('data:image/png;base64,'))
      assert.match(svg, /<text [^>]*>Pagina 1<\/text>/)
    },
  },
  {
    nome: 'converter: TXT → PDF no navegador (acentos, recuo e várias páginas)',
    pagina: '/converter',
    async executar(t) {
      const texto = ['Ação e emoção: çãõ ü ñ €', '    recuo de quatro espaços', ...Array.from({ length: 90 }, (_, i) => `Linha ${i + 1}`)].join('\n')
      await enviar(t, `[new File([${JSON.stringify(texto)}], 'notas.txt', { type: 'text/plain' })]`)
      await formato(t, 'PDF')
      await t.clicar('Converter')
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      assert.equal(r.paginas, 2)
      assert.ok(r.textos[0].includes('Ação e emoção') && r.textos[0].includes('€'), r.textos[0].slice(0, 80))
      assert.ok(r.textos[1].includes('Linha 90'))
    },
  },
  {
    nome: 'converter: SVG → PDF em alta resolução, no tamanho do SVG',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[new File([${JSON.stringify(SVG)}], 'logo.svg', { type: 'image/svg+xml' })]`)
      await formato(t, 'PDF')
      await ajustes(t)
      await t.js(`__t.digitar('Tamanho da página', 'imagem')`)
      await t.clicar('Converter')
      await t.aguardarResultado()
      const r = await lerPdf(await bytesDoResultado(t))
      const { width, height } = r.doc.getPage(0).getSize()
      assert.deepEqual([Math.round(width), Math.round(height)], [75, 38]) // 100×50 px = 75×37,5 pt
    },
  },
]
