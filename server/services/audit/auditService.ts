import { createAnalyticsService } from '@ministryofjustice/hmpps-prisoner-facing-web-analytics'
import config from '../../config'
import logger from '../../../logger'
import { formatLogMessage } from '../../utils/utils'

export const enum AUDIT_EVENTS {
  ERROR_PAGE = 'ERROR_PAGE',
  DELETE_APP_ACCESS = 'DELETE_APP_ACCESS',
  LOGGED_IN = 'LOGGED_IN',
  VIEW_ADJUDICATIONS = 'VIEW_ADJUDICATIONS',
  VIEW_CHARGE = 'VIEW_CHARGE',
  VIEW_DAMAGE_OBLIGATIONS = 'VIEW_DAMAGE_OBLIGATIONS',
  VIEW_EXTERNAL_PAGE = 'VIEW_EXTERNAL_PAGE',
  VIEW_HOMEPAGE = 'VIEW_HOMEPAGE',
  VIEW_PROFILE = 'VIEW_PROFILE',
  VIEW_REMOVE_APP_ACCESS = 'VIEW_REMOVE_APP_ACCESS',
  VIEW_SETTINGS = 'VIEW_SETTINGS',
  VIEW_TIMETABLE = 'VIEW_TIMETABLE',
  VIEW_TRANSACTIONS = 'VIEW_TRANSACTIONS',
  VIEW_VISITS = 'VIEW_VISITS',
}

export interface AuditEvent {
  what: AUDIT_EVENTS
  idToken?: { sub: string; establishment: { agency_id: string } }
  details?: object
}

export class AuditService {
  analyticsService

  constructor() {
    this.analyticsService = createAnalyticsService(logger)
  }

  async audit({ what, idToken, details }: AuditEvent) {
    if (config.webAnalytics.enabled === 'true') {
      try {
        const message = {
          what,
          who: idToken! ? idToken.sub : '',
          details: {
            ...details,
            agencyId: idToken! ? idToken.establishment.agency_id : '',
          },
        }
        const response = await this.analyticsService.logAnalytics(message)
        logger.info(`Sent Message to PFS Web Analytics with id ${response.MessageId}`)
      } catch (error) {
        logger.error(
          formatLogMessage(`Error sending message to SNS topic!`, idToken! ? idToken.establishment.agency_id : ''),
          error,
        )
      }
    }
  }
}

export const auditService = new AuditService()
