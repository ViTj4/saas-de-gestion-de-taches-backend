import { describe, it, expect } from '@jest/globals'
import { createProjectSchema, updateProjectSchema, addContributorSchema, searchUsersQuerySchema } from '../../src/validators/project-schemas'
import { validate, expectInvalid } from '../helpers/validation'

describe('validators/project-schemas', () => {
  for (const [schema, field, limit, base] of [[createProjectSchema, 'name', 100, { name: 'Project' }],
    [createProjectSchema, 'description', 500, { name: 'Project' }]] as const) {
    it(`${field} respects its ${limit} character boundary`, () => {
      expect(validate({ body: schema }, {
        body: { ...base, [field]: 'x'.repeat(limit) }
      }).nextCalls).toBe(1)
      expectInvalid(validate({ body: schema }, {
        body: { ...base, [field]: 'x'.repeat(limit + 1) }
      }))
    })
  }

  it('projects validate contributor emails and contributor roles', () => {
    expect(validate({ body: createProjectSchema }, {
      body: { name: 'Project', contributors: [] }
    }).nextCalls).toBe(1)
    expectInvalid(validate({ body: createProjectSchema }, {
      body: { name: 'Project', contributors: [{ $ne: null }] }
    }))
    expectInvalid(validate({ body: addContributorSchema }, {
      body: { email: 'alice@example.com', role: 'OWNER' }
    }))
    expect(validate({ body: addContributorSchema }, {
      body: { email: 'alice@example.com', role: 'CONTRIBUTOR' }
    }).nextCalls).toBe(1)
    expect(validate({ body: updateProjectSchema }, { body: {} }).nextCalls).toBe(1)
  })

  it('user search permits browsing and short searches but rejects malformed filters and pagination', () => {
    for (const query of [['alice'], { $ne: null }, 'a'.repeat(101)]) {
      expectInvalid(validate({ query: searchUsersQuerySchema }, { query: { query } }))
    }
    const result = validate({ query: searchUsersQuerySchema }, { query: { query: '  alice  ' } })
    expect(result.nextCalls).toBe(1)
    expect(result.request.query.query).toBe('alice')
    for (const query of [undefined, '', 'a', '  ']) {
      const browse = validate({ query: searchUsersQuerySchema }, { query: { query } })
      expect(browse.nextCalls).toBe(1)
      expect(browse.request.query.page).toBe(1)
    }
    for (const page of [0, -1, 1.5, 10001, 'invalid', ['1']]) {
      expectInvalid(validate({ query: searchUsersQuerySchema }, { query: { page } }))
    }
    const secondPage = validate({ query: searchUsersQuerySchema }, { query: { page: '2' } })
    expect(secondPage.nextCalls).toBe(1)
    expect(secondPage.request.query.page).toBe(2)
  })
})
