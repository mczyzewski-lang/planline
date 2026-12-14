import { expect, test } from 'vitest'
import { plainText, toggleList, toggleMark } from './chatFormat'

test('znaczniki formatowania: zakładanie, zdejmowanie i tekst bez znaczników', () => {
  expect(toggleMark('ala ma kota', 4, 6, '**')).toEqual(['ala **ma** kota', 6, 8])
  expect(toggleMark('ala **ma** kota', 6, 8, '**')).toEqual(['ala ma kota', 4, 6])
  expect(plainText('To **ważne**, _pilne_ i ~~stare~~, a nazwa_pliku_x zostaje')).toBe('To ważne, pilne i stare, a nazwa_pliku_x zostaje')
})

test('listy: punktowana i numerowana na zaznaczonych wierszach', () => {
  expect(toggleList('a\nb', 0, 3, false)[0]).toBe('• a\n• b')
  expect(toggleList('• a\n• b', 0, 7, false)[0]).toBe('a\nb')
  expect(toggleList('a\nb', 0, 3, true)[0]).toBe('1. a\n2. b')
})
