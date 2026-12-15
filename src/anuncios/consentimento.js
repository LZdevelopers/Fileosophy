import { useSyncExternalStore } from 'react'
import { ler, gravar } from '../nucleo/preferencias'
import { ANUNCIOS, anunciosLigados } from './config'

/**
 * Escolha da pessoa sobre anúncios (LGPD), guardada só no navegador:
 *   'personalizados'     — pode usar cookies para anúncios com base no interesse;
 *   'nao-personalizados' — anúncios genéricos (o Google ainda usa cookies para
 *                          limitar repetição e evitar fraude, dito na política);
 *   null                 — ainda não escolheu: nenhum anúncio é carregado.
 *
 * Com ANUNCIOS.consentimento === 'google', quem pergunta é a mensagem do
 * próprio AdSense e esta escolha não é usada.
 */
const CHAVE = 'hp:anuncios'
const ouvintes = new Set()

export const escolhaDeAnuncios = () => {
  const v = ler(CHAVE)
  return v === 'personalizados' || v === 'nao-personalizados' ? v : null
}

export function escolherAnuncios(valor) {
  gravar(CHAVE, valor)
  for (const f of ouvintes) f()
}

/** Reabre o aviso (link "Preferências de anúncios" no rodapé). */
export function reabrirEscolha() {
  try {
    localStorage.removeItem(CHAVE)
  } catch {
    /* armazenamento indisponível */
  }
  for (const f of ouvintes) f()
}

const assinar = (f) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

/** A escolha atual (null no servidor e antes de escolher). */
export const useEscolhaDeAnuncios = () => useSyncExternalStore(assinar, escolhaDeAnuncios, () => null)

/** O aviso do site deve perguntar? */
export const precisaPerguntar = () => anunciosLigados() && ANUNCIOS.consentimento === 'proprio'
