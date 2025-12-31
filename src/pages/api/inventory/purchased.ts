import { NextApiRequest, NextApiResponse } from 'next';
import prisma from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Only Admin/Chahier can access this resource" });
    }

    const purchaseItems = await prisma.purchaseItem.findMany({
      where: {
        OR: [
          { isAddedToInventory: false },
          {
            AND: [
              { isAddedToInventory: true },
              { quantityAddedToInventory: { lt: prisma.purchaseItem.fields.quantity } }
            ]
          }
        ]
      },
      select: {
        id: true,
        medicineName: true,
        unitPrice: true,
        batchNumber: true,
        expiryDate: true,
        quantity: true,
        isAddedToInventory: true,
        quantityAddedToInventory: true,
        purchase: {
          select: {
            supplierName: true,
            purchaseDate: true
          }
        }
      },
      orderBy: {
        medicineName: 'asc'
      }
    });

    const medicines = purchaseItems.map(item => {
      const remainingQuantity = item.quantity - item.quantityAddedToInventory;
      
      return {
        id: item.id,
        medicineName: item.medicineName,
        purchasePrice: item.unitPrice,
        supplier: item.purchase.supplierName,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
        totalQuantity: item.quantity, 
        addedToInventory: item.quantityAddedToInventory, 
        remainingQuantity: remainingQuantity, 
        isFullyAdded: item.quantityAddedToInventory >= item.quantity
      };
    });

    const availableMedicines = medicines.filter(medicine => medicine.remainingQuantity > 0);

    return res.status(200).json(availableMedicines);
  } catch (error) {
    console.error("Error fetching purchased medicines:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}