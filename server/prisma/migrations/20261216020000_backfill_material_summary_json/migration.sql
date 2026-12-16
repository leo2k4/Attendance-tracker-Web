UPDATE "materials"
SET "summary_json" = jsonb_build_object(
  'summary', "summary",
  'key_points', "key_points",
  'keywords', CASE WHEN jsonb_typeof("keywords") = 'array' THEN "keywords" ELSE '[]'::jsonb END
)
WHERE ("summary_json" IS NULL OR "summary_json" = 'null'::jsonb)
  AND "summary" IS NOT NULL AND btrim("summary") <> ''
  AND jsonb_typeof("key_points") = 'array';
