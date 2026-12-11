const { chromium } = require('playwright')
const { zipSync, strToU8 } = require('fflate')
const assert = require('node:assert/strict')

;(async () => {
  const { createServer } = await import('vite')
  const server = await createServer({ server: { host: '127.0.0.1', port: 5173, strictPort: true } })
  await server.listen()
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const user = { id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', email: 'owner@example.invalid', email_confirmed_at: new Date().toISOString(), app_metadata: {}, user_metadata: {} }
    const company = { id: '22222222-2222-4222-8222-222222222222', name: 'Records test company', team_mode: 'small', created_by: user.id, contact_email: user.email }
    const profile = { id: user.id, company_id: company.id, full_name: 'Record Owner', email: user.email, role: 'hr_admin', active: true, department_id: '33333333-3333-4333-8333-333333333333' }
    const folder = { id: '44444444-4444-4444-8444-444444444444', name: 'Client Alpha', company_id: company.id, type: 'client', description: 'Client work', owner_id: user.id, created_by: user.id, archived_at: null, updated_at: '2026-12-10T12:00:00Z' }
    const notes = []
    const stored = []
    await page.route('https://*.supabase.co/**', async route => {
      const req = route.request(), url = new URL(req.url())
      let args = null; try { args = req.postDataJSON() } catch {}
      let body = {}, status = 200
      if (url.pathname.endsWith('/token')) body = { access_token: 'record-token', refresh_token: 'record-refresh', expires_in: 3600, token_type: 'bearer', user }
      else if (url.pathname.endsWith('/user')) body = user
      else if (url.pathname.endsWith('/companies')) body = company
      else if (url.pathname.endsWith('/profiles')) body = req.headers().accept?.includes('vnd.pgrst.object') ? profile : [profile]
      else if (url.pathname.endsWith('/workspace_records')) body = [folder]
      else if (url.pathname.endsWith('/record_context_items')) {
        if (req.method() === 'POST') {
          stored.push(args)
          notes.unshift({ id: 'note-' + notes.length, ...args, source_kind: args.source_kind || 'manual', created_at: new Date().toISOString() })
          body = notes[0]
        } else body = notes
      }
      else if (url.pathname.endsWith('/actions') || url.pathname.endsWith('/decisions')) body = []
      else if (url.pathname.endsWith('/company_active_member_count')) body = 2
      else if (url.pathname.endsWith('/work_notification_inbox')) body = { unread: 0, count: 0, items: [] }
      else if (url.pathname.endsWith('/my_day_summary')) body = { pending_drafts: 0, completed_sections: [] }
      else if (url.pathname.endsWith('/myday_alerts')) body = []
      else if (url.pathname.endsWith('/myday_preferences')) body = { timezone: 'Europe/London' }
      else if (url.pathname.endsWith('/myday_tasks')) body = { rows: [], count: 0, today: '2026-12-10', counts: {}, has_work: false, context_waiting: [] }
      else if (url.pathname.endsWith('/myday_notes')) body = { rows: [], count: 0 }
      else if (url.pathname.endsWith('/my_invitation')) body = []
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    })
    await page.goto('http://127.0.0.1:5173/login')
    await page.getByLabel('Email address').fill(user.email)
    await page.getByLabel('Password', { exact: true }).fill('test-password')
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    await page.getByRole('heading', { name: /^Good (morning|afternoon|evening), / }).waitFor()
    await page.goto('http://127.0.0.1:5173/app/records')
    await page.getByRole('heading', { name: 'Records', exact: true }).waitFor()
    await page.getByRole('link', { name: 'Client Alpha', exact: true }).click()
    await page.getByRole('heading', { name: 'Client Alpha', exact: true }).waitFor()
    await page.getByRole('tab', { name: 'Notes' }).click()
    await page.getByRole('button', { name: 'Add note' }).click()
    await page.getByLabel('Title', { exact: true }).fill('First note')
    await page.getByLabel('Note', { exact: true }).fill('A client delivery update')
    await page.getByRole('button', { name: 'Save note' }).click()
    await page.getByText('A client delivery update', { exact: true }).waitFor()
    assert.equal(stored.length, 1)
    assert.equal(stored[0].record_id, folder.id)
    assert.equal(stored[0].company_id, company.id)

    await page.getByLabel('Search notes').fill('absent')
    assert(await page.getByText('No notes match these filters.').isVisible())
    await page.getByLabel('Search notes').fill('')
    const doc = zipSync({
      'word/document.xml': strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Imported &amp; reviewed</w:t></w:r></w:p></w:body></w:document>')
    })
    await page.getByLabel('Import Word document', { exact: true }).last().setInputFiles({
      name: 'meeting.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from(doc)
    })
    await page.getByRole('heading', { name: 'Review imported note' }).waitFor()
    assert.equal(await page.getByLabel('Title', { exact: true }).inputValue(), 'meeting')
    assert.equal(await page.locator('.wr-note-form textarea').inputValue(), 'Imported & reviewed')
    await page.getByLabel('Private to me').check()
    await page.getByRole('button', { name: 'Save note' }).click()
    await page.getByText('Imported & reviewed', { exact: true }).waitFor()
    assert.equal(stored.length, 2)
    assert.equal(stored[1].is_private, true)
    await page.getByLabel('Filter note visibility').selectOption('private')
    await page.waitForFunction(() => document.querySelectorAll('.wr-note-item').length === 1)
    await page.getByLabel('Filter note visibility').selectOption('all')
    await page.waitForFunction(() => document.querySelectorAll('.wr-note-item').length === 2)
    for(const width of [320, 360, 390, 430, 640, 768, 834, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      assert(!await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'Notes page overflows at ' + width)
    }
    await page.getByRole('tab', { name: 'Client summary' }).click()
    assert(await page.getByText('Client work', { exact: true }).last().isVisible())
    assert(await page.getByText('2', { exact: true }).first().isVisible())
    assert.equal(errors.length, 0, JSON.stringify(errors))
    console.log(JSON.stringify({ notes: 'passed', wordImport: 'passed', privacy: 'passed', clientSummary: 'passed', widths: [320,360,390,430,640,768,834,1024,1280,1440,1920], pageErrors: errors }))
  } finally {
    await browser.close()
    await server.close()
  }
})().catch(error => { console.error(error); process.exit(1) })
