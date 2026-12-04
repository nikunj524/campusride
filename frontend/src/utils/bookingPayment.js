import { bookingApi } from '../api/client'
import { checkoutOptions, loadRazorpayCheckout } from './razorpayCheckout'

export async function openBookingPayment(bookingId, { onVerified, onDismissed, onFailed }) {
  const { data: order } = await bookingApi.post(`/api/bookings/${bookingId}/payment-order`)
  const Razorpay = await loadRazorpayCheckout()
  if (!Razorpay) throw new Error('Unable to load Razorpay Checkout.')

  let checkoutOutcomeHandled = false
  const checkout = new Razorpay(checkoutOptions(
    order,
    async ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
      checkoutOutcomeHandled = true
      await onVerified({ razorpay_order_id, razorpay_payment_id, razorpay_signature })
    },
    () => {
      if (!checkoutOutcomeHandled) onDismissed()
    }
  ))

  checkout.on('payment.failed', () => {
    checkoutOutcomeHandled = true
    onFailed()
  })
  checkout.open()
}
