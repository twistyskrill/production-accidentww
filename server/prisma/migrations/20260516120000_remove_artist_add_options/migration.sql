-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "products_artistId_fkey";

-- AlterTable
ALTER TABLE "products" DROP COLUMN IF EXISTS "artistId";

-- DropTable
DROP TABLE IF EXISTS "artists";

-- CreateTable
CREATE TABLE "product_options" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_option_values" (
    "id" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "optionId" TEXT NOT NULL,

    CONSTRAINT "product_option_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable (implicit M:N for Product <-> ProductOptionValue)
CREATE TABLE "_ProductToOptionValue" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "product_options_name_key" ON "product_options"("name");

-- CreateIndex
CREATE UNIQUE INDEX "product_option_values_optionId_value_key" ON "product_option_values"("optionId", "value");

-- CreateIndex
CREATE UNIQUE INDEX "_ProductToOptionValue_AB_unique" ON "_ProductToOptionValue"("A", "B");

-- CreateIndex
CREATE INDEX "_ProductToOptionValue_B_index" ON "_ProductToOptionValue"("B");

-- AddForeignKey
ALTER TABLE "product_option_values" ADD CONSTRAINT "product_option_values_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "product_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToOptionValue" ADD CONSTRAINT "_ProductToOptionValue_A_fkey" FOREIGN KEY ("A") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToOptionValue" ADD CONSTRAINT "_ProductToOptionValue_B_fkey" FOREIGN KEY ("B") REFERENCES "product_option_values"("id") ON DELETE CASCADE ON UPDATE CASCADE;
