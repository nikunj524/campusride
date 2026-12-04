-- Supports the serializable active-booking check without changing or deleting
-- historical bookings or any Razorpay fields.
CREATE INDEX IF NOT EXISTS idx_bookings_ride_passenger ON bookings (ride_id, passenger_id);
