import { describe, expect, it } from 'vitest'
import { DEFAULT_FINANCING, readFinancing } from './calcShared'
import { contractInstallments } from './engine/contract'
import { curvePresets, parseMoney, simulateFinancing } from './engine/math'
import { decodeFinancing, encodeFinancing, financingFromSimulator } from './financingUrl'
import {
  canLinkSimulation,
  decodeCollection,
  decodePrepayment,
  encodeCollection,
  encodePrepayment,
  pageParamsFromSimulator
} from './pageLinks'
import { decodeState } from './urlState'

const simState = {
  mode: 'price',
  direction: 'forward',
  propertyValue: '250.000,00',
  downPayment: '50.000,00',
  months: 120,
  interest: 1.2,
  ratePeriod: 'am',
  startMonth: { year: 2027, month: 2 },
  activePreset: 'linear',
  curveControls: [...curvePresets.linear],
  sacre: false,
  trRate: '',
  advanced: { indexOn: false, indexRate: '', income: '' }
}

describe('contrato na URL (Antecipação e Cobrança)', () => {
  it('sem pv na URL usa o exemplo padrão', () => {
    expect(decodeFinancing(new URLSearchParams('n=12'))).toEqual(DEFAULT_FINANCING)
  })

  it('ida e volta com SAC, taxa anual e data', () => {
    const fin = { ...DEFAULT_FINANCING, propertyValue: '180.000,00', downPayment: '0,00', months: 240, interest: '11.5', ratePeriod: 'aa', system: 'sac', firstDue: '2027-05-15' }
    const params = encodeFinancing(fin)
    expect(params.toString()).toBe('pv=180000&dp=0&n=240&i=11.5&rp=aa&m=sac&d1=2027-05-15')
    expect(decodeFinancing(params)).toEqual(fin)
  })

  it('curva: preset vira p e curva editada vira c', () => {
    const preset = { ...DEFAULT_FINANCING, system: 'growing', activePreset: 'hill', curveControls: [...curvePresets.hill] }
    const presetParams = encodeFinancing(preset)
    expect(presetParams.get('p')).toBe('hill')
    expect(decodeFinancing(presetParams)).toEqual(preset)
    const custom = { ...DEFAULT_FINANCING, system: 'growing', activePreset: 'custom', curveControls: [0.5, 0.75, 1, 1.25, 1.5, 2] }
    const customParams = encodeFinancing(custom)
    expect(customParams.get('c')).toBe('0.5,0.75,1,1.25,1.5,2')
    expect(decodeFinancing(customParams)).toEqual(custom)
  })

  it('valores inválidos voltam ao padrão', () => {
    const fin = decodeFinancing(new URLSearchParams('pv=100000&n=9999&i=abc&m=xyz&d1=2027-02-30'))
    expect(fin.months).toBe(DEFAULT_FINANCING.months)
    expect(fin.interest).toBe(DEFAULT_FINANCING.interest)
    expect(fin.system).toBe('price')
    expect(fin.firstDue).toBe(DEFAULT_FINANCING.firstDue)
    expect(fin.downPayment).toBe('')
  })
})

describe('Antecipação na URL', () => {
  it('sem query mantém o exemplo de antes', () => {
    expect(decodePrepayment('')).toEqual({
      fin: DEFAULT_FINANCING,
      dateIso: '2027-03-10',
      mode: 'parcelas',
      marked: [],
      amount: '10.000,00',
      effect: 'prazo',
      proRata: 'dias'
    })
  })

  it('ida e volta: parcelas marcadas', () => {
    const state = { fin: { ...DEFAULT_FINANCING, months: 48 }, dateIso: '2027-06-01', mode: 'parcelas', marked: [48, 47], amount: '10.000,00', effect: 'parcela', proRata: 'parcelas' }
    const decoded = decodePrepayment('?' + encodePrepayment(state))
    expect(decoded).toEqual({ ...state, marked: [47, 48] })
  })

  it('ida e volta: valor', () => {
    const state = { fin: DEFAULT_FINANCING, dateIso: '2027-03-10', mode: 'valor', marked: [], amount: '25.000,50', effect: 'prazo', proRata: 'dias' }
    expect(decodePrepayment('?' + encodePrepayment(state))).toEqual(state)
  })

  it('parcelas marcadas fora do prazo são ignoradas', () => {
    expect(decodePrepayment('?pv=1000&n=12&marc=0,3,13,x,3').marked).toEqual([3])
  })
})

