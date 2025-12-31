import { NextApiRequest, NextApiResponse } from 'next';
import prisma from '../../../../lib/prisma';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { purchaseSchema } from '@/lib/validations';

const purchaseWithBatchSchema = purchaseSchema.extend({
  items: z.array(
    z.object({
      medicineName: z.string().min(1),
      quantity: z.number().int().positive(),
      unitPrice: z.number().positive(),
      batchNumber: z.string().min(1),
      expiryDate: z.string().min(1),
    })
  ),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Only Admin/Chahier can add purchases" });
    }

    const validatedData = purchaseWithBatchSchema.parse(req.body);

    const totalPrice = validatedData.items.reduce(
      (acc, item) => acc + item.quantity * item.unitPrice,
      0
    );

    const lastPurchase = await prisma.purchase.findFirst({
      orderBy: { createdAt: "desc" }, 
      select: { id: true },
    });

    let newIdNumber = 1;
    if (lastPurchase?.id) {
      const lastNumber = parseInt(lastPurchase.id.replace("PUR", ""), 10);
      if (!isNaN(lastNumber)) {
        newIdNumber = lastNumber + 1;
      }
    }

    const formattedId = `PUR${String(newIdNumber).padStart(3, "0")}`;

    const newPurchase = await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.create({
        data: {
          id: formattedId,
          supplierName: validatedData.supplierName,
          purchaseDate: validatedData.purchaseDate,
          notes: validatedData.notes,
          totalPrice,
          items: {
            create: validatedData.items.map(item => ({
              medicineName: item.medicineName,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              batchNumber: item.batchNumber,
              expiryDate: new Date(item.expiryDate),
              isAddedToInventory: false, 
              quantityAddedToInventory: 0, 
            }))
          }
        },
        include: { items: true }
      });

      return purchase;
    });

    return res.status(201).json({
      message: "Purchase created successfully",
      purchase: newPurchase
    });
  } catch (error) {
    console.error("Error creating purchase:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}