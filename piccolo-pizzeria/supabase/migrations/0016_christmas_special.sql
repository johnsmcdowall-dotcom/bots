-- Adds the Christmas Special pizza: pancetta, brie & cranberry, finished
-- with rosemary, on the usual tomato & mozzarella base. Looks up the
-- "specials" category and the "Extra Toppings" / "Make It Yours" modifier
-- groups by slug/name, same approach as the other additive menu migrations.
do $$
declare
  v_specials_category_id uuid;
  v_extras_group_id uuid;
  v_remove_group_id uuid;
  v_product_id uuid;
begin
  select id into v_specials_category_id from categories where slug = 'specials';
  select id into v_extras_group_id from modifier_groups where name = 'Extra Toppings';
  select id into v_remove_group_id from modifier_groups where name = 'Make It Yours';

  if v_specials_category_id is null or v_extras_group_id is null or v_remove_group_id is null then
    raise exception 'Expected categories/modifier_groups rows not found — is this the Piccolo menu database?';
  end if;

  insert into products (
    category_id, slug, name, description, price_minor, image_url,
    dietary, allergens, sold_out, featured, popular, is_new, sort_order
  ) values (
    v_specials_category_id, 'christmas-special', 'Christmas Special',
    'San Marzano DOP tomato, Fior di Latte mozzarella, pancetta, brie & cranberry, finished with rosemary.',
    1300, 'placeholder:specials:0',
    '{}', '{gluten,dairy}', false, true, false, true,
    (select coalesce(max(sort_order), -1) + 1 from products where category_id = v_specials_category_id)
  )
  returning id into v_product_id;

  insert into product_modifier_groups (product_id, modifier_group_id) values
    (v_product_id, v_extras_group_id),
    (v_product_id, v_remove_group_id);
end $$;