describe('Cobrança na URL', () => {
  it('sem query mantém o exemplo de antes', () => {
    expect(decodeCollection('')).toEqual({
      fin: DEFAULT_FINANCING,
      calcDate: '2027-04-25',
      noticeDate: '2027-04-10',
      finePct: '',
      moraPct: '',
      unpaid: [3, 4, 5],
      proRata: 'dias',
      minOverdue: '3',
      noticeRule: '10',
      moraDays: '30'
    })
  })

  it('ida e volta com aviso vazio e nenhuma parcela em aberto', () => {
    const state = { fin: DEFAULT_FINANCING, calcDate: '2027-08-01', noticeDate: '', finePct: '2', moraPct: '1', unpaid: [], proRata: 'parcelas', minOverdue: '2', noticeRule: '15', moraDays: '31' }
    expect(decodeCollection('?' + encodeCollection(state))).toEqual(state)
  })
})

describe('links do simulador para as páginas', () => {
  it('leva valor, entrada, prazo, taxa e sistema; 1ª parcela no dia 10 do mês inicial', () => {
    const page = decodePrepayment(pageParamsFromSimulator(simState))
    expect(page.fin).toMatchObject({ propertyValue: '250.000,00', downPayment: '50.000,00', months: 120, interest: '1.2', system: 'price', firstDue: '2027-02-10' })
    expect(page.dateIso).toBe('2027-05-10')
    const cob = decodeCollection(pageParamsFromSimulator(simState))
    expect(cob.noticeDate).toBe('2027-06-10')
    expect(cob.calcDate).toBe('2027-06-25')
  })

  it('a parcela da página é a mesma do simulador (Price e SAC)', () => {
    for (const mode of ['price', 'sac']) {
      const state = { ...simState, mode }
      const terms = readFinancing(decodePrepayment(pageParamsFromSimulator(state)).fin)
      const table = contractInstallments({ ...terms, dateIso: '2027-03-01' })
      const sim = simulateFinancing({
        property: parseMoney(state.propertyValue), down: parseMoney(state.downPayment), months: state.months,
        rate: state.interest / 100, mode, balloons: new Map(), curveControls: state.curveControls
      })
      expect(terms.principal).toBe(200000)
      expect(table.rows[0].payment).toBeCloseTo(sim.schedule[0].payment, 2)
      expect(table.rows[119].payment).toBeCloseTo(sim.schedule[119].payment, 2)
    }
    // Price: 200.000 × 1,2% / (1 − 1,012^−120)
    const pmt = 200000 * 0.012 / (1 - 1.012 ** -120)
    const terms = readFinancing(decodePrepayment(pageParamsFromSimulator(simState)).fin)
    expect(contractInstallments({ ...terms, dateIso: '2027-03-01' }).rows[0].payment).toBeCloseTo(pmt, 2)
  })

  it('a taxa anual continua anual', () => {
    const terms = readFinancing(decodePrepayment(pageParamsFromSimulator({ ...simState, interest: 12, ratePeriod: 'aa' })).fin)
    expect(terms.rate).toBeCloseTo(1.12 ** (1 / 12) - 1, 12)
  })

  it('voltar ao simulador com a query da página mantém o financiamento', () => {
    const decoded = decodeState(encodePrepayment(decodePrepayment(pageParamsFromSimulator({ ...simState, mode: 'sac' }))))
    expect(decoded).toMatchObject({ propertyValue: '250.000,00', downPayment: '50.000,00', months: 120, interest: 1.2, mode: 'sac' })
  })

  it('só oferece o link quando a página consegue refazer a simulação', () => {
    expect(canLinkSimulation(simState)).toBe(true)
    expect(canLinkSimulation({ ...simState, mode: 'growing' })).toBe(true)
    expect(canLinkSimulation({ ...simState, mode: 'compare' })).toBe(false)
    expect(canLinkSimulation({ ...simState, mode: 'ab' })).toBe(false)
    expect(canLinkSimulation({ ...simState, direction: 'inverse' })).toBe(false)
    expect(canLinkSimulation({ ...simState, sacre: true })).toBe(false)
    expect(canLinkSimulation({ ...simState, trRate: '0,1' })).toBe(false)
    expect(canLinkSimulation({ ...simState, advanced: { indexOn: true, indexRate: '4' } })).toBe(false)
  })
})
