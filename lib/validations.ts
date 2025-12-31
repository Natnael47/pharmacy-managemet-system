import { z } from "zod"

export const contactFormSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  message: z.string().min(10, "Message must be at least 10 characters"),
})

export type ContactFormData = z.infer<typeof contactFormSchema>

export const purchaseSchema = z.object({
  supplierName: z.string().min(1, "Supplier Name is required"),
  purchaseDate: z.string().transform((val) => new Date(val)),
  notes: z.string().optional(),
  items: z.array(
    z.object({
      medicineName: z.string().min(1),
      quantity: z.number().positive(),
      unitPrice: z.number().positive()
    })
  )
});

export const createSaleSchema = z.object({
  items: z.array(
    z.object({
      inventoryId: z.string().min(1, "Inventory ID is required"),
      quantity: z.number().positive("Quantity must be positive"),
    })
  ),
  vat: z.number().nonnegative("VAT must be >= 0"),
});