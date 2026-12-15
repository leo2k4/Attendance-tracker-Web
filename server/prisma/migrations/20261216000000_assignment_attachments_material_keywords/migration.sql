ALTER TABLE "assignments" ADD COLUMN IF NOT EXISTS "attachment_url" TEXT,
                          ADD COLUMN IF NOT EXISTS "attachment_name" TEXT;
ALTER TABLE "materials" ADD COLUMN IF NOT EXISTS "keywords" JSONB;
