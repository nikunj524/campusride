import test from 'node:test'
import assert from 'node:assert/strict'
import { loadBookingRide } from './bookingRideView.js'

const booking = {
  id: 44,
  rideId: 12,
  passengerId: 1,
  status: 'CONFIRMED',
  seats: 2,
  totalPrice: 300,
  paymentStatus: 'PAID',
  createdAt: '2026-11-20T10:00:00',
}

test('keeps every booking visible when one ride-detail request fails', async () => {
  const records = await Promise.all([
    loadBookingRide(booking, async () => { throw new Error('ride unavailable') }),
    loadBookingRide({ ...booking, id: 45, rideId: 13, paymentStatus: 'NOT_STARTED' }, async () => ({
      id: 13, source: 'Campus', destination: 'Library', pricePerSeat: 150,
    })),
  ])

  assert.equal(records.length, 2)
  assert.equal(records[0].rideDetailsUnavailable, true)
  assert.equal(records[0].bookingId, 44)
  assert.equal(records[0].bookingStatus, 'CONFIRMED')
  assert.equal(records[0].paymentStatus, 'PAID')
  assert.equal(records[0].totalPrice, 300)
  assert.equal(records[1].rideDetailsUnavailable, undefined)
  assert.equal(records[1].bookingId, 45)
})
