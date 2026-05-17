-- Add snapshot columns to keep order history readable after product deletion
ALTER TABLE "order_items"
  ADD COLUMN "titleSnapshot" TEXT,
  ADD COLUMN "slugSnapshot"  TEXT;

-- Backfill from current products
UPDATE "order_items" oi
SET "titleSnapshot" = p."title", "slugSnapshot" = p."slug"
FROM "products" p
WHERE oi."productId" = p."id";

-- Allow productId to be NULL (set to NULL when the product is force-deleted)
ALTER TABLE "order_items" ALTER COLUMN "productId" DROP NOT NULL;

-- Replace FK with ON DELETE SET NULL
ALTER TABLE "order_items" DROP CONSTRAINT IF EXISTS "order_items_productId_fkey";
ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
