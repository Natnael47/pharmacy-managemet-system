-- AlterTable
ALTER TABLE "public"."PurchaseItem" ADD COLUMN     "batchNumber" TEXT,
ADD COLUMN     "expiryDate" TIMESTAMP(3),
ADD COLUMN     "salePrice" DOUBLE PRECISION NOT NULL DEFAULT 0.0;
