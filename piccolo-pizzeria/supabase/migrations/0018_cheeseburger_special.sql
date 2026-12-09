-- Marks Buffalo Chicken & Feta as sold out, and adds the new Cheeseburger
-- pizza special (seasoned ground beef, gherkins, house burger sauce, sesame
-- seeds) — added sold out, ready to switch on when it goes on sale.
-- Looks up rows by slug/name, same approach as the other menu migrations,
-- so it's safe to run regardless of what has already run.
update products
set sold_out = true
where slug = 'buffalo-chicken-feta';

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
    v_specials_category_id, 'cheeseburger', 'Cheeseburger',
    'Seasoned ground beef, gherkins with house made burger sauce and finished with sesame seeds.',
    1300, '/images/real/cheeseburger-pizza.jpg',
    '{}', '{gluten,dairy}', true, false, false, true,
    (select coalesce(max(sort_order), -1) + 1 from products where category_id = v_specials_category_id)
  )
  returning id into v_product_id;

  insert into product_modifier_groups (product_id, modifier_group_id) values
    (v_product_id, v_extras_group_id),
    (v_product_id, v_remove_group_id);
end $$;
