import { createAnalyticsService, AnalyticsService } from '@ministryofjustice/hmpps-prisoner-facing-web-analytics'
import { AUDIT_EVENTS, AuditService } from './auditService'
import config from '../../config'

jest.mock('@ministryofjustice/hmpps-prisoner-facing-web-analytics')

const idToken = { sub: 'user', establishment: { agency_id: '2' } }

describe('auditService', () => {
  const mockAnalyticsService = {
    logAnalytics: jest.fn(),
  } as unknown as AnalyticsService

  let auditService: AuditService

  beforeEach(() => {
    jest.resetAllMocks()
    jest.mocked(createAnalyticsService).mockReturnValue(mockAnalyticsService)

    auditService = new AuditService()
  })

  it('should not send an audit using hmpps audit client if audit.enabled is false', () => {
    config.webAnalytics.enabled = 'false'
    auditService.audit({ what: AUDIT_EVENTS.VIEW_HOMEPAGE, idToken })

    expect(mockAnalyticsService.logAnalytics).toHaveBeenCalledTimes(0)
  })

  it('should send an audit using hmpps audit client if audit enabled is true', () => {
    config.webAnalytics.enabled = 'true'
    auditService.audit({ what: AUDIT_EVENTS.VIEW_HOMEPAGE, idToken })

    expect(mockAnalyticsService.logAnalytics).toHaveBeenCalledTimes(1)
    expect(mockAnalyticsService.logAnalytics).toHaveBeenCalledWith({
      what: AUDIT_EVENTS.VIEW_HOMEPAGE,
      who: 'user',
      details: {
        agencyId: '2',
      },
    })
  })

  it('should include any additional details', () => {
    config.webAnalytics.enabled = 'true'

    auditService.audit({ what: AUDIT_EVENTS.VIEW_HOMEPAGE, idToken, details: { page: '1', sort: 'asc' } })

    expect(mockAnalyticsService.logAnalytics).toHaveBeenCalledTimes(1)
    expect(mockAnalyticsService.logAnalytics).toHaveBeenCalledWith({
      what: AUDIT_EVENTS.VIEW_HOMEPAGE,
      who: 'user',
      details: {
        page: '1',
        sort: 'asc',
        agencyId: '2',
      },
    })
  })
})
