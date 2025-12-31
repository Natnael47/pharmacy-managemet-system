/*
  Warnings:

  - A unique constraint covering the columns `[medicineName,batchNumber,expiryDate]` on the table `inventories` will be added. If there are existing duplicate values, this will fail.
  - Made the column `batchNumber` on table `inventories` required. This step will fail if there are existing NULL values in that column.
  - Made the column `expiryDate` on table `inventories` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "public"."inventories" ALTER COLUMN "batchNumber" SET NOT NULL,
ALTER COLUMN "expiryDate" SET NOT NULL;

-- CreateTable
CREATE TABLE "public"."medicines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "genericName" TEXT,
    "description" TEXT,
    "category" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medicines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."_InventoryToMedicine" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_InventoryToMedicine_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "medicines_name_key" ON "public"."medicines"("name");

-- CreateIndex
CREATE INDEX "_InventoryToMedicine_B_index" ON "public"."_InventoryToMedicine"("B");

-- CreateIndex
CREATE UNIQUE INDEX "inventories_medicineName_batchNumber_expiryDate_key" ON "public"."inventories"("medicineName", "batchNumber", "expiryDate");

-- AddForeignKey
ALTER TABLE "public"."_InventoryToMedicine" ADD CONSTRAINT "_InventoryToMedicine_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."inventories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_InventoryToMedicine" ADD CONSTRAINT "_InventoryToMedicine_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;
