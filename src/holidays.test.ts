import { expect, test } from 'vitest'
import { easter, holidayName } from './holidays'

test('Wielkanoc i święta ruchome', () => {
  expect(easter(2026)).toBe('2026-04-05')
  expect(easter(2027)).toBe('2027-03-28')
  expect(holidayName('2026-04-06', 'PL')).toBe('Poniedziałek Wielkanocny')
  expect(holidayName('2026-06-04', 'PL')).toBe('Boże Ciało')
  expect(holidayName('2026-05-24', 'PL')).toBe('Zielone Świątki')
})

test('święta stałe w Polsce; Wigilia wolna od 2025', () => {
  expect(holidayName('2026-12-25', 'PL')).toBe('Boże Narodzenie')
  expect(holidayName('2026-11-11', 'PL')).toBe('Święto Niepodległości')
  expect(holidayName('2026-12-24', 'PL')).toBe('Wigilia')
  expect(holidayName('2024-12-24', 'PL')).toBeNull()
  expect(holidayName('2026-12-23', 'PL')).toBeNull()
  expect(holidayName('2026-12-25', null)).toBeNull()
})

test('inne kraje', () => {
  expect(holidayName('2026-04-03', 'DE')).toBe('Wielki Piątek')
  expect(holidayName('2026-10-03', 'DE')).toBe('Dzień Jedności Niemiec')
  expect(holidayName('2026-11-17', 'CZ')).not.toBeNull()
  expect(holidayName('2026-11-11', 'DE')).toBeNull()
})
