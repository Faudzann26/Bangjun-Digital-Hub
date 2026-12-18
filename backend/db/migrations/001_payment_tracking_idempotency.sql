-- Migrasi aman dan non-destruktif untuk pemisahan pembayaran, token tracking, dan idempotency pesanan.

ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_token UUID;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS verified_by_name TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS client_request_id UUID;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS client_request_hash TEXT;

DO $$
BEGIN
  ALTER TABLE orders ADD CONSTRAINT chk_orders_payment_status CHECK (payment_status IN ('pending', 'paid'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE orders ADD CONSTRAINT chk_orders_payment_method CHECK (payment_method IS NULL OR payment_method IN ('cash', 'qris'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Sinkronisasi data historis tanpa mengasumsikan metode pembayaran lama (tetap NULL jika belum tercatat).
UPDATE orders
SET payment_status = 'paid',
    paid_at = COALESCE(paid_at, created_at)
WHERE paid = TRUE AND payment_status <> 'paid';

UPDATE orders
SET tracking_token = gen_random_uuid()
WHERE tracking_token IS NULL;

ALTER TABLE orders ALTER COLUMN tracking_token SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_token ON orders(tracking_token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_client_request_id ON orders(client_request_id) WHERE client_request_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);

ALTER TABLE chat_history ADD COLUMN IF NOT EXISTS confidence REAL;
