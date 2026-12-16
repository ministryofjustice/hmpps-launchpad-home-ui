import * as cheerio from 'cheerio'
import request from 'supertest'
import {
  createMockAdjucationsService,
  createMockHmppsVisitAllocationService,
  createMockIncentivesService,
  createMockPersonalRelationshipsService,
  createMockPrisonService,
  createMockVisitSchedulerService,
} from '../../services/testutils/mocks'
import { AUDIT_EVENTS, auditService } from '../../services/audit/auditService'
import { balances } from '../../utils/mocks/balance'
import { appWithAllRoutes } from '../testutils/appSetup'

jest.mock('../../utils/featureFlag/featureFlagUtils', () => ({
  isFeatureEnabled: jest.fn(flag => flag === 'visits'),
}))

describe('GET /profile visit balance', () => {
  const prisonService = createMockPrisonService()
  const hmppsVisitAllocationService = createMockHmppsVisitAllocationService()
  const adjudicationsService = createMockAdjucationsService()
  const incentivesService = createMockIncentivesService()
  const visitSchedulerService = createMockVisitSchedulerService()
  const personalRelationshipsService = createMockPersonalRelationshipsService()
  const audit = jest.spyOn(auditService, 'audit')
  const app = appWithAllRoutes({
    services: {
      prisonService,
      hmppsVisitAllocationService,
      adjudicationsService,
      incentivesService,
      visitSchedulerService,
      personalRelationshipsService,
    },
  })

  beforeEach(() => {
    jest.clearAllMocks()
    audit.mockResolvedValue()
    prisonService.getBalances.mockResolvedValue(balances)
    visitSchedulerService.getNextVisit.mockResolvedValue(null)
    hmppsVisitAllocationService.getVisitBalances.mockResolvedValue({ prisonerId: 'sub', voBalance: 5, pvoBalance: 2 })
    adjudicationsService.hasAdjudications.mockResolvedValue({ hasAdjudications: false })
    incentivesService.getIncentivesSummaryFor.mockResolvedValue(null)
  })

  it('renders the total visit balance', async () => {
    hmppsVisitAllocationService.getVisitBalances.mockResolvedValue({ prisonerId: 'sub', voBalance: 5, pvoBalance: 2 })

    const response = await request(app).get('/profile')

    expect(response.status).toBe(200)
    const $ = cheerio.load(response.text)
    expect($('[data-test="visits-container"] .card__description[data-hj-suppress]').text().trim()).toBe('7')
    expect(hmppsVisitAllocationService.getVisitBalances).toHaveBeenCalledWith('sub')
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })

  it('returns an error when the visit allocation lookup fails', async () => {
    hmppsVisitAllocationService.getVisitBalances.mockRejectedValue(new Error('Visit allocation unavailable'))

    const response = await request(app).get('/profile')

    expect(response.status).toBe(500)
    expect(audit).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })

  it('renders the scheduled visit and matches visitor IDs to social contacts', async () => {
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-10T14:00:00',
      endTimestamp: '2030-01-10T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: [{ nomisPersonId: 1234 }, { nomisPersonId: 5678 }],
    })
    personalRelationshipsService.getContactNames.mockResolvedValue(
      new Map([[1234, { firstName: 'John', lastName: 'Smith' }]]),
    )

    const response = await request(app).get('/profile')

    expect(response.status).toBe(200)
    const $ = cheerio.load(response.text)
    const visits = $('[data-test="visits-container"]')
    expect(visits.text()).toContain('Thursday 10 January')
    expect(visits.text()).toContain('2.00pm to 3.30pm')
    expect(visits.text()).toContain('Social Contact')
    expect(visits.text()).toContain('John Smith')
    expect(visits.text()).toContain('Visitor name unavailable')
    expect(visitSchedulerService.getNextVisit).toHaveBeenCalledWith('sub')
    expect(personalRelationshipsService.getContactNames).toHaveBeenCalledWith([1234, 5678])
  })

  it('does not request contacts when there is no visit', async () => {
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(personalRelationshipsService.getContactNames).not.toHaveBeenCalled()
  })

  it('shows no visitors without requesting contacts for an empty visitor list', async () => {
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-10T14:00:00',
      endTimestamp: '2030-01-10T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: [],
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('No visitors')
    expect(personalRelationshipsService.getContactNames).not.toHaveBeenCalled()
  })

  it('shows no visitors when visitor details are unavailable', async () => {
    visitSchedulerService.getNextVisit.mockResolvedValue({
      startTimestamp: '2030-01-10T14:00:00',
      endTimestamp: '2030-01-10T15:30:00',
      visitStatus: 'BOOKED',
      visitType: 'SOCIAL',
      visitors: null,
    })
    const response = await request(app).get('/profile')
    expect(response.status).toBe(200)
    expect(response.text).toContain('No visitors')
    expect(personalRelationshipsService.getContactNames).not.toHaveBeenCalled()
  })

  it('returns an error when the scheduler lookup fails', async () => {
    visitSchedulerService.getNextVisit.mockRejectedValue(new Error('Scheduler unavailable'))
    const response = await request(app).get('/profile')
    expect(response.status).toBe(500)
    expect(audit).not.toHaveBeenCalledWith(expect.objectContaining({ what: AUDIT_EVENTS.VIEW_PROFILE }))
  })
})
