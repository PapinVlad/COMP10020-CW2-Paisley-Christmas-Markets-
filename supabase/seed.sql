-- Demo content for every market. GENERATED from mock/db.json by
-- `npm run db:seed:build`; edit the mock data, not this file.
-- All organisations, traders and people here are fictional.
--
-- Apply to the linked project: npx supabase db query --remote -f supabase/seed.sql

begin;

-- markets (2)
insert into public.markets (id, slug, name, tagline, description, hero_title, hero_subtitle, about, highlights, venue_name, address, travel_info, accessibility_info, starts_on, ends_on, timezone, opening_hours, theme, map_cols, map_rows, trader_info)
values
  ('f5f93ef3-290d-597f-92e3-c8828aa281ed', 'paisley', 'Paisley Christmas Markets', 'A German-style Christmas market in the heart of Paisley', 'Wooden huts, mulled wine and handmade gifts in County Square, under a canopy of string lights.', 'Paisley Christmas Markets', 'Wooden huts, Glühwein and handmade gifts in County Square.', 'For four weeks County Square turns into a little German Christmas town: timber huts with striped canopies, the smell of roasted almonds and Bratwurst, and carols from the bandstand.

Every stall is run by an independent trader, from Renfrewshire bakers to woodturners from the Black Forest. Come for a mug of Glühwein after work, or spend a Saturday finding gifts you will not see on the high street.', '[{"title":"Independent traders","text":"Every hut is run by a small local or visiting business."},{"title":"Free entry","text":"No tickets. Families, dogs on leads and buggies welcome."}]'::jsonb, 'County Square', 'County Square, Paisley PA1 1BN', 'Paisley Gilmour Street station is next to the square, with trains from Glasgow Central every few minutes. Buses stop on Gilmour Street. The nearest car parks are in the town centre; parking is limited on weekend evenings.', 'The square is flat and paved, with step-free routes between all huts. Accessible toilets are next to the bandstand. Quieter hours are weekday afternoons before 4pm.', '2026-11-28', '2026-12-23', 'Europe/London', '{"weekly":{"mon":[{"opens":"12:00","closes":"20:00"}],"tue":[{"opens":"12:00","closes":"20:00"}],"wed":[{"opens":"12:00","closes":"20:00"}],"thu":[{"opens":"12:00","closes":"21:00"}],"fri":[{"opens":"11:00","closes":"21:00"}],"sat":[{"opens":"10:00","closes":"21:00"}],"sun":[{"opens":"11:00","closes":"18:00"}]},"exceptions":[{"date":"2026-12-01","hours":[],"note":"Closed for maintenance"},{"date":"2026-12-05","hours":[{"opens":"10:00","closes":"22:00"}],"note":"Late opening for the lights switch-on"},{"date":"2026-12-23","hours":[{"opens":"10:00","closes":"17:00"}],"note":"Last day, early close"}]}'::jsonb, '{"palette":{},"tileset":"classic","font":"jacquard"}'::jsonb, 12, 8, '{"intro":"County Square has been home to a Christmas market since the town’s first lights switch-on. We let every hut to a small independent business for the whole season, and we look for traders who make, bake or brew what they sell.","reasons":[{"title":"Steady footfall","text":"The square sits between Gilmour Street station and the High Street, so shoppers and commuters pass the huts every day of the season."},{"title":"Late evenings","text":"Thursday to Saturday the market stays open until 9pm, when the lights draw the biggest crowds."},{"title":"Help on site","text":"An organiser is on the square every opening day for deliveries, power and anything that goes wrong."}],"plot_types":[{"name":"Standard hut","size":"3 × 2 m","fee":"£1,450 for the season","includes":["Lockable timber hut with a counter","Lighting and one power socket","Listing on the market map and website"]},{"name":"Food and drink hut","size":"3 × 2 m","fee":"£1,850 for the season","includes":["Everything in a standard hut","A second 16 A socket for cooking","Hand-wash sink and waste water collection"]}],"rules":["Huts are let for the whole season and must be open during the market’s opening hours.","Everything you sell must be made, baked or brewed by you, or come from a small independent supplier.","Food and drink traders need a current food hygiene registration and public liability insurance of at least £5 million.","No amplified music, generators or open flames in or around the huts.","Stock arrives before 10am or after closing; vehicles may not stay on the square."]}'::jsonb),
  ('36e086a2-beac-516f-acaa-bd353928c92e', 'winter-lights', 'Winter Lights Market', 'A small night market under the northern lights', 'Eight huts, lantern-lit paths and hot chocolate by the river.', 'Winter Lights Market', 'Lanterns, hot chocolate and makers by the river.', 'A small evening market on the riverside green, lit by lanterns and a canopy of icy-blue lights.

This is a demo market: it shows that the same platform serves a second client with its own content and colours, and no code changes.', '[{"title":"Evenings only","text":"Opens at dusk, when the lanterns come on."},{"title":"By the river","text":"On the riverside green, five minutes from the station."}]'::jsonb, 'Riverside Green', 'Riverside Green, Northbridge NB1 2LT', 'Northbridge station is a five-minute walk along the river path. Cycle racks at both entrances.', 'Lantern-lit, level gravel paths. Step-free throughout; the gravel can be heavy going for some wheelchairs.', '2026-12-04', '2026-12-20', 'Europe/London', '{"weekly":{"mon":[],"tue":[],"wed":[{"opens":"16:00","closes":"21:00"}],"thu":[{"opens":"16:00","closes":"21:00"}],"fri":[{"opens":"16:00","closes":"22:00"}],"sat":[{"opens":"15:00","closes":"22:00"}],"sun":[{"opens":"15:00","closes":"20:00"}]},"exceptions":[]}'::jsonb, '{"palette":{"night-950":"#0b1a22","night-800":"#123a48","night-600":"#1d6278","gold-500":"#8fe0da","gold-200":"#d8f7f3","wine-700":"#5a2a85","wine-500":"#8a4cc4"},"tileset":"classic","font":"jacquard"}'::jsonb, 8, 6, '{"intro":"Winter Lights is a short evening market on Riverside Green. Stalls are small and lantern-lit, and we keep the number low so every trader gets a good share of the visitors.","reasons":[{"title":"Evening crowds","text":"The market opens at dusk, when the lantern trail brings families and couples down to the river."},{"title":"A short season","text":"Seventeen evenings in December: a good fit for makers who cannot leave their workshop for a month."}],"plot_types":[{"name":"Lantern stall","size":"2 × 2 m","fee":"£380 for the season","includes":["Covered stall with a trestle counter","Festoon lighting and one power socket"]}],"rules":["Stalls open every market evening from dusk until closing.","Handmade or locally produced goods only.","Paths are gravel: bring boards or mats for heavy display stands."]}'::jsonb)
on conflict (id) do update set
  slug = excluded.slug,
  name = excluded.name,
  tagline = excluded.tagline,
  description = excluded.description,
  hero_title = excluded.hero_title,
  hero_subtitle = excluded.hero_subtitle,
  about = excluded.about,
  highlights = excluded.highlights,
  venue_name = excluded.venue_name,
  address = excluded.address,
  travel_info = excluded.travel_info,
  accessibility_info = excluded.accessibility_info,
  starts_on = excluded.starts_on,
  ends_on = excluded.ends_on,
  timezone = excluded.timezone,
  opening_hours = excluded.opening_hours,
  theme = excluded.theme,
  map_cols = excluded.map_cols,
  map_rows = excluded.map_rows,
  trader_info = excluded.trader_info;

-- plots (32)
insert into public.plots (id, market_id, code, col, "row", width, height, stall_type, status)
values
  ('f7e5ec03-bd50-5280-a549-2e761465f0ec', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A1', 1, 2, 1, 1, 'hut', 'occupied'),
  ('8bfa57b3-8194-5529-958e-2839a80aa884', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A2', 2, 2, 1, 1, 'hut', 'occupied'),
  ('88160974-b1df-5a49-9942-b82054c67f68', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A3', 3, 2, 1, 1, 'hut', 'free'),
  ('63ddcf85-6989-5d45-9a34-a7ed71973355', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A4', 4, 2, 1, 1, 'hut', 'occupied'),
  ('53daa4d3-603d-5cb7-8c18-37482d602d51', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A5', 7, 2, 1, 1, 'hut', 'occupied'),
  ('da7fd6f7-d2eb-5568-8c44-a4a78929d4a9', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A6', 8, 2, 1, 1, 'hut', 'occupied'),
  ('5c0d747b-0850-55ef-92c9-cb663cc7d6ff', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A7', 9, 2, 1, 1, 'hut', 'occupied'),
  ('1406fc7b-7805-5025-97d2-f0f68cf13903', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'A8', 10, 2, 1, 1, 'hut', 'free'),
  ('136989c5-6196-58a3-af5e-94cfdc3f8d7d', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B1', 1, 4, 1, 1, 'hut', 'occupied'),
  ('42295597-389a-5650-ad4e-fc21c6425d1c', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B2', 2, 4, 1, 1, 'hut', 'free'),
  ('99b2ce70-bd2e-5499-bcd5-10ddab993e88', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B3', 3, 4, 1, 1, 'hut', 'free'),
  ('6e423ec3-81b5-5059-b099-47817d0a90f9', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B4', 4, 4, 1, 1, 'hut', 'occupied'),
  ('69ebeef6-280f-5084-8413-d0051e4e03b6', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B5', 7, 4, 1, 1, 'hut', 'occupied'),
  ('347d4377-29e3-52f6-904e-924eaee45774', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B6', 8, 4, 1, 1, 'hut', 'unavailable'),
  ('6648bb71-c02b-5d5b-897a-0dc0fb341d82', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B7', 9, 4, 1, 1, 'hut', 'free'),
  ('8bf72f12-9650-530b-a3b8-c1a5233f5dbc', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'B8', 10, 4, 1, 1, 'hut', 'occupied'),
  ('7d3a6c55-c8e1-599b-a9db-f7587a8d706c', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C1', 1, 6, 1, 1, 'hut', 'free'),
  ('01d50ba4-3f16-562f-a684-ffe8fd9ddf8a', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C2', 2, 6, 1, 1, 'hut', 'occupied'),
  ('0f7add2b-2ee7-559e-91cf-91cfb79ad6f4', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C3', 3, 6, 1, 1, 'hut', 'occupied'),
  ('76458341-48ac-5070-8f32-d1ade4fa47c1', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C4', 4, 6, 1, 1, 'hut', 'free'),
  ('51d8cd20-e05a-551a-8a6d-1b63d1b0d9df', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C5', 7, 6, 1, 1, 'hut', 'occupied'),
  ('0bf80817-6baa-5fe2-a585-3d56876ec9e6', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C6', 8, 6, 1, 1, 'hut', 'free'),
  ('ea2caeba-efcc-5a16-9721-85bb2d92f764', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C7', 9, 6, 1, 1, 'hut', 'occupied'),
  ('f5f17dbb-3d10-59e8-8d62-773d6ac7759c', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'C8', 10, 6, 1, 1, 'hut', 'free'),
  ('d0011363-b660-5914-9862-6de573afc059', '36e086a2-beac-516f-acaa-bd353928c92e', 'A1', 1, 1, 1, 1, 'hut', 'occupied'),
  ('cbc6958a-9178-5855-9dd3-0c613da8cf40', '36e086a2-beac-516f-acaa-bd353928c92e', 'A2', 2, 1, 1, 1, 'hut', 'occupied'),
  ('f5309efc-475e-516c-80de-7c8dd9b1a300', '36e086a2-beac-516f-acaa-bd353928c92e', 'A3', 5, 1, 1, 1, 'hut', 'free'),
  ('ce6dbc29-cf8c-5a45-a255-589d2705e579', '36e086a2-beac-516f-acaa-bd353928c92e', 'A4', 6, 1, 1, 1, 'hut', 'occupied'),
  ('dd2f511f-1970-5238-974b-6da88d9b03a5', '36e086a2-beac-516f-acaa-bd353928c92e', 'B1', 1, 4, 1, 1, 'hut', 'occupied'),
  ('d2bc0c12-5e48-52b5-b8f3-81872a5a21b4', '36e086a2-beac-516f-acaa-bd353928c92e', 'B2', 2, 4, 1, 1, 'hut', 'free'),
  ('b92696eb-5b96-5653-8696-4ef2e3cc1e31', '36e086a2-beac-516f-acaa-bd353928c92e', 'B3', 5, 4, 1, 1, 'hut', 'occupied'),
  ('405055d1-56e1-5556-8c95-2088708d60e6', '36e086a2-beac-516f-acaa-bd353928c92e', 'B4', 6, 4, 1, 1, 'hut', 'free')
on conflict (id) do update set
  market_id = excluded.market_id,
  code = excluded.code,
  col = excluded.col,
  "row" = excluded."row",
  width = excluded.width,
  height = excluded.height,
  stall_type = excluded.stall_type,
  status = excluded.status;

-- stalls (19)
insert into public.stalls (id, market_id, plot_id, trader_id, slug, name, category, description, products, image_path)
values
  ('12df58db-ded8-503b-8d58-8e7ed665b37a', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'f7e5ec03-bd50-5280-a549-2e761465f0ec', null, 'hans-gluehwein-huette', 'Hans’s Glühwein Hütte', 'drinks', 'Mulled wine to an old Franconian recipe, served in the market’s own mugs.', array['Glühwein', 'Kinderpunsch', 'Feuerzangenbowle']::text[], null),
  ('cc2908d1-f144-5714-a0fe-4a1df3536f63', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '8bfa57b3-8194-5529-958e-2839a80aa884', null, 'bratwurst-brothers', 'Bratwurst Brothers', 'food', 'Thüringer Bratwurst and Currywurst off the charcoal grill, with crusty rolls.', array['Thüringer Bratwurst', 'Currywurst', 'Pommes']::text[], null),
  ('0c7e5c44-12d4-5166-a596-5d933819ca4a', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '63ddcf85-6989-5d45-9a34-a7ed71973355', null, 'the-pretzel-oven', 'The Pretzel Oven', 'food', 'Pretzels baked in the hut all day, salted, buttered or filled.', array['Laugenbrezel', 'Butterbrezel', 'Pretzel bites']::text[], null),
  ('0fd21648-760e-5b44-a24c-760daf04eb75', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '53daa4d3-603d-5cb7-8c18-37482d602d51', null, 'morags-turned-wood', 'Morag’s Turned Wood', 'crafts', 'Hand-turned bowls, spinning tops and tree ornaments made from Scottish beech.', array['Bowls', 'Spinning tops', 'Ornaments']::text[], null),
  ('e05ebd04-f465-51a7-9e31-d14c40d5208e', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'da7fd6f7-d2eb-5568-8c44-a4a78929d4a9', null, 'lebkuchen-house', 'Lebkuchen House', 'food', 'Nuremberg-style gingerbread hearts, iced to order with your own message.', array['Lebkuchen hearts', 'Elisenlebkuchen', 'Spiced biscuits']::text[], null),
  ('d4ec906a-1d78-568a-a20c-f2de6abd235c', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '5c0d747b-0850-55ef-92c9-cb663cc7d6ff', null, 'the-candle-workshop', 'The Candle Workshop', 'crafts', 'Beeswax candles rolled and dipped in front of you, scented with fir and orange.', array['Beeswax candles', 'Tea lights', 'Candle-making kits']::text[], null),
  ('b272ed1e-a8c1-53c6-b2da-88a6a1963082', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '136989c5-6196-58a3-af5e-94cfdc3f8d7d', null, 'heisse-schokolade', 'Heiße Schokolade', 'drinks', 'Thick hot chocolate with cream, and a dairy-free oat version.', array['Hot chocolate', 'Oat hot chocolate', 'Marshmallows']::text[], null),
  ('d4a268b8-c5e3-5ca1-9228-642776f1d114', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '6e423ec3-81b5-5059-b099-47817d0a90f9', null, 'paper-star-studio', 'Paper Star Studio', 'gifts', 'Folded paper stars and Moravian lanterns that pack flat for the journey home.', array['Paper stars', 'Lanterns', 'Gift tags']::text[], null),
  ('9df2baf1-ce4f-5c89-af82-5c0fddddd865', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '69ebeef6-280f-5084-8413-d0051e4e03b6', null, 'roasted-almonds', 'Gebrannte Mandeln', 'food', 'Almonds roasted in sugar and cinnamon in a copper pan, sold warm in paper cones.', array['Roasted almonds', 'Cashews', 'Chestnuts']::text[], null),
  ('5e5efb70-1f49-5ddf-ab9a-57f1e1170da8', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '8bf72f12-9650-530b-a3b8-c1a5233f5dbc', null, 'nutcracker-corner', 'Nutcracker Corner', 'gifts', 'Painted wooden nutcrackers, smokers and pyramids in the Erzgebirge tradition.', array['Nutcrackers', 'Incense smokers', 'Christmas pyramids']::text[], null),
  ('94412042-3892-5d8f-a40d-08aaa14d2c60', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '01d50ba4-3f16-562f-a684-ffe8fd9ddf8a', null, 'highland-wool', 'Highland Wool', 'crafts', 'Hats, mittens and scarves knitted from undyed Shetland wool.', array['Bobble hats', 'Mittens', 'Scarves']::text[], null),
  ('88db6ed7-1aea-5d84-87cb-cf202836debf', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '0f7add2b-2ee7-559e-91cf-91cfb79ad6f4', null, 'apfelpunsch', 'Apfelpunsch', 'drinks', 'Hot spiced apple punch, with or without a dash of rum.', array['Apple punch', 'Hot cider', 'Spiced juice']::text[], null),
  ('86818d7b-79da-5d5f-916d-aa88a7f6c811', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', '51d8cd20-e05a-551a-8a6d-1b63d1b0d9df', null, 'glass-baubles', 'Glass Baubles', 'gifts', 'Mouth-blown glass baubles, hand-painted and wrapped in tissue to travel.', array['Baubles', 'Glass birds', 'Tree toppers']::text[], null),
  ('076c0d50-e854-5cb8-bc14-6eee036c6e33', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'ea2caeba-efcc-5a16-9721-85bb2d92f764', null, 'stollen-and-co', 'Stollen & Co', 'food', 'Dresden-style Stollen by the slice or the loaf, plus marzipan and spiced cake.', array['Stollen', 'Marzipan', 'Spiced cake']::text[], null),
  ('22c8ebae-a7af-55c1-abbe-8922a35ac497', '36e086a2-beac-516f-acaa-bd353928c92e', 'd0011363-b660-5914-9862-6de573afc059', null, 'lantern-makers', 'The Lantern Makers', 'crafts', 'Paper and tin lanterns, lit and hung along the river path.', array['Paper lanterns', 'Tin lanterns', 'Candles']::text[], null),
  ('5c4f6d03-8cb2-54e9-92a6-acd4fb03f3cf', '36e086a2-beac-516f-acaa-bd353928c92e', 'cbc6958a-9178-5855-9dd3-0c613da8cf40', null, 'river-cocoa', 'River Cocoa', 'drinks', 'Hot chocolate made with melted bars, poured thick.', array['Hot chocolate', 'Chai', 'Oat milk']::text[], null),
  ('15527b6c-7939-54b9-85e7-c3eec805dd64', '36e086a2-beac-516f-acaa-bd353928c92e', 'ce6dbc29-cf8c-5a45-a255-589d2705e579', null, 'toasted-crumpets', 'Toasted Crumpets', 'food', 'Crumpets toasted over coals with butter, honey or cheese.', array['Crumpets', 'Toasties', 'Soup']::text[], null),
  ('0aabf69e-31e0-56a5-ae5a-f90e003319c6', '36e086a2-beac-516f-acaa-bd353928c92e', 'dd2f511f-1970-5238-974b-6da88d9b03a5', null, 'aurora-prints', 'Aurora Prints', 'gifts', 'Lino prints and cards of the river at night.', array['Prints', 'Cards', 'Calendars']::text[], null),
  ('9e1feeff-cfc0-5e6c-918b-e31acc83a946', '36e086a2-beac-516f-acaa-bd353928c92e', 'b92696eb-5b96-5653-8696-4ef2e3cc1e31', null, 'felt-and-fleece', 'Felt & Fleece', 'crafts', 'Needle-felted animals and fleece-lined slippers.', array['Felt animals', 'Slippers', 'Ornaments']::text[], null)
on conflict (id) do update set
  market_id = excluded.market_id,
  plot_id = excluded.plot_id,
  trader_id = excluded.trader_id,
  slug = excluded.slug,
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  products = excluded.products,
  image_path = excluded.image_path;

-- faqs (17)
insert into public.faqs (id, market_id, audience, question, answer, sort_order, featured)
values
  ('db961fcb-b208-5ca5-9572-871aa275fe5a', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'When is the market open?', 'From 28 November to 23 December. Weekdays from noon, weekends from 10 or 11am. See the Visit page for each day’s hours and any changes.', 1, true),
  ('90116e3a-d019-572d-9f72-19b6089435e2', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'Is it free to get in?', 'Yes. There are no tickets; you only pay for what you buy at the stalls.', 2, true),
  ('974cd757-2434-5048-84dc-76fbcf9d7d44', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'Can I pay by card?', 'Most traders take card and phone payments. A few smaller huts are cash only, so it is worth carrying a little cash.', 3, true),
  ('290450a0-39fc-5ecb-9aed-6920d7a4229d', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'Is the market accessible?', 'The square is flat and paved, with step-free routes between all huts and accessible toilets by the bandstand. Weekday afternoons are quieter.', 4, true),
  ('e36c3c26-3b6d-544b-9664-fef3bd96e838', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'Can I bring my dog?', 'Dogs on short leads are welcome. Please keep them away from the food huts’ counters.', 5, false),
  ('0eb09f52-976b-524d-8693-f33dc3db446b', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'Do I keep the Glühwein mug?', 'Drinks come in the market’s own mugs with a small deposit. Return the mug to any drinks hut for the deposit back, or keep it as a souvenir.', 6, true),
  ('8f1d2b70-72aa-5226-9541-e0d7aee7a87b', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'Are there vegetarian and vegan options?', 'Yes: vegetarian sausages, pretzels, roasted nuts and oat hot chocolate. Each stall lists what it sells on the Stalls page.', 7, false),
  ('1cef3043-7b3e-514f-ab5f-39c30b9d943d', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'visitor', 'When can we meet Santa?', 'Santa visits his hut at the top of the square on Saturdays and Sundays from 1pm to 4pm. See What’s on for the full programme.', 8, false),
  ('80ec48b5-4011-53ed-9781-62c499a669eb', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'trader', 'How do I apply for a plot?', 'Pick a free plot on the map, sign in or create an account, and fill in the short application form. You can track its status on your account page.', 1, false),
  ('b17b1615-eda3-57b6-8ec2-62047145c962', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'trader', 'What does a hut include?', 'A lockable timber hut about 3 by 2 metres with a counter, lighting and a power socket. You bring your own stock and fittings.', 2, false),
  ('404a1c75-2076-500a-862e-3c194c8100d6', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'trader', 'Do I have to trade every day?', 'Yes. Huts are let for the whole season and must be open during the market’s opening hours.', 3, false),
  ('033e9d97-0a86-5776-8a0c-657aa1b985e6', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'trader', 'When will I hear back?', 'The organisers review applications every week. You will see the decision on your account page, with a note if your application is declined.', 4, false),
  ('b3a85d3d-d878-538c-824c-bd03dc5f2112', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'trader', 'Can I withdraw an application?', 'Yes, at any time while it is still pending, from your account page.', 5, false),
  ('47e303e0-106e-5e77-a3c2-45cbe980b79d', '36e086a2-beac-516f-acaa-bd353928c92e', 'visitor', 'Why does it only open in the evening?', 'The market is all about the lanterns, so it opens at dusk when they come on.', 1, true),
  ('f88b7366-f13a-5060-9788-8c43f8021d4f', '36e086a2-beac-516f-acaa-bd353928c92e', 'visitor', 'Is it free?', 'Yes, entry is free.', 2, true),
  ('0d605679-0dd1-5fec-a70e-9d1cd94a1b90', '36e086a2-beac-516f-acaa-bd353928c92e', 'visitor', 'Is the path suitable for wheelchairs?', 'The paths are level and step-free, but they are gravel, which can be heavy going for some wheelchairs.', 3, true),
  ('520972f4-1e9b-5637-914a-da49964d7a36', '36e086a2-beac-516f-acaa-bd353928c92e', 'trader', 'How do I apply?', 'Choose a free plot on the map and fill in the application form.', 1, false)
on conflict (id) do update set
  market_id = excluded.market_id,
  audience = excluded.audience,
  question = excluded.question,
  answer = excluded.answer,
  sort_order = excluded.sort_order,
  featured = excluded.featured;

-- events (5)
insert into public.events (id, market_id, title, description, starts_at, ends_at, location_note)
values
  ('fc01ca2f-6840-5a00-882e-c2f3358f0502', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'Lights switch-on', 'The canopy of lights over the square is switched on, with a brass band and a countdown.', '2026-12-05T17:00:00Z', '2026-12-05T18:00:00Z', 'Bandstand'),
  ('fff1fc76-0488-562d-9aa8-6783909ae166', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'Santa’s visits', 'Santa sits in his hut at the top of the square; little visitors get a gingerbread star.', '2026-12-06T13:00:00Z', '2026-12-06T16:00:00Z', 'Santa’s hut, top of the square'),
  ('d0233ded-ec80-5dc1-b791-98b7bad6953e', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'Carols by candlelight', 'A community choir sings carols in English and German.', '2026-12-12T18:00:00Z', '2026-12-12T19:00:00Z', 'Bandstand'),
  ('c31da64d-42b3-507b-8a90-637e672eb9d2', 'f5f93ef3-290d-597f-92e3-c8828aa281ed', 'Candle-dipping workshop', 'Dip your own beeswax candle; about 20 minutes, all ages.', '2026-12-13T14:00:00Z', '2026-12-13T16:00:00Z', 'The Candle Workshop, hut A7'),
  ('f6b1c5d4-d195-5dc8-a88d-c2279a8a98c5', '36e086a2-beac-516f-acaa-bd353928c92e', 'Lantern parade', 'Bring a lantern and walk the river path.', '2026-12-11T17:30:00Z', '2026-12-11T18:30:00Z', 'River path')
on conflict (id) do update set
  market_id = excluded.market_id,
  title = excluded.title,
  description = excluded.description,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  location_note = excluded.location_note;

commit;
