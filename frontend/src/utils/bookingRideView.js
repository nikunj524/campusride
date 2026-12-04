function bookingFields(booking) {
  return {
    bookingId: booking.id,
    bookingStatus: booking.status,
    bookedSeats: booking.seats,
    totalPrice: booking.totalPrice,
    paymentStatus: booking.paymentStatus,
    passengerId: booking.passengerId,
    bookedAt: booking.createdAt,
  }
}

export async function loadBookingRide(booking, getRide) {
  const fields = bookingFields(booking)

  try {
    const ride = await getRide(booking.rideId)
    return { ...ride, ...fields }
  } catch {
    // The Booking Service remains the source of truth for a passenger's bookings.
    // A removed or legacy ride must not hide an otherwise valid booking record.
    return {
      id: booking.rideId,
      source: 'Ride details unavailable',
      destination: 'Ride details unavailable',
      departureTime: booking.createdAt,
      availableSeats: null,
      pricePerSeat: null,
      rideDetailsUnavailable: true,
      ...fields,
    }
  }
}
