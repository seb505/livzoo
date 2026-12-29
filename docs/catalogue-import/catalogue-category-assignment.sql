-- LIVZOO catalogue category assignment
-- Adds a normalized category reference to each private catalogue product.
-- Safe to run more than once.

alter table public.catalog_products
  add column if not exists category_id text
  references public.catalog_categories(category_id);

create index if not exists catalog_products_category_id_idx
  on public.catalog_products(category_id);

update public.catalog_products
set category_id = case
  when coalesce(category_path,'') ilike '%en:waters%' then 'drinks-water'
  when coalesce(category_path,'') ilike '%en:soft-drinks%' or coalesce(category_path,'') ilike '%en:sodas%' then 'drinks-soda'
  when coalesce(category_path,'') ilike '%en:juices%' or coalesce(category_path,'') ilike '%en:nectars%' then 'drinks-juice'
  when coalesce(category_path,'') ilike '%en:coffee%' then 'drinks-coffee'
  when coalesce(category_path,'') ilike '%en:teas%' or coalesce(category_path,'') ilike '%en:infusions%' then 'drinks-tea'
  when coalesce(category_path,'') ilike '%en:energy-drinks%' then 'drinks-energy'
  when coalesce(category_path,'') ilike '%en:beverages%' or coalesce(category_path,'') ilike '%en:drinks%' then 'drinks'
  when coalesce(category_path,'') ilike '%en:cheeses%' or coalesce(category_path,'') ilike '%en:cheese%' then 'food-cheese'
  when coalesce(category_path,'') ilike '%en:dairies%' or coalesce(category_path,'') ilike '%en:milk%' or coalesce(category_path,'') ilike '%en:yogurts%' then 'food-dairy'
  when coalesce(category_path,'') ilike '%en:breakfasts%' or coalesce(category_path,'') ilike '%en:breakfast-cereals%' then 'food-breakfast'
  when coalesce(category_path,'') ilike '%en:frozen-foods%' or coalesce(category_path,'') ilike '%en:frozen-%' then 'food-frozen'
  when coalesce(category_path,'') ilike '%en:canned-foods%' or coalesce(category_path,'') ilike '%en:canned-%' then 'food-canned'
  when coalesce(category_path,'') ilike '%en:pasta%' or coalesce(category_path,'') ilike '%en:rice%' then 'food-pasta-rice'
  when coalesce(category_path,'') ilike '%en:chocolates%' or coalesce(category_path,'') ilike '%en:sweet-snacks%' or coalesce(category_path,'') ilike '%en:snacks%' then 'food-snacks'
  when coalesce(category_path,'') ilike '%en:fruits%' then 'food-fruit'
  when coalesce(category_path,'') ilike '%en:vegetables%' then 'food-vegetables'
  when coalesce(category_path,'') ilike '%en:meats%' or coalesce(category_path,'') ilike '%en:meat%' then 'food-meat'
  when coalesce(category_path,'') ilike '%en:poultry%' then 'food-poultry'
  when coalesce(category_path,'') ilike '%en:seafood%' or coalesce(category_path,'') ilike '%en:fish%' then 'food-fish'
  when coalesce(category_path,'') ilike '%en:eggs%' then 'food-eggs'
  when coalesce(category_path,'') ilike '%en:bread%' or coalesce(category_path,'') ilike '%en:bakery%' then 'food-bakery'
  when coalesce(category_path,'') ilike '%en:desserts%' or coalesce(category_path,'') ilike '%en:pastries%' then 'food-pastry'
  else 'food'
end
where dataset_key = 'openfoodfacts_odbl'
  and category_id is null;
