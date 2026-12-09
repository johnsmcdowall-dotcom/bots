-- Adds real photos for the BBQ Pulled Pork pizza and the Pulled Pork
-- sandwich. Looked up by slug, not id, and a plain update of existing
-- rows — safe to run regardless of what has already run.

update products
set image_url = '/images/real/bbq-pulled-pork-pizza.jpg'
where slug = 'bbq-pulled-pork';

update products
set image_url = '/images/real/pulled-pork-sandwich.jpg'
where slug = 'pulled-pork-sandwich';
