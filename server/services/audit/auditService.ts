import { SNSClient, PublishCommand } from '@aws-sdk/client-sns'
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
  idToken?: { sub: string; establishment: { agency_id: string }; booking: { id: string } }
  details?: object
}

export declare class AuditService {
  audit(event: AuditEvent): Promise<void>
}

export const auditService: AuditService = {
  audit: async ({ what, idToken, details }: AuditEvent) => {
    if (config.audit.enabled === 'true') {
      try {
        const message = {
          action: what,
          who: idToken! ? idToken.sub : '',
          service: config.audit.serviceName,
          details: JSON.stringify({
            ...details,
            bookingId: idToken! ? idToken.booking.id : '',
            agencyId: idToken! ? idToken.establishment.agency_id : '',
          }),
        }
        const snsClient = new SNSClient()

        const analyticsMessage = new PublishCommand({
          TopicArn: process.env.PFS_SNS_ANALYTICS_ARN,
          Message: JSON.stringify(message),
        })

        const response = await snsClient.send(analyticsMessage)
        logger.info(`Sent Message to PFS Web Analytics with id ${response.MessageId}`)
      } catch (error) {
        logger.error(
          formatLogMessage(
            `Error sending message to SNS topic!`,
            idToken! ? idToken.sub : '',
            idToken! ? idToken.establishment.agency_id : '',
          ),
          error,
        )
      }
    }
  },
}
