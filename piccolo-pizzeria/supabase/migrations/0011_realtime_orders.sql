-- The admin Live Orders board subscribes to postgres_changes on `orders`
-- (see OrderBoard.tsx) so staff see new/updated orders without refreshing.
-- That subscription only fires if the table is in the supabase_realtime
-- publication — it isn't, by default, for any table.
alter publication supabase_realtime add table orders;
