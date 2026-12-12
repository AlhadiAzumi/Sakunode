import assert from 'node:assert/strict'
import test from 'node:test'
import { getInsight, getMonthTransactions, summarize } from '../src/lib/analytics.js'
import { currentMonthKey, shiftMonth } from '../src/lib/format.js'

test('ringkasan memisahkan tabungan dari pengeluaran', () => {
  const items = [
    { type: 'income', amount: 1_000_000, category: 'gaji' },
    { type: 'expense', amount: 250_000, category: 'makanan' },
    { type: 'expense', amount: 150_000, category: 'tabungan' },
  ]

  assert.deepEqual(summarize(items), {
    income: 1_000_000,
    expense: 250_000,
    savings: 150_000,
    balance: 600_000,
  })
})

test('insight bulan lalu membandingkan dengan bulan sebelumnya', () => {
  const month = shiftMonth(currentMonthKey(), -1)
  const previous = shiftMonth(month, -1)
  const transactions = [
    { id: '1', type: 'expense', amount: 120_000, category: 'makanan', date: `${month}-05` },
    { id: '2', type: 'expense', amount: 30_000, category: 'transport', date: `${month}-06` },
    { id: '3', type: 'expense', amount: 100_000, category: 'makanan', date: `${previous}-05` },
  ]
  const insight = getInsight(transactions, getMonthTransactions(transactions, month), month)

  assert.equal(insight.mode, 'month')
  assert.equal(insight.thisWeek, 150_000)
  assert.equal(insight.lastWeek, 100_000)
  assert.match(insight.headline, /naik 50%/)
  assert.match(insight.detail, /Makan & Minum/)
  assert.match(insight.previousLabel, /\d{4}/)
})

test('insight bulan tanpa pengeluaran tetap memberi arahan', () => {
  const month = shiftMonth(currentMonthKey(), -2)
  const insight = getInsight([], [], month)

  assert.equal(insight.mode, 'month')
  assert.match(insight.headline, /Belum ada pengeluaran/)
})
