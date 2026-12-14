-- Piccolo Pizzeria — demo seed data
--
-- Mirrors src/lib/seed-data.ts (the real Piccolo menu) exactly — regenerated
-- programmatically from that file, not hand-maintained, so it can never
-- silently drift out of sync with the app's own source of truth again.
-- Run after the migrations to populate a fresh database with the real menu.
-- Safe to re-run: it clears the tables it seeds first.
--
--   psql "$DATABASE_URL" -f supabase/seed.sql   (or paste into the SQL Editor)

truncate table product_modifier_groups, modifiers, modifier_groups, products, categories,
  delivery_zones, promo_codes, opening_hours, special_hours restart identity cascade;

-- ---------------------------------------------------------------------------
-- Business settings
-- ---------------------------------------------------------------------------
insert into business_settings (
  id, name, tagline, phone, email, address_line1, address_line2, city, postcode,
  latitude, longitude, instagram_url, facebook_url, tiktok_url,
  ordering_paused, ordering_paused_message, asap_orders_enabled, scheduled_orders_enabled, delivery_enabled,
  current_wait_minutes, min_prep_minutes, max_advance_order_days, slot_interval_minutes,
  orders_per_slot, delivery_orders_per_slot, announcement_active, announcement_message, rewards_enabled
) values (
  1, 'Piccolo Pizzeria', 'Woodfired. Hand stretched. Piccolo.', '01642 000 000', 'hello@piccolopizzeria.co.uk',
  'Elm Tree Social Club', 'Bishopton Road West', 'Stockton-on-Tees', 'TS19 0QJ',
  54.5665, -1.3572, 'https://instagram.com/piccolo_pizzeria25', 'https://facebook.com/piccolopizzeria', null,
  false, '', true, true, false,
  25, 20, 5, 15,
  6, 3, false, null, false
) on conflict (id) do update set
  name = excluded.name, tagline = excluded.tagline, phone = excluded.phone, email = excluded.email,
  address_line1 = excluded.address_line1, address_line2 = excluded.address_line2, city = excluded.city, postcode = excluded.postcode,
  latitude = excluded.latitude, longitude = excluded.longitude, instagram_url = excluded.instagram_url, facebook_url = excluded.facebook_url, tiktok_url = excluded.tiktok_url,
  ordering_paused = excluded.ordering_paused, ordering_paused_message = excluded.ordering_paused_message,
  asap_orders_enabled = excluded.asap_orders_enabled, scheduled_orders_enabled = excluded.scheduled_orders_enabled, delivery_enabled = excluded.delivery_enabled,
  current_wait_minutes = excluded.current_wait_minutes, min_prep_minutes = excluded.min_prep_minutes, max_advance_order_days = excluded.max_advance_order_days,
  slot_interval_minutes = excluded.slot_interval_minutes, orders_per_slot = excluded.orders_per_slot, delivery_orders_per_slot = excluded.delivery_orders_per_slot;

-- ---------------------------------------------------------------------------
-- Weekly opening hours
-- ---------------------------------------------------------------------------
insert into opening_hours (day_of_week, is_open, open_time, close_time) values
  (0, true, '16:00', '20:30'),
  (1, false, '00:00', '00:00'),
  (2, false, '00:00', '00:00'),
  (3, true, '17:00', '21:00'),
  (4, true, '17:00', '21:00'),
  (5, true, '17:00', '21:30'),
  (6, true, '12:00', '21:30');

insert into special_hours (date, label, is_open, open_time, close_time) values
  ('2026-12-26', 'Boxing Day', false, null, null);

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
insert into categories (id, slug, name, description, sort_order) values
  ('11111111-1111-1111-1111-000000000001', 'pizzas', 'Pizzas', 'Straight from the trailer oven, made to order', 0),
  ('11111111-1111-1111-1111-000000000002', 'specials', 'Pizza Specials', 'Rotating specials, while they last', 1),
  ('11111111-1111-1111-1111-000000000003', 'pizza-sandwiches', 'Pizza Sandwiches', 'Our dough, folded and filled, baked in the wood oven', 2),
  ('11111111-1111-1111-1111-000000000004', 'dips', 'Dips', '', 3),
  ('11111111-1111-1111-1111-000000000005', 'drinks', 'Drinks', '', 4);

