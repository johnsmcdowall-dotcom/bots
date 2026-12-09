-- Walk-in capacity tracking
--
-- Walk-in customers never go through online checkout, so they never appear
-- in `orders` and never count against a time slot's capacity. Without this,
-- the oven's real throughput (online + walk-in combined) could be
-- overcommitted purely by online orders filling every slot while walk-ins
-- keep arriving on top of them. Staff log a walk-in against a slot from the
-- admin board; it holds capacity the same way a real order would, with no
-- fake customer/payment data and no line in the revenue stats.
create table walk_in_bookings (
  id uuid primary key default gen_random_uuid(),
  date_iso date not null,
  time text not null,
  method text not null check (method in ('collection', 'delivery')),
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  created_by uuid references profiles(id) on delete set null
);

create index walk_in_bookings_date_method_idx on walk_in_bookings (date_iso, method);

alter table walk_in_bookings enable row level security;

-- Staff-only, same as orders — guests have no reason to see or touch this.
-- getBookedCounts reads it server-side with the service-role client, same
-- as it reads orders, so guest checkout's capacity check still works
-- without needing any grant for anon/authenticated reads here.
grant select, insert, delete on walk_in_bookings to authenticated;

create policy "walk_in_bookings_staff_all" on walk_in_bookings for all
  using (is_staff()) with check (is_staff());
