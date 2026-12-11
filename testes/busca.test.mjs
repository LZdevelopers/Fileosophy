// Busca de ferramentas: o jeito como as pessoas pedem precisa achar a ferramenta certa.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buscarFerramentas } from '../src/ferramentas/catalogo.js'

const primeira = (consulta) => buscarFerramentas(consulta)[0]?.rota
const entre = (consulta, n = 3) => buscarFerramentas(consulta).slice(0, n).map((f) => f.rota)

test('pedidos comuns acham a ferramenta certa em primeiro', () => {
  const casos = {
    'cortar imagem': 'image/crop',
    'diminuir tamanho do PDF': 'pdf/compress',
    'tirar fundo': 'image/remove-background',
    'mudar velocidade do áudio': 'audio/change-speed',
    'transformar PDF em PowerPoint': 'convert',
    'comprimir imagem': 'image/compress',
    'dividir pdf': 'pdf/split',
    'juntar pdfs': 'pdf/merge',
    'marca dagua': 'pdf/watermark',
    "marca d'água no pdf": 'pdf/watermark',
    'baixar video do youtube': 'video/download',
    'youtube para mp3': 'audio/download',
    'cortar video': 'video/trim',
    'cortar música': 'audio/trim',
    'girar video': 'video/rotate',
    'remover objeto da foto': 'image/remove-object',
    'assinar pdf': 'pdf/sign',
    'colocar senha no pdf': 'pdf/password',
    'qr code': 'utilities/qr-code',
    'extrair rar': 'archives/extract',
    'contar palavras': 'documents/word-count',
    'redimensionar foto': 'image/resize',
    'colocar música no vídeo': 'video/add-music',
    'aumentar volume': 'audio/volume',
    'tirar ruído do áudio': 'audio/enhance-voice',
    'pdf para word': 'convert',
    'jpg para pdf': 'convert',
    'foto em pdf': 'convert',
    'mp4 para gif': 'convert',
    'video para mp3': 'convert',
    'extrair imagens do pdf': 'pdf/extract-images',
    'editar pdf': 'pdf/editor',
    'fundo verde': 'video/green-screen',
    'legenda no vídeo': 'video/add-text',
    'gravar voz': 'audio/voice-recorder',
  }
  const erros = Object.entries(casos).filter(([q, r]) => primeira(q) !== r).map(([q, r]) => `"${q}": ${primeira(q)} (esperado ${r}; vieram ${entre(q, 4).join(', ')})`)
  assert.deepEqual(erros, [])
})

test('acentos, maiúsculas e plural não atrapalham', () => {
  assert.equal(primeira('IMAGENS'), buscarFerramentas('imagem')[0]?.rota)
  assert.equal(primeira('vídeos'), buscarFerramentas('video')[0]?.rota)
})

test('busca sem sentido não inventa resultado', () => {
  assert.deepEqual(buscarFerramentas('xyzabc'), [])
  assert.deepEqual(buscarFerramentas('de o a'), [])
})
