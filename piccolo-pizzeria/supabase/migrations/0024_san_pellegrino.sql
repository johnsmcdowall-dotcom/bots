do $$
declare
  v_drinks_id uuid;
begin
  select id into v_drinks_id from categories where slug = 'drinks';

  if v_drinks_id is not null then
    insert into products (category_id, slug, name, description, price_minor, image_url, dietary, allergens, sold_out, featured, popular, is_new, sort_order, stock_limited, stock_remaining)
    select v_drinks_id, slug, name, description, price_minor, image_url, array['vegan'], array[]::text[], false, false, false, false, sort_order, false, null
    from (values
      ('san-pellegrino-lemon', 'San Pellegrino Lemon', '330ml can', 250, 'placeholder:drinks:0', 3),
      ('san-pellegrino-orange', 'San Pellegrino Orange', '330ml can', 250, 'placeholder:drinks:1', 4)
    ) as new_drinks(slug, name, description, price_minor, image_url, sort_order)
    where not exists (
      select 1 from products p where p.category_id = v_drinks_id and p.slug = new_drinks.slug
    );
  end if;
end $$;
