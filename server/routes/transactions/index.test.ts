import type { Express, NextFunction, Request, Response } from 'express'
import request from 'supertest'
import { AccountCodes } from '../../constants/transactions'

import {
  createMockPrisonerFinanceService,
  createMockPrisonRegisterService,
  createMockPrisonService,
} from '../../services/testutils/mocks'

import { balances } from '../../utils/mocks/balance'
import { damageObligation, offenderTransaction } from '../../utils/mocks/transactions'

import { appWithAllRoutes } from '../testutils/appSetup'
import { AUDIT_EVENTS, auditService } from '../../services/audit/auditService'

jest.mock('../../constants/featureFlags', () => ({
  Features: {
    Adjudications: 'adjudications',
    Settings: 'settings',
    Transactions: 'transactions',
    Visits: 'visits',
  },
  featureFlags: {
    transactions: {
      enabled: true,
      allowedPrisons: ['MDI'],
    },
  },
}))

jest.mock('../../middleware/featureFlag/featureFlag', () => {
  return {
    __esModule: true,
    default: jest.fn(() => {
      return (_req: Request, _res: Response, next: NextFunction): void => {
        next()
      }
    }),
  }
})

let app: Express
const auditServiceSpy = jest.spyOn(auditService, 'audit')

const prisonService = createMockPrisonService()
const prisonRegisterService = createMockPrisonRegisterService()
const prisonerFinanceService = createMockPrisonerFinanceService()

const mockServices = {
  prisonService,
  prisonRegisterService,
}

