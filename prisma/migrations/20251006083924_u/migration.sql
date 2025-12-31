-- AlterTable
ALTER TABLE "public"."PurchaseItem" ALTER COLUMN "salePrice" DROP NOT NULL,
ALTER COLUMN "salePrice" DROP DEFAULT;
