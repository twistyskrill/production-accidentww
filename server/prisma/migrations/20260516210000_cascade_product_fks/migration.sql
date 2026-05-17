-- Switch FK on dependent tables to ON DELETE CASCADE so force-deleting a product
-- also removes user-scoped/product-scoped data that has no meaning without the product.

ALTER TABLE "favorites" DROP CONSTRAINT IF EXISTS "favorites_productId_fkey";
ALTER TABLE "favorites"
  ADD CONSTRAINT "favorites_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cart_items" DROP CONSTRAINT IF EXISTS "cart_items_productId_fkey";
ALTER TABLE "cart_items"
  ADD CONSTRAINT "cart_items_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reviews" DROP CONSTRAINT IF EXISTS "reviews_productId_fkey";
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
