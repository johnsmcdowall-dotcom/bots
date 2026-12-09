-- Add the full topping range to "Choose Your Toppings" (used by Build Your Own Pizza)
do $$
declare
  v_group_id uuid;
begin
  select id into v_group_id from modifier_groups where name = 'Choose Your Toppings';

  if v_group_id is not null then
    update modifier_groups set max_select = 8 where id = v_group_id;

    insert into modifiers (group_id, name, price_minor, sold_out, is_default, sort_order)
    select v_group_id, name, price_minor, false, false, sort_order
    from (values
      ('Red Onion', 100, 6),
      ('Pepperoni', 150, 7),
      ('Italian Salami', 150, 8),
      ('Roasted Ham', 150, 9),
      ('BBQ Pulled Pork', 150, 10),
      ('Buffalo Chicken', 150, 11),
      ('Roasted Peppers', 100, 12),
      ('Chestnut Mushrooms', 100, 13),
      ('Sweet Pineapple', 100, 14),
      ('Goats Cheese', 100, 15),
      ('Feta', 100, 16)
    ) as new_toppings(name, price_minor, sort_order)
    where not exists (
      select 1 from modifiers m where m.group_id = v_group_id and m.name = new_toppings.name
    );
  end if;
end $$;
