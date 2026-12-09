-- Update the Chicken Tikka sandwich's description to the owner's new wording,
-- give it a real photo, and restore the Mortadella & Burrata sandwich with its
-- own real photo (it was marked sold out while no photo existed for it).
--
-- Looked up by slug, not id, since the live database's actual row ids are
-- unconfirmed. Plain updates on existing rows — nothing is inserted or
-- deleted, so this is safe to run regardless of what has already run.

update products
set
  description = 'Chicken tikka, crispy onions in an Indian slaw with green house sauce.',
  image_url = '/images/real/chicken-tikka-sandwich.jpg'
where slug = 'chicken-tikka-sandwich';

update products
set
  image_url = '/images/real/mortadella-burrata.jpg',
  sold_out = false
where slug = 'mortadella-burrata-sandwich';