-- ---------------------------------------------------------------------------
-- Modifier groups & options
-- ---------------------------------------------------------------------------
insert into modifier_groups (id, name, description, required, min_select, max_select, free_selections, sort_order) values
  ('22222222-2222-2222-2222-000000000002', 'Extra Toppings', 'Fired fresh with your pizza', false, 0, 6, null, 0),
  ('22222222-2222-2222-2222-000000000003', 'Make It Yours', 'Any allergies or intolerances, please contact us before ordering', false, 0, 3, null, 0),
  ('22222222-2222-2222-2222-000000000004', 'Choose Your Dip', null, false, 0, 2, null, 0),
  ('22222222-2222-2222-2222-000000000005', 'Optional Extras', null, false, 0, 2, null, 0),
  ('22222222-2222-2222-2222-000000000006', 'Choose Your Toppings', 'Any 4 toppings are included — extra toppings after that are £1 each', false, 0, 8, 4, 1);

insert into modifiers (id, group_id, name, price_minor, sold_out, is_default, sort_order) values
  ('44444444-4444-4444-4444-000000000003', '22222222-2222-2222-2222-000000000002', 'Extra Fior di Latte Mozzarella', 150, false, false, 0),
  ('44444444-4444-4444-4444-000000000004', '22222222-2222-2222-2222-000000000002', 'Hot Honey Drizzle', 100, false, false, 1),
  ('44444444-4444-4444-4444-000000000005', '22222222-2222-2222-2222-000000000002', 'Jalapeños', 100, false, false, 2),
  ('44444444-4444-4444-4444-000000000006', '22222222-2222-2222-2222-000000000002', 'Crispy Onions', 100, false, false, 3),
  ('44444444-4444-4444-4444-000000000007', '22222222-2222-2222-2222-000000000002', 'Pickled Red Onion', 100, false, false, 4),
  ('44444444-4444-4444-4444-000000000008', '22222222-2222-2222-2222-000000000002', 'Extra Chorizo', 200, false, false, 5),
  ('44444444-4444-4444-4444-000000000009', '22222222-2222-2222-2222-000000000003', 'No Red Onion', 0, false, false, 0),
  ('44444444-4444-4444-4444-00000000000a', '22222222-2222-2222-2222-000000000003', 'No Tomato Sauce', 0, false, false, 1),
  ('44444444-4444-4444-4444-00000000000b', '22222222-2222-2222-2222-000000000003', 'Go Easy on the Cheese', 0, false, false, 2),
  ('44444444-4444-4444-4444-00000000000c', '22222222-2222-2222-2222-000000000004', 'Garlic Mayo', 100, false, false, 0),
  ('44444444-4444-4444-4444-00000000000d', '22222222-2222-2222-2222-000000000004', 'Frank''s RedHot Sauce', 100, false, false, 1),
  ('44444444-4444-4444-4444-00000000000e', '22222222-2222-2222-2222-000000000005', 'Black Pudding', 100, false, false, 0),
  ('44444444-4444-4444-4444-00000000000f', '22222222-2222-2222-2222-000000000005', 'Hash Browns', 100, false, false, 1),
  ('44444444-4444-4444-4444-000000000017', '22222222-2222-2222-2222-000000000006', 'Pepperoni', 150, false, false, 0),
  ('44444444-4444-4444-4444-000000000018', '22222222-2222-2222-2222-000000000006', 'Italian Salami', 150, false, false, 1),
  ('44444444-4444-4444-4444-000000000015', '22222222-2222-2222-2222-000000000006', 'Chorizo', 100, false, false, 2),
  ('44444444-4444-4444-4444-000000000019', '22222222-2222-2222-2222-000000000006', 'Roasted Ham', 150, false, false, 3),
  ('44444444-4444-4444-4444-00000000001a', '22222222-2222-2222-2222-000000000006', 'BBQ Pulled Pork', 150, false, false, 4),
  ('44444444-4444-4444-4444-00000000001b', '22222222-2222-2222-2222-000000000006', 'Chicken Tikka', 150, false, false, 5),
  ('44444444-4444-4444-4444-000000000010', '22222222-2222-2222-2222-000000000006', 'Extra Fior di Latte Mozzarella', 100, false, false, 6),
  ('44444444-4444-4444-4444-00000000001f', '22222222-2222-2222-2222-000000000006', 'Goats Cheese', 100, false, false, 7),
  ('44444444-4444-4444-4444-000000000011', '22222222-2222-2222-2222-000000000006', 'Hot Honey Drizzle', 100, false, false, 8),
  ('44444444-4444-4444-4444-000000000012', '22222222-2222-2222-2222-000000000006', 'Jalapeños', 100, false, false, 9),
  ('44444444-4444-4444-4444-000000000013', '22222222-2222-2222-2222-000000000006', 'Crispy Onions', 100, false, false, 10),
  ('44444444-4444-4444-4444-000000000014', '22222222-2222-2222-2222-000000000006', 'Pickled Red Onion', 100, false, false, 11),
  ('44444444-4444-4444-4444-000000000016', '22222222-2222-2222-2222-000000000006', 'Red Onion', 100, false, false, 12),
  ('44444444-4444-4444-4444-00000000001c', '22222222-2222-2222-2222-000000000006', 'Roasted Peppers', 100, false, false, 13),
  ('44444444-4444-4444-4444-00000000001d', '22222222-2222-2222-2222-000000000006', 'Chestnut Mushrooms', 100, false, false, 14),
  ('44444444-4444-4444-4444-000000000020', '22222222-2222-2222-2222-000000000006', 'Sweetcorn', 100, false, false, 15),
  ('44444444-4444-4444-4444-00000000001e', '22222222-2222-2222-2222-000000000006', 'Sweet Pineapple', 100, false, false, 16);

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------
insert into products (id, category_id, slug, name, description, price_minor, image_url, dietary, allergens, sold_out, featured, popular, is_new, sort_order, stock_limited, stock_remaining) values
  ('33333333-3333-3333-3333-000000000001', '11111111-1111-1111-1111-000000000001', 'margherita', 'Margherita', 'San Marzano DOP tomato, Fior di Latte mozzarella, fresh basil, extra virgin olive oil & aged Parmesan.', 1000, '/images/real/pizza-special-1.jpg', '{vegetarian}', '{gluten,dairy}', false, false, true, false, 0, false, null),
  ('33333333-3333-3333-3333-000000000002', '11111111-1111-1111-1111-000000000001', 'pepperoni', 'Pepperoni', 'San Marzano DOP tomato, Fior di Latte mozzarella, artisan pepperoni & a drizzle of homemade hot honey.', 1200, 'placeholder:pizzas:1', '{}', '{gluten,dairy}', false, false, true, false, 1, false, null),
  ('33333333-3333-3333-3333-000000000003', '11111111-1111-1111-1111-000000000001', 'meat-feast', 'Meat Feast', 'San Marzano DOP tomato, Fior di Latte mozzarella, Italian salami, roasted ham, pepperoni & spicy chorizo.', 1300, 'placeholder:pizzas:2', '{}', '{gluten,dairy}', false, false, false, false, 2, false, null),
  ('33333333-3333-3333-3333-000000000004', '11111111-1111-1111-1111-000000000001', 'hawaiian', 'Hawaiian', 'San Marzano DOP tomato, Fior di Latte mozzarella, roasted ham & sweet pineapple.', 1200, '/images/real/hawaiian-pizza.jpg', '{}', '{gluten,dairy}', false, false, false, false, 3, false, null),
  ('33333333-3333-3333-3333-000000000005', '11111111-1111-1111-1111-000000000001', 'vegetarian', 'Vegetarian', 'San Marzano DOP tomato, Fior di Latte mozzarella, roasted peppers, chestnut mushrooms & red onion.', 1100, '/images/real/pizza-vegetarian.jpg', '{vegetarian}', '{gluten,dairy}', false, false, false, false, 4, false, null),
  ('33333333-3333-3333-3333-000000000006', '11111111-1111-1111-1111-000000000001', 'goats-cheese', 'Goats Cheese', 'San Marzano DOP tomato, Fior di Latte mozzarella, goats cheese, red onion & rocket, finished with a balsamic glaze.', 1200, 'placeholder:pizzas:1', '{vegetarian}', '{gluten,dairy}', false, false, false, false, 5, false, null),
  ('33333333-3333-3333-3333-000000000007', '11111111-1111-1111-1111-000000000001', 'chicken-tikka', 'Chicken Tikka', 'Tikka masala base, tikka-marinated chicken, Fior di Latte mozzarella, red onion, jalapeños & our house sauce.', 1300, '/images/real/pizza-special-2.jpg', '{spicy}', '{gluten,dairy}', false, false, true, false, 6, false, null),
  ('33333333-3333-3333-3333-000000000008', '11111111-1111-1111-1111-000000000001', 'bbq-pulled-pork', 'BBQ Pulled Pork', 'San Marzano DOP tomato, Fior di Latte mozzarella, slow-cooked BBQ pulled pork, red onion & a rich BBQ drizzle.', 1300, '/images/real/bbq-pulled-pork-pizza.jpg', '{}', '{gluten,dairy}', false, false, false, false, 7, false, null),
  ('33333333-3333-3333-3333-000000000009', '11111111-1111-1111-1111-000000000001', 'cheesy-garlic-bread', 'Cheesy Garlic Bread', 'Our woodfired dough, topped with garlic butter and melted Fior di Latte mozzarella.', 900, 'placeholder:pizzas:2', '{vegetarian}', '{gluten,dairy}', false, false, false, false, 8, false, null),
  ('33333333-3333-3333-3333-000000000016', '11111111-1111-1111-1111-000000000001', 'build-your-own', 'Build Your Own Pizza', 'Our woodfired base with San Marzano DOP tomato & Fior di Latte mozzarella — any 4 toppings included, extra toppings £1 each.', 1300, 'placeholder:pizzas:1', '{}', '{gluten,dairy}', false, true, false, true, 9, false, null),
  ('33333333-3333-3333-3333-00000000000a', '11111111-1111-1111-1111-000000000002', 'buffalo-chicken-feta', 'Buffalo Chicken & Feta', 'Buffalo chicken, feta, finished with spring onion & house made ranch.', 1200, 'placeholder:specials:0', '{spicy}', '{gluten,dairy}', true, true, false, true, 0, false, null),
  ('33333333-3333-3333-3333-00000000000b', '11111111-1111-1111-1111-000000000002', 'this-weeks-special', 'This Week''s Special', 'A rotating special straight from the wood oven. Ask us what''s on today.', 1200, '/images/real/pizza-special-1.jpg', '{}', '{gluten,dairy}', false, true, false, false, 1, true, 6),
  ('33333333-3333-3333-3333-000000000017', '11111111-1111-1111-1111-000000000002', 'christmas-special', 'Christmas Special', 'San Marzano DOP tomato, Fior di Latte mozzarella, pancetta, brie & cranberry, finished with rosemary.', 1300, 'placeholder:specials:0', '{}', '{gluten,dairy}', false, true, false, true, 2, false, null),
  ('33333333-3333-3333-3333-000000000018', '11111111-1111-1111-1111-000000000002', 'cheeseburger', 'Cheeseburger', 'Seasoned ground beef, gherkins with house made burger sauce, finished with sesame seeds.', 1300, '/images/real/cheeseburger-pizza.jpg', '{}', '{gluten,dairy}', true, false, false, true, 3, false, null),
  ('33333333-3333-3333-3333-00000000000c', '11111111-1111-1111-1111-000000000003', 'pulled-pork-sandwich', 'Pulled Pork', 'BBQ pulled pork with homemade apple coleslaw, pickled red onion & finished with crispy onions.', 1000, '/images/real/pulled-pork-sandwich.jpg', '{}', '{gluten,dairy}', false, false, true, false, 0, false, null),
  ('33333333-3333-3333-3333-00000000000d', '11111111-1111-1111-1111-000000000003', 'chicken-tikka-sandwich', 'Chicken Tikka', 'Chicken tikka, crispy onions in an Indian slaw with green house sauce.', 1000, '/images/real/chicken-tikka-sandwich.jpg', '{spicy}', '{gluten,dairy}', false, false, false, false, 1, false, null),
  ('33333333-3333-3333-3333-00000000000e', '11111111-1111-1111-1111-000000000003', 'mortadella-burrata-sandwich', 'Mortadella & Burrata', 'Italian ham served with fresh burrata, pesto and topped with crushed pistachios.', 1000, '/images/real/mortadella-burrata.jpg', '{}', '{gluten,dairy,nuts}', false, true, false, false, 2, false, null),
  ('33333333-3333-3333-3333-00000000000f', '11111111-1111-1111-1111-000000000003', 'caprese-sandwich', 'Caprese', 'Fresh mozzarella, cherry tomatoes, fresh basil & pesto.', 800, 'placeholder:sides:1', '{vegetarian}', '{gluten,dairy,nuts}', true, false, false, false, 3, false, null),
  ('33333333-3333-3333-3333-000000000010', '11111111-1111-1111-1111-000000000003', 'breakfast-sandwich', 'Breakfast Sandwich', 'Bacon, sausage & fried egg.', 800, 'placeholder:sides:0', '{}', '{gluten,dairy,eggs}', true, false, false, false, 4, false, null),
  ('33333333-3333-3333-3333-000000000011', '11111111-1111-1111-1111-000000000004', 'garlic-mayo', 'Garlic Mayo', '', 100, 'placeholder:dips:0', '{vegetarian}', '{eggs}', false, false, false, false, 0, false, null),
  ('33333333-3333-3333-3333-000000000012', '11111111-1111-1111-1111-000000000004', 'franks-redhot', 'Frank''s RedHot Sauce', '', 100, 'placeholder:dips:0', '{vegan,spicy}', '{}', false, false, false, false, 1, false, null),
  ('33333333-3333-3333-3333-000000000013', '11111111-1111-1111-1111-000000000005', 'coca-cola', 'Coca-Cola', '330ml can', 150, 'placeholder:drinks:0', '{vegan}', '{}', false, false, false, false, 0, false, null),
  ('33333333-3333-3333-3333-000000000014', '11111111-1111-1111-1111-000000000005', 'diet-coke', 'Diet Coke', '330ml can', 150, 'placeholder:drinks:1', '{vegan}', '{}', false, false, false, false, 1, false, null),
  ('33333333-3333-3333-3333-000000000015', '11111111-1111-1111-1111-000000000005', 'still-water', 'Still Water', '500ml', 120, 'placeholder:drinks:0', '{vegan}', '{}', false, false, false, false, 2, false, null),
  ('33333333-3333-3333-3333-000000000019', '11111111-1111-1111-1111-000000000005', 'san-pellegrino-lemon', 'San Pellegrino Lemon', '330ml can', 250, 'placeholder:drinks:0', '{vegan}', '{}', false, false, false, false, 3, false, null),
  ('33333333-3333-3333-3333-00000000001a', '11111111-1111-1111-1111-000000000005', 'san-pellegrino-orange', 'San Pellegrino Orange', '330ml can', 250, 'placeholder:drinks:1', '{vegan}', '{}', false, false, false, false, 4, false, null);

