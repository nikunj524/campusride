import test from 'node:test'
import assert from 'node:assert/strict'
import { canPayForBooking, paymentActionLabel, paymentStatusLabel } from './paymentUi.js'

test('shows Pay Now only for confirmed unpaid bookings', () => {
  assert.equal(canPayForBooking({ status: 'CONFIRMED', paymentStatus: 'NOT_STARTED' }), true)
  assert.equal(canPayForBooking({ status: 'CONFIRMED', paymentStatus: 'ORDER_CREATED' }), true)
  assert.equal(canPayForBooking({ status: 'PENDING', paymentStatus: 'NOT_STARTED' }), false)
  assert.equal(canPayForBooking({ status: 'REJECTED', paymentStatus: 'NOT_STARTED' }), false)
  assert.equal(canPayForBooking({ status: 'CONFIRMED', paymentStatus: 'PAID' }), false)
  assert.equal(canPayForBooking({ status: 'CANCELLED', paymentStatus: 'NOT_STARTED' }), false)
})

test('renders safe payment status labels', () => {
  assert.equal(paymentStatusLabel('PAID'), 'Payment paid')
  assert.equal(paymentStatusLabel('FAILED'), 'Payment failed')
})

test('uses the appropriate payment action for resumable payment states', () => {
  assert.equal(paymentActionLabel('NOT_STARTED'), 'Pay Now')
  assert.equal(paymentActionLabel('ORDER_CREATED'), 'Continue Payment')
  assert.equal(paymentActionLabel('FAILED'), 'Retry Payment')
})
