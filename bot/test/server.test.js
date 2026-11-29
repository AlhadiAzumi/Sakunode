import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, before, test } from 'node:test'

const savedEnv = {
  BOT_DRY_RUN: process.env.BOT_DRY_RUN,
  VERCEL: process.env.VERCEL,
  WEB_ORIGIN: process.env.WEB_ORIGIN,
}

// Import server.js tanpa memulai port 3001 dan dengan origin tambahan.
process.env.BOT_DRY_RUN = 'true'
process.env.VERCEL = '1'
process.env.WEB_ORIGIN = 'https://extra.example.com/'

const { default: app } = await import('../src/server.js')

let server
let base

before(async () => {
  server = app.listen(0)
  await once(server, 'listening')
  base = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
})

test('preflight OPTIONS diizinkan untuk origin production', async () => {
  const response = await fetch(`${base}/api/link/request`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://sakuflow-mu.vercel.app',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'authorization,content-type',
    },
  })

  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://sakuflow-mu.vercel.app')
  assert.match(response.headers.get('access-control-allow-methods') || '', /POST/)
})

test('domain baru dan domain lama sama sama diizinkan', async () => {
  for (const origin of ['https://sakunode.web.id', 'https://sakuflow-mu.vercel.app']) {
    const response = await fetch(`${base}/api/link/status`, {
      headers: { Origin: origin },
    })
    assert.equal(response.headers.get('access-control-allow-origin'), origin)
  }
})

test('WEB_ORIGIN dengan trailing slash dinormalisasi', async () => {
  const response = await fetch(`${base}/api/link/status`, {
    headers: { Origin: 'https://extra.example.com' },
  })

  assert.equal(response.headers.get('access-control-allow-origin'), 'https://extra.example.com')
})

test('request OTP mengembalikan kode walau WhatsApp gagal', async () => {
  const response = await fetch(`${base}/api/link/request`, {
    method: 'POST',
    headers: {
      Origin: 'https://sakuflow-mu.vercel.app',
      Authorization: 'Bearer token-uji',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ phone: '081234567890' }),
  })

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://sakuflow-mu.vercel.app')
  const data = await response.json()
  assert.equal(data.ok, true)
  assert.match(data.otp, /^\d{6}$/)
  assert.match(data.linkToken, /^[a-f0-9]{32}$/)
  assert.equal(data.delivered, false)
  assert.equal(data.phone, '6281234567890')
})

test('webhook memakai payload.entry dan mencatat log OTP', async () => {
  // Bersihkan link demo dari test sebelumnya supaya status mengambil nomor ini.
  await fetch(`${base}/api/link`, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer token-uji' },
  })

  const phone = '0811111111111'
  const request = await fetch(`${base}/api/link/request`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer token-uji',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ phone }),
  })
  const { otp, linkToken, phone: normalizedPhone } = await request.json()

  const webhookBody = JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [{
      id: 'entry-otp',
      changes: [{
        value: {
          messages: [{
            id: `wamid.otp.${Date.now()}`,
            from: normalizedPhone,
            text: { body: `/verif ${otp} ${linkToken}` },
          }],
          statuses: [{
            id: 'wamid.status.uji',
            status: 'delivered',
            recipient_id: normalizedPhone,
          }],
        },
      }],
    }],
  })

  const logs = []
  const originalLog = console.log
  console.log = (...args) => logs.push(args.map((item) => String(item)).join(' '))

  let response
  try {
    response = await fetch(`${base}/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: webhookBody,
    })
  } finally {
    console.log = originalLog
  }

  assert.equal(response.status, 200)
  assert.equal(await response.text(), 'EVENT_RECEIVED')
  assert.ok(logs.some((line) => line.includes('[Step 1 - JSON Ready]')))
  assert.ok(logs.some((line) => line.includes('[Step 2 - WA Status]')))
  assert.ok(logs.some((line) => line.includes('[Step 3 - Msg]')))
  assert.ok(logs.some((line) => line.includes('[Step 4 - DB Result]')))
  assert.ok(logs.some((line) => line.includes('[Step 5 - Reply Sent]')))

  const status = await fetch(`${base}/api/link/status`, {
    headers: { Authorization: 'Bearer token-uji' },
  })
  const statusData = await status.json()
  assert.equal(statusData.linked, true)
})

test('uji push butuh auth dan menolak mode uji', async () => {
  const unauth = await fetch(`${base}/api/push/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
  assert.equal(unauth.status, 401)

  const response = await fetch(`${base}/api/push/test`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer token-uji',
      'Content-Type': 'application/json',
    },
    body: '{}',
  })
  assert.equal(response.status, 503)
  const data = await response.json()
  assert.match(data.error, /mode uji/i)
})

test('webhook tanpa signature Meta ditolak saat app secret aktif', async () => {
  const { config } = await import('../src/config.js')
  const savedSecret = config.appSecret
  const savedDryRun = config.dryRun
  config.appSecret = 'rahasia-uji'
  config.dryRun = false

  try {
    const response = await fetch(`${base}/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ object: 'whatsapp_business_account', entry: [] }),
    })
    assert.equal(response.status, 401)
    assert.equal(await response.text(), 'UNAUTHORIZED')
  } finally {
    config.appSecret = savedSecret
    config.dryRun = savedDryRun
  }
})