insert into product_modifier_groups (product_id, modifier_group_id) values
  ('33333333-3333-3333-3333-000000000001', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000001', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000002', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000002', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000003', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000003', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000004', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000004', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000005', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000005', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000006', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000006', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000007', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000007', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000008', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000008', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-00000000000a', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-00000000000a', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-00000000000b', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000010', '22222222-2222-2222-2222-000000000005'),
  ('33333333-3333-3333-3333-000000000016', '22222222-2222-2222-2222-000000000006'),
  ('33333333-3333-3333-3333-000000000016', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000017', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000017', '22222222-2222-2222-2222-000000000003'),
  ('33333333-3333-3333-3333-000000000018', '22222222-2222-2222-2222-000000000002'),
  ('33333333-3333-3333-3333-000000000018', '22222222-2222-2222-2222-000000000003');

-- ---------------------------------------------------------------------------
-- Delivery zones
-- ---------------------------------------------------------------------------
insert into delivery_zones (postcode_prefixes, fee_minor, min_order_minor, free_delivery_threshold_minor, estimated_minutes) values
  ('{TS18}', 250, 1500, 3500, 35),
  ('{TS17,TS19}', 350, 1800, 4000, 40);

-- ---------------------------------------------------------------------------
-- Promo codes
-- ---------------------------------------------------------------------------
insert into promo_codes (code, type, value, min_basket_minor, usage_limit, times_used, active) values
  ('WELCOME10', 'percentage', 10, 1500, null, 0, true),
  ('PICCOLO5', 'fixed', 500, 2500, null, 0, true);

-- ---------------------------------------------------------------------------
-- Upsell rules
-- ---------------------------------------------------------------------------
insert into upsell_rules (trigger_type, trigger_product_id, trigger_category_id, suggested_product_id, sort_order) values
  ('category', null, '11111111-1111-1111-1111-000000000001', '33333333-3333-3333-3333-000000000011', 0),
  ('category', null, '11111111-1111-1111-1111-000000000001', '33333333-3333-3333-3333-000000000013', 1);
