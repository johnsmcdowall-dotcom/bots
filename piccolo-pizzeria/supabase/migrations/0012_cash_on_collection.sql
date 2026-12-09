-- Cash on Collection: a customer can choose to pay in person at pickup
-- instead of by card. payment_status stays 'pending' until staff mark it
-- collected (see markOrderCashCollected) — payment_method is what tells the
-- admin board and the confirmation page that's expected, not a failure.
alter table orders
  add column payment_method text not null default 'card' check (payment_method in ('card', 'cash'));

alter table business_settings
  add column cash_on_collection_enabled boolean not null default true,
  add column cash_on_collection_max_minor int not null default 5000 check (cash_on_collection_max_minor > 0);
