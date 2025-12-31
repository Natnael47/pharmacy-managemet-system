/*
  Warnings:

  - You are about to drop the `notification_recipients` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `notifications` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."notification_recipients" DROP CONSTRAINT "notification_recipients_notificationId_fkey";

-- DropForeignKey
ALTER TABLE "public"."notification_recipients" DROP CONSTRAINT "notification_recipients_userId_fkey";

-- DropTable
DROP TABLE "public"."notification_recipients";

-- DropTable
DROP TABLE "public"."notifications";

-- DropEnum
DROP TYPE "public"."NotificationPriority";

-- DropEnum
DROP TYPE "public"."NotificationType";
