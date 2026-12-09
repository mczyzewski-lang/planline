import { describe, expect, it } from 'vitest'
import { parseInput } from './parse'

describe('parseInput', () => {
  it('parsuje hh:mm XXm Nazwa', () => {
    expect(parseInput('13:00 60m Call')).toEqual({ title: 'Call', time: '13:00', duration: 60, northStar: false })
  })
  it('zwykłe zadanie', () => {
    expect(parseInput('Kupić mleko')).toEqual({ title: 'Kupić mleko', time: null, duration: null, northStar: false })
  })
  it('sama godzina', () => {
    expect(parseInput('9:05 Standup')).toMatchObject({ title: 'Standup', time: '09:05', duration: null })
  })
  it('sam czas trwania', () => {
    expect(parseInput('45m Raport')).toMatchObject({ title: 'Raport', time: null, duration: 45 })
  })
  it('godziny i minuty', () => {
    expect(parseInput('10:15 1h30m Growth Cycle').duration).toBe(90)
    expect(parseInput('10:15 1h 30m Growth Cycle').title).toBe('Growth Cycle')
    expect(parseInput('1,5h Warsztat').duration).toBe(90)
    expect(parseInput('2h Deep work').duration).toBe(120)
    expect(parseInput('20 min Spacer')).toMatchObject({ duration: 20, title: 'Spacer' })
  })
  it('North Star przez *', () => {
    expect(parseInput('* 13:00 60m Oferta')).toEqual({ title: 'Oferta', time: '13:00', duration: 60, northStar: true })
  })
  it('nie myli słów z czasem trwania', () => {
    expect(parseInput('5 maili do wysłania')).toMatchObject({ title: '5 maili do wysłania', duration: null })
    expect(parseInput('3 hipotezy')).toMatchObject({ title: '3 hipotezy', duration: null })
    expect(parseInput('Mleko 2%')).toMatchObject({ title: 'Mleko 2%' })
  })
  it('odrzuca nieprawidłową godzinę', () => {
    expect(parseInput('25:00 Coś')).toMatchObject({ title: '25:00 Coś', time: null })
  })
  it('wpis bez nazwy zostaje tytułem', () => {
    expect(parseInput('13:00 60m')).toMatchObject({ title: '13:00 60m', time: null, duration: null })
  })
})
