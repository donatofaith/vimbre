import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'

const db = new PGlite()
await db.exec('CREATE SCHEMA private; CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;')
await db.exec(readFileSync(new URL('../supabase/migrations/20261121170000_public_demo_allowance.sql', import.meta.url), 'utf8'))
const a = 'a'.repeat(64)
const b = 'b'.repeat(64)
const request = '00000000-0000-4000-8000-000000000001'
const other = '00000000-0000-4000-8000-000000000002'
const claim = async (hash, id) => (await db.query('SELECT public.public_demo_claim($1,$2) AS value', [hash, id])).rows[0].value
const finish = async (hash, id, success) => (await db.query('SELECT public.public_demo_finish($1,$2,$3) AS value', [hash, id, success])).rows[0].value
assert.deepEqual(await claim(a, request), { ok: true })
assert.deepEqual(await claim(a, other), { ok: false, code: 'busy' })
assert.equal(await finish(a, request, false), true)
assert.deepEqual(await claim(a, other), { ok: true })
assert.equal(await finish(a, other, true), true)
assert.deepEqual(await claim(a, request), { ok: false, code: 'used' })
assert.equal(await finish(b, request, true), false)
assert.deepEqual(await claim(b, request), { ok: true })
assert.equal(await finish(b, request, false), true)
assert.deepEqual(await claim(b, other), { ok: true })
for (let i = 0; i < 38; i++) {
  const hash = i.toString(16).padStart(64, '0')
  assert.deepEqual(await claim(hash, request), { ok: true })
  assert.equal(await finish(hash, request, true), true)
}
assert.deepEqual(await claim('c'.repeat(64), request), { ok: false, code: 'capacity' })
const grants = await db.query("SELECT has_function_privilege('anon', 'public.public_demo_claim(text,uuid)', 'EXECUTE') AS anon, has_function_privilege('authenticated', 'public.public_demo_claim(text,uuid)', 'EXECUTE') AS authenticated")
assert.deepEqual(grants.rows[0], { anon: false, authenticated: false })
console.log('Public demo allowance SQL passed: retry, in-flight, UTC cap and grants')
await db.close()
