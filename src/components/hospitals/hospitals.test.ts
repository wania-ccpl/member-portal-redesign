import { describe, expect, it } from 'vitest'
import type { Hospital } from '@/api/types'
import { citiesOf, filterHospitals, findSpecs, isPhone, kmFrom, kmLabel, matches, nearest } from './hospitals'

const h = (id: string, city: string, services: Hospital['services'], lat: number, lng: number, specialities: string[] = []): Hospital => ({
  id,
  name: id.replace(/-/g, ' '),
  city,
  area: 'Clifton',
  tier: 'A',
  specialities,
  phone: '021-1',
  email: 'a@b.pk',
  cashless: true,
  services,
  lat,
  lng,
})

const list = [
  h('seaside-hospital', 'Karachi', ['IPD', 'OPD'], 24.8138, 67.0301, ['Cardiology']),
  h('gulshan-centre', 'Karachi', ['OPD'], 24.9215, 67.0934),
  h('lakeview-general', 'Lahore', ['IPD'], 31.5112, 74.3455),
  h('ravi-medical', 'Lahore', ['OPD'], 31.5381, 74.3275),
  h('shifa', 'Lahore', ['OPD'], 31.4697, 74.2728),
]

describe('hospital helpers', () => {
  it('lists cities by hospital count with URL keys', () => {
    expect(citiesOf(list)).toEqual([
      { name: 'Lahore', key: 'lahore', count: 3 },
      { name: 'Karachi', key: 'karachi', count: 2 },
    ])
  })

  it('searches name, area and specialities', () => {
    expect(matches(list[0]!, 'SEASIDE')).toBe(true)
    expect(matches(list[0]!, 'clif')).toBe(true)
    expect(matches(list[0]!, 'cardio')).toBe(true)
    expect(matches(list[0]!, 'oncology')).toBe(false)
    expect(matches(list[0]!, '  ')).toBe(true)
  })

  it('filters by service and search together', () => {
    const karachi = list.filter((x) => x.city === 'Karachi')
    expect(filterHospitals(karachi, 'all', '').map((x) => x.id)).toEqual(['seaside-hospital', 'gulshan-centre'])
    expect(filterHospitals(karachi, 'IPD', '').map((x) => x.id)).toEqual(['seaside-hospital'])
    expect(filterHospitals(karachi, 'OPD', 'gulshan').map((x) => x.id)).toEqual(['gulshan-centre'])
    expect(filterHospitals(karachi, 'IPD', 'gulshan')).toEqual([])
  })

  it('measures great-circle distance', () => {
    expect(kmFrom([24.8607, 67.0011], [24.8607, 67.0011])).toBe(0)
    // Karachi to Lahore is about 1,030 km as the crow flies
    expect(kmFrom([24.8607, 67.0011], [31.5204, 74.3587])).toBeGreaterThan(1000)
    expect(kmFrom([24.8607, 67.0011], [31.5204, 74.3587])).toBeLessThan(1060)
  })

  it('sorts nearest first and caps the list', () => {
    const near = nearest(list, [31.52, 74.35], 3)
    expect(near.map((x) => x.hospital.id)).toEqual(['lakeview-general', 'ravi-medical', 'shifa'])
    expect(near[0]!.km).toBeLessThan(near[1]!.km)
    expect(nearest(list, [24.86, 67.0]).length).toBe(5)
  })

  it('labels distance with one decimal under 10 km', () => {
    expect(kmLabel(3.44)).toBe('3.4 km')
    expect(kmLabel(27.6)).toBe('28 km')
  })

  it('finds specialties by title or problem', () => {
    expect(findSpecs('').length).toBe(6)
    expect(findSpecs('back pain').map(([k]) => k)).toEqual(['Orthopaedics'])
    expect(findSpecs('HEART').map(([k]) => k)).toEqual(['Cardiology'])
    expect(findSpecs('xyz')).toEqual([])
  })

  it('accepts a reachable phone number only', () => {
    expect(isPhone('0300 1234567')).toBe(true)
    expect(isPhone('021-35870044')).toBe(true)
    expect(isPhone('+92 300 1234567')).toBe(true)
    expect(isPhone('12345')).toBe(false)
    expect(isPhone('0300 12345ab')).toBe(false)
    expect(isPhone('')).toBe(false)
  })
})
