import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export class NotificationService {
  static async getUnreadNotificationCounts() {
    const [
      expiredCount,
      expiringSoonCount,
      lowStockCount,
      outOfStockCount
    ] = await Promise.all([
      this.getExpiredItemsCount(),
      this.getExpiringSoonCount(),
      this.getLowStockCount(),
      this.getOutOfStockCount()
    ])

    const totalCount = expiredCount + expiringSoonCount + lowStockCount + outOfStockCount

    return {
      total: totalCount,
      expired: expiredCount,
      expiringSoon: expiringSoonCount,
      lowStock: lowStockCount,
      outOfStock: outOfStockCount,
      timestamp: new Date()
    }
  }

  static async getDetailedNotifications() {
    const [
      expiredItems,
      expiringSoonItems,
      lowStockItems,
      outOfStockItems
    ] = await Promise.all([
      this.getExpiredItems(),
      this.getExpiringSoonItems(),
      this.getLowStockItems(),
      this.getOutOfStockItems()
    ])

    return {
      expired: {
        count: expiredItems.length,
        items: expiredItems
      },
      expiringSoon: {
        count: expiringSoonItems.length,
        items: expiringSoonItems
      },
      lowStock: {
        count: lowStockItems.length,
        items: lowStockItems
      },
      outOfStock: {
        count: outOfStockItems.length,
        items: outOfStockItems
      }
    }
  }

  private static async getExpiredItemsCount(): Promise<number> {
    return await prisma.inventory.count({
      where: {
        expiryDate: {
          lt: new Date()
        },
        status: 'IN_STOCK'
      }
    })
  }

  private static async getExpiringSoonCount(): Promise<number> {
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

    return await prisma.inventory.count({
      where: {
        expiryDate: {
          gte: new Date(),
          lte: thirtyDaysFromNow
        },
        status: 'IN_STOCK'
      }
    })
  }

  private static async getLowStockCount(): Promise<number> {
    const systemConfig = await prisma.systemConfig.findFirst()
    const lowStockThreshold = systemConfig?.lowStockThreshold || 10

    return await prisma.inventory.count({
      where: {
        OR: [
          {
            stockQuantity: {
              lte: lowStockThreshold,
              gt: 0
            }
          },
          {
            lowStockAlert: {
              not: null
            },
            stockQuantity: {
              lte: prisma.inventory.fields.lowStockAlert
            }
          }
        ],
        status: 'IN_STOCK'
      }
    })
  }

static async getUserNotifications(userId: string) {
    return await prisma.notificationRecipient.findMany({
      where: {
        userId,
        isRead: false
      },
      include: {
        notification: {
          select: {
            id: true,
            type: true,
            title: true,
            message: true,
            priority: true,
            createdAt: true,
            metadata: true
          }
        }
      },
      orderBy: {
        notification: {
          createdAt: 'desc'
        }
      }
    })
  }

 static async markAsRead(recipientId: string) {
    return await prisma.notificationRecipient.update({
      where: { id: recipientId },
      data: {
        isRead: true,
        readAt: new Date()
      }
    })
  }

  static async markAllAsRead(userId: string) {
    return await prisma.notificationRecipient.updateMany({
      where: {
        userId,
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    })
  }

  private static async getOutOfStockCount(): Promise<number> {
    return await prisma.inventory.count({
      where: {
        stockQuantity: 0,
        status: 'IN_STOCK'
      }
    })
  }

  private static async getExpiredItems() {
    return await prisma.inventory.findMany({
      where: {
        expiryDate: {
          lt: new Date()
        },
        status: 'IN_STOCK'
      },
      select: {
        id: true,
        medicineName: true,
        expiryDate: true,
        stockQuantity: true,
        batchNumber: true
      }
    })
  }

  private static async getExpiringSoonItems() {
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

    return await prisma.inventory.findMany({
      where: {
        expiryDate: {
          gte: new Date(),
          lte: thirtyDaysFromNow
        },
        status: 'IN_STOCK'
      },
      select: {
        id: true,
        medicineName: true,
        expiryDate: true,
        stockQuantity: true,
        batchNumber: true
      }
    })
  }

  private static async getLowStockItems() {
    const systemConfig = await prisma.systemConfig.findFirst()
    const lowStockThreshold = systemConfig?.lowStockThreshold || 10

    return await prisma.inventory.findMany({
      where: {
        OR: [
          {
            stockQuantity: {
              lte: lowStockThreshold,
              gt: 0
            }
          },
          {
            lowStockAlert: {
              not: null
            },
            stockQuantity: {
              lte: prisma.inventory.fields.lowStockAlert
            }
          }
        ],
        status: 'IN_STOCK'
      },
      select: {
        id: true,
        medicineName: true,
        stockQuantity: true,
        lowStockAlert: true,
        salePrice: true
      }
    })
  }

  private static async getOutOfStockItems() {
    return await prisma.inventory.findMany({
      where: {
        stockQuantity: 0,
        status: 'IN_STOCK'
      },
      select: {
        id: true,
        medicineName: true,
        stockQuantity: true,
        supplier: true
      }
    })
  }
}