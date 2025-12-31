import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { createSaleSchema } from "@/lib/validations";
import z from "zod";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { userId: string; role: string };
    if (decoded.role !== "ADMIN" && decoded.role !== "CHAHIER") {
      return res.status(403).json({ message: "Only Admin/Chahier can create sales" });
    }

    const validatedData = createSaleSchema.parse(req.body);

    const inventoryItems = await prisma.inventory.findMany({
      where: { id: { in: validatedData.items.map(i => i.inventoryId) } },
    });

    if (inventoryItems.length !== validatedData.items.length) {
      return res.status(400).json({ message: "One or more inventory items not found" });
    }

    let subTotal = 0;

    const saleItemsData = validatedData.items.map((item) => {
      const inventory = inventoryItems.find((inv) => inv.id === item.inventoryId)!;

      if (inventory.stockQuantity < item.quantity) {
        throw new Error(`Not enough stock for ${inventory.medicineName}`);
      }

      const itemSubTotal = inventory.salePrice * item.quantity;
      subTotal += itemSubTotal;

      return {
        inventoryId: inventory.id,
        quantity: item.quantity,
        unitPrice: inventory.salePrice,
        subTotal: itemSubTotal,
      };
    });

    const totalPrice = subTotal + validatedData.vat;

    const newSale = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({
        data: {
          cashierId: decoded.userId,
          subTotal,
          vat: validatedData.vat,
          totalPrice,
          items: {
            create: saleItemsData,
          },
        },
        include: { 
          items: {
            include: {
              inventory: {
                select: {
                  medicineName: true,
                  salePrice: true
                }
              }
            }
          } 
        },
      });

      for (const item of validatedData.items) {
        await tx.inventory.update({
          where: { id: item.inventoryId },
          data: { stockQuantity: { decrement: item.quantity } },
        });
      }

      return sale;
    });

    return res.status(201).json({ 
      message: "Sale created successfully", 
      sale: newSale 
    });
  } catch (error) {
    console.error("Error creating sale:", error);

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Invalid token" });
    }

    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Validation failed", errors: error.errors });
    }

    return res.status(500).json({ 
      message: error instanceof Error ? error.message : "Internal server error" 
    });
  }
}