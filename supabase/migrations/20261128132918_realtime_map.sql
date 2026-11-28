-- Live map (R-SITE-10): visitors' maps update when a plot is taken or freed.
-- Realtime sends changes of these two public tables to subscribed browsers;
-- RLS still decides who receives what (both tables are readable by anyone).
-- Applications, profiles and consents are not published.
alter publication supabase_realtime add table public.plots, public.stalls;
