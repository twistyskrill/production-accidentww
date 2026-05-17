-- AlterTable
ALTER TABLE "product_option_values"
  ADD COLUMN "priceDelta" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "stock" INTEGER,
  ADD COLUMN "colorHex" TEXT,
  ADD COLUMN "imageUrl" TEXT;
