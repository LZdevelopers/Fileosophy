import { createContext, useContext, useRef, useState } from 'react'
import { ModeloConversao } from '../../componentes/ferramenta/ModeloConversao'
import { Aviso, Botao, Caixa, Entrada, Grupo, Segmentado } from '../../componentes/ui'
import { LIMITE_PDF } from '../../motores/pdf'
import { trocarExtensao } from '../../nucleo/arquivos'
import { ErroAmigavel } from '../../nucleo/tarefa'
import { t, tagIdioma, tn } from '../../i18n/index.js'

/*
 * O certificado (com a chave privada) e a senha ficam SÓ na memória desta
 * página: fora das opções da ferramenta, que são salvas no navegador.
 */
const ContextoCertificado = createContext(null)

const motor = () => import('../../motores/pdf/assinatura')
const data = (d) => d.toLocaleDateString(tagIdioma())

function Certificado() {
  const { certificado, setCertificado } = useContext(ContextoCertificado)
  const [arquivo, setArquivo] = useState(null)
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(null)
  const [abrindo, setAbrindo] = useState(false)
  const entrada = useRef(null)

  const abrir = async () => {
    setErro(null)
    setAbrindo(true)
    try {
      const { abrirCertificado } = await motor()
      setCertificado(await abrirCertificado(new Uint8Array(await arquivo.arrayBuffer()), senha))
      setSenha('')
    } catch (e) {
      setErro(e?.mensagem ?? t('Não foi possível abrir o certificado.'))
    } finally {
      setAbrindo(false)
    }
  }

  if (certificado) {
    const { info } = certificado
    return (
      <div className="flex flex-col gap-3" data-certificado="">
        <div className="rounded-xl border border-borda bg-superficie-2 p-3.5 text-sm">
          <p className="font-semibold text-tinta">{info.nome}</p>
          {info.responsavel ? <p className="text-suave">{t('Responsável: {nome}', { nome: info.responsavel })}</p> : null}
          {info.cnpj ? <p className="text-suave">CNPJ {info.cnpj}</p> : info.cpf ? <p className="text-suave">CPF {info.cpf}</p> : null}
          <p className="mt-1.5 text-xs text-fraca">
            {t('Emitido por {emissor} · válido de {desde} a {ate}', { emissor: info.emissor || t('emissor sem nome'), desde: data(info.desde), ate: data(info.ate) })}
          </p>
        </div>
        {info.vencido ? <Aviso tom="erro" titulo={t('Este certificado venceu em {data}.', { data: data(info.ate) })}>{t('Uma assinatura com ele aparece como inválida. Use um certificado dentro da validade.')}</Aviso> : null}
        {info.aindaNaoVale ? <Aviso tom="erro" titulo={t('Este certificado só vale a partir de {data}.', { data: data(info.desde) })}>{t('Confira a data e a hora do seu aparelho.')}</Aviso> : null}
        {!info.icpBrasil && !info.vencido ? (
          <Aviso tom="alerta" titulo={t('Este certificado não é da ICP-Brasil.')}>{t('A assinatura funciona, mas o leitor de PDF de quem recebe só confia nela se confiar em quem emitiu o certificado.')}</Aviso>
        ) : null}
        <Botao variante="secundario" tamanho="p" icone="redefinir" onClick={() => setCertificado(null)} className="self-start">
          {t('Trocar certificado')}
        </Botao>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      <input
        ref={entrada}
        type="file"
        accept=".pfx,.p12,application/x-pkcs12"
        className="hidden"
        data-arquivo-certificado=""
        onChange={(e) => {
          setArquivo(e.target.files?.[0] ?? null)
          setErro(null)
          e.target.value = ''
        }}
      />
      <Botao variante="secundario" icone="pdfChave" onClick={() => entrada.current?.click()} className="justify-start">
        {arquivo ? arquivo.name : t('Escolher o certificado (.pfx ou .p12)')}
      </Botao>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (arquivo && !abrindo) abrir()
        }}
      >
        <Entrada rotulo={t('Senha do certificado')} type="password" autoComplete="off" valor={senha} aoMudar={setSenha} />
        <Botao type="submit" variante="secundario" tamanho="p" carregando={abrindo} disabled={!arquivo} className="self-start">
          {t('Abrir certificado')}
        </Botao>
      </form>
      {erro ? <Aviso tom="erro" titulo={erro} /> : null}
    </div>
  )
}

