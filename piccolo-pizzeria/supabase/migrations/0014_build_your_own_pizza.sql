-- Adds a "Build Your Own Pizza" product: our base pizza, then the customer
-- picks any 4 toppings for free, with further toppings beyond that at £1
-- each. Looks up the existing "pizzas" category and the "Choose Your Base" /
-- "Make It Yours" modifier groups by slug/name rather than hardcoded ids,
-- since this migration doesn't know (and shouldn't assume) which ids this
-- particular database actually seeded them with.
alter table modifier_groups add column if not exists free_selections int check (free_selections >= 0);
comment on column modifier_groups.free_selections is 'When set, the first this-many selected options (by sort_order) are free; only selections beyond that are charged. NULL means every selection is charged as normal.';

do $$
declare
  v_pizzas_category_id uuid;
  v_base_group_id uuid;
  v_remove_group_id uuid;
  v_toppings_group_id uuid;
  v_product_id uuid;
begin
  select id into v_pizzas_category_id from categories where slug = 'pizzas';
  select id into v_base_group_id from modifier_groups where name = 'Choose Your Base';
  select id into v_remove_group_id from modifier_groups where name = 'Make It Yours';

  if v_pizzas_category_id is null or v_base_group_id is null or v_remove_group_id is null then
    raise exception 'Expected categories/modifier_groups rows not found — is this the Piccolo menu database?';
  end if;

  insert into modifier_groups (name, description, required, min_select, max_select, free_selections, sort_order)
  values ('Choose Your Toppings', 'Any 4 toppings are included — extra toppings after that are £1 each', false, 0, 6, 4, 1)
  returning id into v_toppings_group_id;

  insert into modifiers (group_id, name, price_minor, sort_order) values
    (v_toppings_group_id, 'Extra Fior di Latte Mozzarella', 100, 0),
    (v_toppings_group_id, 'Hot Honey Drizzle', 100, 1),
    (v_toppings_group_id, 'Jalapeños', 100, 2),
    (v_toppings_group_id, 'Crispy Onions', 100, 3),
    (v_toppings_group_id, 'Pickled Red Onion', 100, 4),
    (v_toppings_group_id, 'Chorizo', 100, 5);

  insert into products (
    category_id, slug, name, description, price_minor, image_url,
    dietary, allergens, sold_out, featured, popular, is_new, sort_order
  ) values (
    v_pizzas_category_id, 'build-your-own', 'Build Your Own Pizza',
    'Our woodfired base with San Marzano DOP tomato & Fior di Latte mozzarella — any 4 toppings included, extra toppings £1 each.',
    1300, 'placeholder:pizzas:1',
    '{}', '{gluten,dairy}', false, true, false, true,
    (select coalesce(max(sort_order), -1) + 1 from products where category_id = v_pizzas_category_id)
  )
  returning id into v_product_id;

  insert into product_modifier_groups (product_id, modifier_group_id) values
    (v_product_id, v_base_group_id),
    (v_product_id, v_toppings_group_id),
    (v_product_id, v_remove_group_id);
end $$;
