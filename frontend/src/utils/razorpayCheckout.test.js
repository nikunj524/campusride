import test from 'node:test'
import assert from 'node:assert/strict'
import { checkoutOptions } from './razorpayCheckout.js'

test('initializes checkout only with backend-provided order details', () => {
  const options = checkoutOptions(
    { bookingId: 4, keyId: 'rzp_test_public', orderId: 'order_test_1', amount: 12550, currency: 'INR' },
    () => {},
    () => {}
  )

  assert.equal(options.order_id, 'order_test_1')
  assert.equal(options.amount, 12550)
  assert.equal(options.currency, 'INR')
  assert.equal(options.key, 'rzp_test_public')
})
