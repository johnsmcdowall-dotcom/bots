-- Swap Feta and Buffalo Chicken for Sweetcorn and Chicken Tikka on "Choose Your Toppings"
do $$
declare
  v_group_id uuid;
begin
  select id into v_group_id from modifier_groups where name = 'Choose Your Toppings';

  if v_group_id is not null then
    delete from modifiers where group_id = v_group_id and name in ('Feta', 'Buffalo Chicken');

    insert into modifiers (group_id, name, price_minor, sold_out, is_default, sort_order)
    select v_group_id, name, price_minor, false, false, sort_order
    from (values
      ('Sweetcorn', 100, 17),
      ('Chicken Tikka', 150, 18)
    ) as new_toppings(name, price_minor, sort_order)
    where not exists (
      select 1 from modifiers m where m.group_id = v_group_id and m.name = new_toppings.name
    );
  end if;
end $$;
