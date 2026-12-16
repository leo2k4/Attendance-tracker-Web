ALTER TABLE "materials" ADD COLUMN IF NOT EXISTS "summary_json" JSONB;

UPDATE "materials"
SET "summary_json" = jsonb_build_object(
  'summary', "summary", 'key_points', "key_points",
  'keywords', CASE WHEN jsonb_typeof("keywords") = 'array' THEN "keywords" ELSE '[]'::jsonb END
)
WHERE "summary_json" IS NULL AND "summary" IS NOT NULL AND jsonb_typeof("key_points") = 'array';
