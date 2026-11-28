-- Cover the composite (plot_id, market_id) foreign keys with matching indexes,
-- as flagged by `supabase db advisors` (unindexed_foreign_keys), so cascades
-- from plots and joins on the pair can use an index.

drop index public.applications_plot_id_idx;
create index applications_plot_market_idx on public.applications (plot_id, market_id);

create index stalls_plot_market_idx on public.stalls (plot_id, market_id);