describe('GET /transactions', () => {
  beforeEach(() => {
    jest.clearAllMocks()

    auditServiceSpy.mockResolvedValue()
    prisonerFinanceService.getSubAccountBalance.mockResolvedValue({
      subAccountId: 'account-id',
      balanceDateTime: '2026-01-01T00:00:00Z',
      amount: 1250,
    })
    prisonRegisterService.getAgencyDescription.mockImplementation(
      async agencyId =>
        new Map([
          ['CKI', 'Cookham Wood (HMP)'],
          ['FMI', 'Foston Hall (HMP)'],
        ]).get(agencyId) || '',
    )
    app = appWithAllRoutes({
      services: { prisonService, prisonRegisterService, prisonerFinanceService },
    })
  })

  it('should render spends transactions', async () => {
    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

    const res = await request(app).get('/transactions')

    expect(res.status).toBe(200)
    expect(res.text).toContain('Cookham Wood (HMP)')
    expect(mockServices.prisonService.getBalances).toHaveBeenCalledWith('12345', 'sub', '67890')
    expect(prisonerFinanceService.getSubAccountBalance).toHaveBeenCalledWith('sub', 'SPENDS')
    expect(res.text).toContain('£12.50')
    expect(mockServices.prisonRegisterService.getAgencyDescription).toHaveBeenCalledWith(offenderTransaction.agencyId)
    expect(mockServices.prisonService.getTransactions).toHaveBeenCalledWith(
      'sub',
      AccountCodes.SPENDS,
      expect.any(Date),
      expect.any(Date),
      '67890',
    )
  })

  it('should audit spends transactions', async () => {
    const mockNow = new Date('2025-01-10')
    jest.spyOn(Date, 'now').mockImplementation(() => mockNow.getTime())

    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

    await request(app).get('/transactions')

    expect(auditServiceSpy).toHaveBeenCalledTimes(1)
    expect(auditServiceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        what: AUDIT_EVENTS.VIEW_TRANSACTIONS,
        details: {
          transactionType: 'spends',
          dateRangeFrom: new Date('2025-01-01'),
          dateRangeTo: new Date('2025-01-10'),
        },
      }),
    )
  })

  it('should audit transactions with a selected date', async () => {
    const mockNow = new Date('2025-01-10')
    jest.spyOn(Date, 'now').mockImplementation(() => mockNow.getTime())

    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

    await request(app).get('/transactions?selectedDate=2024-12-25')

    expect(auditServiceSpy).toHaveBeenCalledTimes(1)
    expect(auditServiceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        what: AUDIT_EVENTS.VIEW_TRANSACTIONS,
        details: {
          transactionType: 'spends',
          dateRangeFrom: new Date('2024-12-01'),
          dateRangeTo: new Date('2024-12-31T23:59:59.999Z'),
          selectedDate: '2024-12-25',
        },
      }),
    )
  })

  it('should render private transactions', async () => {
    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

    const res = await request(app).get('/transactions/private')

    expect(res.status).toBe(200)
    expect(mockServices.prisonService.getBalances).toHaveBeenCalledWith('12345', 'sub', '67890')
    expect(prisonerFinanceService.getSubAccountBalance).toHaveBeenCalledWith('sub', 'CASH')
    expect(res.text).toContain('£12.50')
    expect(mockServices.prisonRegisterService.getAgencyDescription).toHaveBeenCalledWith(offenderTransaction.agencyId)
    expect(mockServices.prisonService.getTransactions).toHaveBeenCalledWith(
      'sub',
      AccountCodes.PRIVATE,
      expect.any(Date),
      expect.any(Date),
      '67890',
    )
  })

  it('should audit private transactions', async () => {
    const mockNow = new Date('2025-01-10')
    jest.spyOn(Date, 'now').mockImplementation(() => mockNow.getTime())

    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

    await request(app).get('/transactions/private')

    expect(auditServiceSpy).toHaveBeenCalledTimes(1)
    expect(auditServiceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        what: AUDIT_EVENTS.VIEW_TRANSACTIONS,
        details: {
          transactionType: 'private',
          dateRangeFrom: new Date('2025-01-01'),
          dateRangeTo: new Date('2025-01-10'),
        },
      }),
    )
  })

  it('should render savings transactions', async () => {
    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

    const res = await request(app).get('/transactions/savings')

    expect(res.status).toBe(200)
    expect(mockServices.prisonService.getBalances).toHaveBeenCalledWith('12345', 'sub', '67890')
    expect(prisonerFinanceService.getSubAccountBalance).toHaveBeenCalledWith('sub', 'SAVINGS')
    expect(res.text).toContain('£12.50')
    expect(mockServices.prisonRegisterService.getAgencyDescription).toHaveBeenCalledWith(offenderTransaction.agencyId)
    expect(mockServices.prisonService.getTransactions).toHaveBeenCalledWith(
      'sub',
      AccountCodes.SAVINGS,
      expect.any(Date),
      expect.any(Date),
      '67890',
    )
  })

  it('should audit savings transactions', async () => {
    const mockNow = new Date('2025-01-10')
    jest.spyOn(Date, 'now').mockImplementation(() => mockNow.getTime())

    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

    await request(app).get('/transactions/savings')

    expect(auditServiceSpy).toHaveBeenCalledTimes(1)
    expect(auditServiceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        what: AUDIT_EVENTS.VIEW_TRANSACTIONS,
        details: {
          transactionType: 'savings',
          dateRangeFrom: new Date('2025-01-01'),
          dateRangeTo: new Date('2025-01-10'),
        },
      }),
    )
  })

  it('should render damage obligations transactions', async () => {
    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getDamageObligations.mockResolvedValue({
      damageObligations: [damageObligation, { ...damageObligation, prisonId: 'OTHER', status: 'INACTIVE' }],
    })

    const res = await request(app).get('/transactions/damage-obligations')

    expect(res.status).toBe(200)
    expect(res.text).toContain('Foston Hall (HMP)')
    expect(mockServices.prisonService.getBalances).toHaveBeenCalledWith('12345', 'sub', '67890')
    expect(mockServices.prisonRegisterService.getAgencyDescription).toHaveBeenCalledWith(damageObligation.prisonId)
    expect(mockServices.prisonService.getDamageObligations).toHaveBeenCalledWith('sub', '67890')
    expect(prisonerFinanceService.getSubAccountBalance).not.toHaveBeenCalled()
  })

  it('renders a zero finance balance', async () => {
    prisonService.getBalances.mockResolvedValue(balances)
    prisonService.getTransactions.mockResolvedValue([])
    prisonerFinanceService.getSubAccountBalance.mockResolvedValue({
      subAccountId: 'account-id',
      balanceDateTime: '2026-01-01T00:00:00Z',
      amount: 0,
    })
    const res = await request(app).get('/transactions/spends')
    expect(res.status).toBe(200)
    expect(res.text).toContain('£0.00')
  })

  it('returns an error when the finance API fails', async () => {
    prisonService.getBalances.mockResolvedValue(balances)
    prisonerFinanceService.getSubAccountBalance.mockRejectedValue(new Error('Finance unavailable'))
    const res = await request(app).get('/transactions/spends')
    expect(res.status).toBe(500)
    expect(auditServiceSpy).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_TRANSACTIONS }))
  })

  it('renders descriptions for each transaction agency and handles missing IDs', async () => {
    prisonService.getBalances.mockResolvedValue(balances)
    prisonService.getTransactions.mockResolvedValue([
      { ...offenderTransaction, relatedOffenderTransactions: [] },
      { ...offenderTransaction, relatedOffenderTransactions: [] },
      { ...offenderTransaction, agencyId: 'FMI', relatedOffenderTransactions: [] },
      { ...offenderTransaction, agencyId: undefined, relatedOffenderTransactions: [] },
    ])

    const res = await request(app).get('/transactions')

    expect(res.status).toBe(200)
    expect(res.text).toContain('Cookham Wood (HMP)')
    expect(res.text).toContain('Foston Hall (HMP)')
    expect(prisonRegisterService.getAgencyDescription).toHaveBeenCalledTimes(2)
    expect(prisonRegisterService.getAgencyDescription).toHaveBeenCalledWith('CKI')
    expect(prisonRegisterService.getAgencyDescription).toHaveBeenCalledWith('FMI')
  })

  it('surfaces failures to retrieve agency descriptions', async () => {
    prisonService.getBalances.mockResolvedValue(balances)
    prisonService.getTransactions.mockResolvedValue([offenderTransaction])
    prisonRegisterService.getAgencyDescription.mockRejectedValue(new Error('Register unavailable'))

    const res = await request(app).get('/transactions')

    expect(res.status).toBe(500)
    expect(auditServiceSpy).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_TRANSACTIONS }))
  })

  it('should audit damage obligations transactions', async () => {
    mockServices.prisonService.getBalances.mockResolvedValue(balances)
    mockServices.prisonService.getDamageObligations.mockResolvedValue({
      damageObligations: [damageObligation],
    })

    await request(app).get('/transactions/damage-obligations')

    expect(auditServiceSpy).toHaveBeenCalledTimes(1)
    expect(auditServiceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        what: AUDIT_EVENTS.VIEW_DAMAGE_OBLIGATIONS,
      }),
    )
  })

  const transactionUrls = ['/transactions', '/transactions/spends', '/transactions/private', '/transactions/savings']

  describe.each(transactionUrls)('%s date validation', baseUrl => {
    it('should render for a valid date string (2025-09-30)', async () => {
      mockServices.prisonService.getBalances.mockResolvedValue(balances)
      mockServices.prisonService.getTransactions.mockResolvedValue([offenderTransaction])

      const res = await request(app).get(`${baseUrl}?selectedDate=2025-09-30`)

      expect(res.status).toBe(200)
      expect(mockServices.prisonService.getBalances).toHaveBeenCalled()
      expect(mockServices.prisonRegisterService.getAgencyDescription).toHaveBeenCalled()
      expect(mockServices.prisonService.getTransactions).toHaveBeenCalled()
      expect(auditServiceSpy).toHaveBeenCalledTimes(1)
    })

    const invalidDates = ['2025-30-09', '30/09/2025', '2025-09', '2025-09-30T00:00:00.000Z', '2025-09-31']
    it.each(invalidDates)(`should redirect to ${baseUrl} for an invalid date string (%s)`, async date => {
      const res = await request(app).get(`${baseUrl}?selectedDate=${date}`)

      expect(res.status).toBe(302)
      expect(res.headers.location).toBe(baseUrl)
      expect(mockServices.prisonService.getBalances).not.toHaveBeenCalled()
      expect(mockServices.prisonRegisterService.getAgencyDescription).not.toHaveBeenCalled()
      expect(mockServices.prisonService.getTransactions).not.toHaveBeenCalled()
      expect(auditServiceSpy).not.toHaveBeenCalled()
    })
  })
})
