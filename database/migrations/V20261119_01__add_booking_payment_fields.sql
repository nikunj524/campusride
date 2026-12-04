ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'NOT_STARTED',
    ADD COLUMN IF NOT EXISTS razorpay_order_id VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS razorpay_payment_id VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS payment_verified_at DATETIME(6) NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uk_bookings_razorpay_order_id ON bookings (razorpay_order_id);
CREATE UNIQUE INDEX IF NOT EXISTS uk_bookings_razorpay_payment_id ON bookings (razorpay_payment_id);
