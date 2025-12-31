-- CreateEnum
CREATE TYPE "public"."OutOfSaleReason" AS ENUM ('EXPIRED', 'OUT_OF_STOCK', 'DAMAGED', 'RECALLED', 'DISCONTINUED', 'OTHER');

-- CreateTable
CREATE TABLE "public"."out_of_sale_history" (
    "id" TEXT NOT NULL,
    "inventoryId" TEXT NOT NULL,
    "reason" "public"."OutOfSaleReason" NOT NULL,
    "description" TEXT,
    "markedById" TEXT NOT NULL,
    "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "restoredAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "out_of_sale_history_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."out_of_sale_history" ADD CONSTRAINT "out_of_sale_history_inventoryId_fkey" FOREIGN KEY ("inventoryId") REFERENCES "public"."inventories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."out_of_sale_history" ADD CONSTRAINT "out_of_sale_history_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
