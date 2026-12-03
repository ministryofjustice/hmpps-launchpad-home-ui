import nock from 'nock'
import config from '../../../config'
import PrisonRegisterApiClient from './client'

describe('PrisonRegisterApiClient', () => {
  const originalUrl = config.apis.prisonRegister.url
  const url = 'http://prison-register.test'
  let client: PrisonRegisterApiClient

  beforeEach(() => {
    config.apis.prisonRegister.url = `${url}/`
    client = new PrisonRegisterApiClient('system-token')
  })

  afterEach(() => {
    config.apis.prisonRegister.url = originalUrl
    nock.cleanAll()
  })

  it('requests an agency using the system token and handles a trailing slash in the URL', async () => {
    const agency = { agencyId: 'SHEFCC', description: 'Sheffield Crown Court' }
    const scope = nock(url)
      .get('/api/agencies/SHEFCC')
      .matchHeader('Authorization', 'Bearer system-token')
      .reply(200, agency)

    await expect(client.getAgency('SHEFCC', 'prisoner', 'current')).resolves.toEqual(agency)
    expect(scope.isDone()).toBe(true)
  })

  it('returns null for an unknown agency', async () => {
    nock(url).get('/api/agencies/UNKNOWN').reply(404)
    await expect(client.getAgency('UNKNOWN', 'prisoner', 'current')).resolves.toBeNull()
  })

  it('propagates other API errors', async () => {
    nock(url).get('/api/agencies/MDI').reply(403)
    await expect(client.getAgency('MDI', 'prisoner', 'current')).rejects.toMatchObject({ status: 403 })
  })
})
