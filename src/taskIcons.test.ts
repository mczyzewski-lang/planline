import { describe, expect, it } from 'vitest'
import { matchTaskIcon, taskIconOf } from './taskIcons'

describe('ikony zadań', () => {
  it('dobiera ikonę po słowie w tytule, bez polskich znaków i z odmianą', () => {
    expect(matchTaskIcon('Gym')?.id).toBe('gym')
    expect(matchTaskIcon('Siłownia 18:00')?.id).toBe('gym')
    expect(matchTaskIcon('Zrobić zakupy')?.id).toBe('shop')
    expect(matchTaskIcon('Wizyta u dentysty')?.id).toBe('tooth')
    expect(matchTaskIcon('Wizyta kontrolna')?.id).toBe('doctor')
    expect(matchTaskIcon('Dentysta 16:00')?.id).toBe('tooth')
    expect(matchTaskIcon('Ortodonta')?.id).toBe('tooth')
    expect(matchTaskIcon('Zapłacić fakturę')?.id).toBe('pay')
    expect(matchTaskIcon('Sauna 20:00')?.id).toBe('sauna')
    expect(matchTaskIcon('Medytacja')?.id).toBe('yoga')
  })
  it('nie łapie przypadkowych słów', () => {
    expect(matchTaskIcon('Domknąć umowę')).toBeNull()
    expect(matchTaskIcon('Kupić domenę')?.id).toBe('shop')
    expect(matchTaskIcon('Lotto')).toBeNull()
  })
  it('szanuje zgodę i wybór ręczny', () => {
    const t = { title: 'Gym', kind: 'task' as const }
    expect(taskIconOf(t, {})).toBeNull()
    expect(taskIconOf(t, { taskIcons: true })?.id).toBe('gym')
    expect(taskIconOf({ ...t, icon: 'none' }, { taskIcons: true })).toBeNull()
    expect(taskIconOf({ ...t, icon: 'run' }, { taskIcons: false })?.id).toBe('run')
    expect(taskIconOf({ ...t, kind: 'meet' }, { taskIcons: true })).toBeNull()
  })
})
