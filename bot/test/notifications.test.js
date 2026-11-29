import assert from 'node:assert/strict'
import test, { after } from 'node:test'

const originalDryRunEnv = process.env.BOT_DRY_RUN
process.env.BOT_DRY_RUN = 'true'

const { config } = await import('../src/config.js')
const store = await import('../src/store.js')
const { notifyTransaction } = await import('../src/notifications.js')

after(() => {
  if (originalDryRunEnv === undefined) delete process.env.BOT_DRY_RUN
  else process.env.BOT_DRY_RUN = originalDryRunEnv
})

test('notifikasi tersimpan per user dan bisa ditandai dibaca', async () => {
  config.dryRun = true
  const userId = 'user-notifikasi'

  const first = await store.insertNotification({
    userId,
    title: 'Uang masuk tersimpan',
    body: 'Rp100.000 • Gaji',
    sourceId: 'pesan-1',
  })
  assert.equal(first.duplicate, false)

  const duplicate = await store.insertNotification({
    userId,
    title: 'Uang masuk tersimpan',
    body: 'Rp100.000 • Gaji',
    sourceId: 'pesan-1',
  })
  assert.equal(duplicate.duplicate, true)

  const second = await store.insertNotification({
    userId,
    title: 'Uang keluar tersimpan',
    body: 'Rp25.000 • Makan',
    sourceId: 'pesan-2',
  })

  const items = await store.listNotifications(userId)
  assert.equal(items.length, 2)
  assert.ok(items.some((item) => item.id === second.id))

  assert.equal(await store.markNotificationRead(userId, first.id), true)
  const afterRead = await store.listNotifications(userId)
  assert.ok(afterRead.some((item) => item.id === first.id && item.read_at))

  assert.equal(await store.markAllNotificationsRead(userId), 1)
  assert.equal((await store.listNotifications(userId)).every((item) => Boolean(item.read_at)), true)
})

test('jumlah notifikasi belum dibaca dihitung per user', async () => {
  config.dryRun = true
  const userId = 'user-badge'

  assert.equal(await store.countUnreadNotifications(userId), 0)
  await store.insertNotification({
    userId,
    title: 'Uang masuk tersimpan',
    body: 'Rp75.000 • Gaji',
    sourceId: 'badge-1',
  })
  await store.insertNotification({
    userId,
    title: 'Uang keluar tersimpan',
    body: 'Rp10.000 • Makan',
    sourceId: 'badge-2',
  })
  assert.equal(await store.countUnreadNotifications(userId), 2)

  const items = await store.listNotifications(userId)
  await store.markNotificationRead(userId, items[0].id)
  assert.equal(await store.countUnreadNotifications(userId), 1)
})

test('langganan push bisa disimpan, dibaca, dan dihapus', async () => {
  config.dryRun = true
  const userId = 'user-push'
  const subscription = {
    endpoint: 'https://example.test/push/1',
    keys: { p256dh: 'p256dh-value', auth: 'auth-value' },
  }

  await store.upsertPushSubscription(userId, subscription)
  const items = await store.listPushSubscriptions(userId)
  assert.equal(items.length, 1)
  assert.equal(items[0].endpoint, subscription.endpoint)

  await store.removePushSubscription(userId, subscription.endpoint)
  assert.equal((await store.listPushSubscriptions(userId)).length, 0)
})

test('notifyTransaction aman saat VAPID belum dikonfigurasi', async () => {
  config.dryRun = true
  const result = await notifyTransaction({
    userId: 'user-tanpa-vapid',
    title: 'Uang masuk tersimpan',
    body: 'Rp50.000 • Gaji',
    sourceId: 'pesan-tanpa-vapid',
  })
  assert.ok(result?.id)
  assert.equal(result.duplicate, false)
})
