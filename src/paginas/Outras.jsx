import { Pilulas } from '../componentes/ListaFerramentas'
import { BotaoLink } from '../componentes/ui'
import { populares } from '../ferramentas/catalogo'
import { Link } from '../nucleo/roteador'
import { paginas, textos } from '../textos'
import { t } from '../i18n/index.js'

const classeLink = 'font-semibold text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta'

/** Item de uma página de texto: texto puro ou { texto, link: { rotulo, para } }. */
function Item({ item }) {
  if (typeof item === 'string') return item
  const { texto, link } = item
  const interno = link.para.startsWith('/')
  return (
    <>
      {texto}{' '}
      {interno ? (
        <Link para={link.para} className={classeLink}>
          {link.rotulo}
        </Link>
      ) : (
        <a href={link.para} className={classeLink} {...(link.para.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {link.rotulo}
        </a>
      )}
      .
    </>
  )
}

const chave = (item) => (typeof item === 'string' ? item : item.texto)

export function Texto({ pagina }) {
  const p = paginas[pagina]
  return (
    <div className="container-pagina max-w-3xl pt-12">
      <h1 className="text-[clamp(1.75rem,3.6vw,2.5rem)]">{p.titulo}</h1>
      <p className="mt-3 text-suave">{p.descricao}</p>
      {p.secoes.map((s) => (
        <section key={s.titulo} className="mt-10">
          <h2 className="text-lg">{s.titulo}</h2>
          <ul className="mt-4 flex list-disc flex-col gap-3 pl-5 text-sm text-texto marker:text-fraca">
            {s.itens.map((item) => (
              <li key={chave(item)}>
                <Item item={item} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function NaoEncontrada() {
  return (
    <div className="container-pagina pt-16">
      <div className="mx-auto max-w-xl text-center">
        <p className="font-display text-6xl font-extrabold text-fraca tabular-nums">404</p>
        <h1 className="mt-4 text-2xl">{t('Página não encontrada')}</h1>
        <p className="mt-3 text-suave">{t('O endereço pode ter mudado ou a ferramenta não existe. Use a busca (Ctrl+K), veja todas as ferramentas ou volte ao início.')}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <BotaoLink para="/" icone="inicio">
            {t('Ir para o início')}
          </BotaoLink>
          <BotaoLink para="/tools" variante="secundario">
            {textos.todasAsFerramentas}
          </BotaoLink>
        </div>
      </div>
      <section className="mt-16">
        <h2 className="mb-4 text-lg">{textos.maisUsadas}</h2>
        <Pilulas lista={populares()} />
      </section>
    </div>
  )
}
