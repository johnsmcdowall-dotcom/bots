-- Reorder "Choose Your Toppings" so meats are listed first.
-- This only changes display order (sort_order) — pricing of the free
-- allowance is based on price, not list position, so this has no effect
-- on which toppings end up free.
do $$
declare
  v_group_id uuid;
begin
  select id into v_group_id from modifier_groups where name = 'Choose Your Toppings';

  if v_group_id is not null then
    update modifiers set sort_order = ordered.sort_order
    from (values
      ('Pepperoni', 0),
      ('Italian Salami', 1),
      ('Chorizo', 2),
      ('Roasted Ham', 3),
      ('BBQ Pulled Pork', 4),
      ('Chicken Tikka', 5),
      ('Extra Fior di Latte Mozzarella', 6),
      ('Goats Cheese', 7),
      ('Hot Honey Drizzle', 8),
      ('Jalapeños', 9),
      ('Crispy Onions', 10),
      ('Pickled Red Onion', 11),
      ('Red Onion', 12),
      ('Roasted Peppers', 13),
      ('Chestnut Mushrooms', 14),
      ('Sweetcorn', 15),
      ('Sweet Pineapple', 16)
    ) as ordered(name, sort_order)
    where modifiers.group_id = v_group_id and modifiers.name = ordered.name;
  end if;
end $$;
