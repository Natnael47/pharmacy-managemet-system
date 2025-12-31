// lib/validations/prescription.ts
import { z } from "zod"

export const prescriptionSchema = z.object({
  patientName: z.string().min(1, "Patient name is required"),
  patientAge: z.number().min(0, "Age must be positive"),
  patientGender: z.enum(["MALE", "FEMALE", "OTHER"]),
  doctorName: z.string().min(1, "Doctor name is required"),
  doctorLicense: z.string().optional(),
  diagnosis: z.string().optional(),
  instructions: z.string().optional(),
  items: z.array(z.object({
    medicineName: z.string().min(1, "Medicine name is required"),
    dosage: z.string().min(1, "Dosage is required"),
    frequency: z.string().min(1, "Frequency is required"),
    duration: z.string().min(1, "Duration is required"),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    notes: z.string().optional()
  })).min(1, "At least one medicine is required"),
  status: z.enum(["PENDING", "PROCESSING", "COMPLETED", "CANCELLED"]).default("PENDING")
})

export type Prescription = z.infer<typeof prescriptionSchema> & {
  id: string
  prescriptionId: string
  createdAt: Date
  updatedAt: Date
}