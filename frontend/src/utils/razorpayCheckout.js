const CHECKOUT_URL = 'https://checkout.razorpay.com/v1/checkout.js'

export function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)

  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${CHECKOUT_URL}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Razorpay), { once: true })
      existing.addEventListener('error', () => reject(new Error('Unable to load Razorpay Checkout.')), { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = CHECKOUT_URL
    script.async = true
    script.onload = () => resolve(window.Razorpay)
    script.onerror = () => reject(new Error('Unable to load Razorpay Checkout.'))
    document.body.appendChild(script)
  })
}

export function checkoutOptions(order, onSuccess, onDismiss) {
  return {
    key: order.keyId,
    amount: order.amount,
    currency: order.currency,
    name: 'CampusRide',
    description: `Ride booking #${order.bookingId}`,
    order_id: order.orderId,
    handler: onSuccess,
    modal: { ondismiss: onDismiss },
    theme: { color: '#2563eb' },
  }
}
