-- AlterTable
ALTER TABLE "products" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- Seed sortOrder from current createdAt so existing products keep their feel (newest first → smallest sortOrder)
WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt" DESC) AS rn
  FROM "products"
)
UPDATE "products" p
SET "sortOrder" = ranked.rn - 1
FROM ranked
WHERE p."id" = ranked."id";

-- Index for fast ordering
CREATE INDEX "products_sortOrder_idx" ON "products"("sortOrder");
