-- Rules that Drizzle cannot describe in the schema files.

-- No two active appointments may use the same seat at overlapping times. PostgreSQL enforces this even when
-- two visitors submit at the same moment. The range excludes its end, so 10:30 may follow 10:00 to 10:30.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_no_overlap"
  EXCLUDE USING gist ("seat" WITH =, tstzrange("starts_at", "ends_at", '[)') WITH &&)
  WHERE ("status" IN ('pending', 'confirmed', 'rescheduled') AND "deleted_at" IS NULL);
--> statement-breakpoint

-- Activity history cannot be rewritten. The one allowed change is clearing the actor when an account is deleted.
CREATE FUNCTION protect_activity_logs() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.actor_id IS NULL AND to_jsonb(NEW) - 'actor_id' = to_jsonb(OLD) - 'actor_id' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'activity_logs rows cannot be changed';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER activity_logs_protect BEFORE UPDATE ON "activity_logs"
  FOR EACH ROW EXECUTE FUNCTION protect_activity_logs();
