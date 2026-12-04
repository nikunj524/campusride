export function canPayForBooking(booking) {
  return booking?.status === 'CONFIRMED' && !['PAID', 'CANCELLED'].includes(booking.paymentStatus || 'NOT_STARTED')
}

export function paymentStatusLabel(status) {
  const labels = {
    NOT_STARTED: 'Payment not started',
    ORDER_CREATED: 'Payment pending',
    PAID: 'Payment paid',
    FAILED: 'Payment failed',
    CANCELLED: 'Payment cancelled',
  }
  return labels[status || 'NOT_STARTED'] || 'Payment not started'
}

export function paymentActionLabel(status) {
  if (status === 'ORDER_CREATED') return 'Continue Payment'
  if (status === 'FAILED') return 'Retry Payment'
  return 'Pay Now'
}
