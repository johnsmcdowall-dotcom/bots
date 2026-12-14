-- QR table ordering (Elm Tree Social Club): which of the 30 tables an order
-- came from, plus the extra cash/SMS bookkeeping the new admin flows need.
-- Nothing here touches existing order records' meaning — every new column
-- is nullable (or has a default that preserves current behaviour) so every
-- row written before this migration keeps reading exactly as it did.

alter table orders
  add column table_number text check (table_number ~ '^(0[1-9]|[12][0-9]|30)$');

-- Cash on Collection already existed (0012); this adds who/when confirmed
-- cash in hand, for the admin "Cash Received" action.
alter table orders
  add column cash_received_at timestamptz,
  add column cash_received_by text;

-- Order-ready SMS delivery tracking — lets staff see a failed text without
-- it ever blocking the order itself (see sendOrderReadySms / updateOrderStatus).
alter table orders
  add column ready_sms_sent_at timestamptz,
  add column ready_sms_status text check (ready_sms_status in ('sent', 'failed')),
  add column ready_sms_error text;

comment on column orders.table_number is 'Two-digit table number (01-30) from the QR the customer scanned at the Elm Tree Social Club; null for a normal (non-table) order.';
comment on column orders.cash_received_at is 'When staff confirmed cash in hand at collection (see markOrderCashCollected).';
comment on column orders.cash_received_by is 'Staff profile email that confirmed cash collection.';
comment on column orders.ready_sms_status is 'Outcome of the one "order ready" SMS attempt for this order; null if SMS was never attempted (e.g. Twilio not configured, or the order has no phone-capable notification path).';
