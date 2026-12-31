-- Optional online index for dashboard substring search. Run outside a transaction.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX CONCURRENTLY IF NOT EXISTS audit_search_idx ON audit_logs USING gin ((lower(action || ' ' || coalesce(actor->>'id','') || ' ' || coalesce(actor->>'email','') || ' ' || coalesce(target->>'id','') || ' ' || sequence::text || ' ' || coalesce(api_key_id,''))) gin_trgm_ops);