function Configuracoes({ opcoes, mudar }) {
  return (
    <div className="flex flex-col gap-6">
      <Grupo titulo={t('Certificado A1')}>
        <Certificado />
        <p className="mt-3 text-xs text-fraca">{t('O certificado e a senha ficam só na memória desta página: não são enviados nem guardados. Certificado A3 (token ou cartão) não funciona no navegador.')}</p>
      </Grupo>
      <Grupo titulo={t('Na página')}>
        <div className="flex flex-col gap-4">
          <Segmentado
            rotulo={t('Selo da assinatura')}
            valor={opcoes.visivel ? 'sim' : 'nao'}
            aoMudar={(v) => mudar('visivel', v === 'sim')}
            opcoes={[
              { valor: 'sim', rotulo: t('Visível') },
              { valor: 'nao', rotulo: t('Invisível') },
            ]}
            dica={opcoes.visivel ? t('Um quadro com o seu nome e a data. A assinatura em si fica no arquivo.') : t('Nada muda na página: a assinatura aparece no painel de assinaturas do leitor.')}
          />
          {opcoes.visivel ? (
            <>
              <Segmentado
                rotulo={t('Página')}
                valor={opcoes.pagina}
                aoMudar={(v) => mudar('pagina', v)}
                opcoes={[
                  { valor: 'primeira', rotulo: t('Primeira') },
                  { valor: 'ultima', rotulo: t('Última') },
                ]}
              />
              <Segmentado
                rotulo={t('Canto')}
                valor={opcoes.canto}
                aoMudar={(v) => mudar('canto', v)}
                opcoes={[
                  { valor: 'superior-esquerdo', rotulo: t('Superior esquerdo') },
                  { valor: 'superior-direito', rotulo: t('Superior direito') },
                  { valor: 'inferior-esquerdo', rotulo: t('Inferior esquerdo') },
                  { valor: 'inferior-direito', rotulo: t('Inferior direito') },
                ]}
              />
              <Caixa rotulo={t('Mostrar o CPF ou CNPJ no selo')} marcado={opcoes.mostrarDocumento} aoMudar={(v) => mudar('mostrarDocumento', v)} />
            </>
          ) : null}
          <Entrada rotulo={t('Motivo (opcional)')} valor={opcoes.motivo} aoMudar={(v) => mudar('motivo', v)} placeholder={t('Ex.: Concordo com os termos')} maxLength={120} />
          <Entrada rotulo={t('Local (opcional)')} valor={opcoes.local} aoMudar={(v) => mudar('local', v)} placeholder={t('Ex.: São Paulo, SP')} maxLength={80} />
        </div>
      </Grupo>
      <p className="text-xs text-fraca">
        {t('Assinatura no padrão PAdES, que o Adobe Acrobat e outros leitores verificam. Se o PDF já tem assinaturas, elas continuam válidas. A data é a do seu aparelho (sem carimbo de tempo de uma autoridade). Com certificado ICP-Brasil, a assinatura tem a validade jurídica da MP 2.200-2/2001.')}
      </p>
    </div>
  )
}

export default function AssinaturaDigital() {
  const [certificado, setCertificado] = useState(null)
  return (
    <ContextoCertificado.Provider value={{ certificado, setCertificado }}>
      <ModeloConversao
        extensoes={['pdf']}
        descricaoFormatos="PDF"
        limiteBytes={LIMITE_PDF}
        opcoesIniciais={{ visivel: true, pagina: 'ultima', canto: 'inferior-direito', mostrarDocumento: false, motivo: '', local: '' }}
        Configuracoes={Configuracoes}
        validarOpcoes={() => (!certificado ? t('Escolha o seu certificado e digite a senha.') : certificado.info.vencido || certificado.info.aindaNaoVale ? t('O certificado está fora da validade.') : null)}
        rotuloAcao={t('Assinar PDF')}
        rotuloProcessando={t('Assinando')}
        nomeZip={t('pdfs-assinados.zip')}
        processar={async (itens, o, { progresso, sinal }) => {
          if (!certificado) throw new ErroAmigavel(t('Escolha o seu certificado e digite a senha.'))
          const { assinarPdf, contarAssinaturas } = await motor()
          const { PDFDocument } = await import('pdf-lib')
          const saida = []
          for (const [i, item] of itens.entries()) {
            if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
            progresso(i / itens.length, itens.length > 1 ? t('Assinando {nome}', { nome: item.arquivo.name }) : t('Assinando'))
            const bytes = new Uint8Array(await item.arquivo.arrayBuffer())
            const antes = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true })
              .then(contarAssinaturas)
              .catch(() => 0)
            const assinado = await assinarPdf(bytes, certificado, { ...o, motivo: o.motivo?.trim() || undefined, local: o.local?.trim() || undefined, data: new Date() })
            saida.push({
              nome: trocarExtensao(item.arquivo.name, 'pdf', t('-assinado')),
              blob: new Blob([assinado], { type: 'application/pdf' }),
              detalhe: `${t('assinado por {nome}', { nome: certificado.info.nome })}${antes ? ` · ${tn(antes, 'a assinatura anterior continua válida', 'as {n} assinaturas anteriores continuam válidas')}` : ''}`,
            })
          }
          return saida
        }}
      />
    </ContextoCertificado.Provider>
  )
}
