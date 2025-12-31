// lib/seed-prescriptions.ts
export interface PrescriptionItem {
  medicineName: string
  dosage: string
  frequency: string
  duration: string
  quantity: number
  notes?: string
}

export interface Prescription {
  id: string
  prescriptionId: string
  patientName: string
  patientAge: number
  patientGender: "MALE" | "FEMALE" | "OTHER"
  patientPhone?: string
  doctorName: string
  doctorLicense: string
  doctorSpecialization: string
  diagnosis: string
  instructions?: string
  items: PrescriptionItem[]
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "CANCELLED"
  createdAt: string
  updatedAt: string
}

export const prescriptionSeedData: Prescription[] = [
  {
    id: "1",
    prescriptionId: "PRX-2024-001",
    patientName: "Alemayehu Kebede",
    patientAge: 45,
    patientGender: "MALE",
    patientPhone: "+251911223344",
    doctorName: "Dr. Sofia Mengistu",
    doctorLicense: "MED-ET-12345",
    doctorSpecialization: "General Medicine",
    diagnosis: "Hypertension Stage 1",
    instructions: "Monitor blood pressure weekly. Avoid high salt diet.",
    items: [
      {
        medicineName: "Amlodipine 5mg",
        dosage: "5mg",
        frequency: "Once daily",
        duration: "30 days",
        quantity: 30,
        notes: "Take in the morning"
      },
      {
        medicineName: "Losartan 50mg",
        dosage: "50mg",
        frequency: "Once daily",
        duration: "30 days",
        quantity: 30
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-15T08:30:00Z",
    updatedAt: "2024-01-15T08:30:00Z"
  },
  {
    id: "2",
    prescriptionId: "PRX-2024-002",
    patientName: "Meron Abebe",
    patientAge: 32,
    patientGender: "FEMALE",
    patientPhone: "+251922334455",
    doctorName: "Dr. Samuel Tesfaye",
    doctorLicense: "MED-ET-12346",
    doctorSpecialization: "Pediatrics",
    diagnosis: "Upper Respiratory Infection",
    instructions: "Complete full course of antibiotics. Rest and hydrate well.",
    items: [
      {
        medicineName: "Amoxicillin 500mg",
        dosage: "500mg",
        frequency: "Three times daily",
        duration: "7 days",
        quantity: 21
      },
      {
        medicineName: "Paracetamol 500mg",
        dosage: "500mg",
        frequency: "Every 6 hours as needed",
        duration: "5 days",
        quantity: 20,
        notes: "For fever and pain"
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-16T09:15:00Z",
    updatedAt: "2024-01-16T09:15:00Z"
  },
  {
    id: "3",
    prescriptionId: "PRX-2024-003",
    patientName: "Tesfaye Girma",
    patientAge: 68,
    patientGender: "MALE",
    doctorName: "Dr. Eden Mohammed",
    doctorLicense: "MED-ET-12347",
    doctorSpecialization: "Cardiology",
    diagnosis: "Type 2 Diabetes with complications",
    items: [
      {
        medicineName: "Metformin 850mg",
        dosage: "850mg",
        frequency: "Twice daily",
        duration: "30 days",
        quantity: 60
      },
      {
        medicineName: "Glibenclamide 5mg",
        dosage: "5mg",
        frequency: "Once daily",
        duration: "30 days",
        quantity: 30
      },
      {
        medicineName: "Atorvastatin 20mg",
        dosage: "20mg",
        frequency: "Once daily at night",
        duration: "30 days",
        quantity: 30
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-17T10:00:00Z",
    updatedAt: "2024-01-17T10:00:00Z"
  },
  {
    id: "4",
    prescriptionId: "PRX-2024-004",
    patientName: "Hana Solomon",
    patientAge: 28,
    patientGender: "FEMALE",
    patientPhone: "+251933445566",
    doctorName: "Dr. Michael Asrat",
    doctorLicense: "MED-ET-12348",
    doctorSpecialization: "Obstetrics & Gynecology",
    diagnosis: "Pregnancy - First Trimester",
    instructions: "Take folic acid regularly. Schedule next appointment in 4 weeks.",
    items: [
      {
        medicineName: "Folic Acid 400mcg",
        dosage: "400mcg",
        frequency: "Once daily",
        duration: "90 days",
        quantity: 90
      },
      {
        medicineName: "Iron Supplement",
        dosage: "65mg",
        frequency: "Once daily",
        duration: "30 days",
        quantity: 30,
        notes: "Take with orange juice"
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-18T11:20:00Z",
    updatedAt: "2024-01-18T11:20:00Z"
  },
  {
    id: "5",
    prescriptionId: "PRX-2024-005",
    patientName: "Dawit Hailu",
    patientAge: 55,
    patientGender: "MALE",
    doctorName: "Dr. Sara Bekele",
    doctorLicense: "MED-ET-12349",
    doctorSpecialization: "Orthopedics",
    diagnosis: "Osteoarthritis of knee",
    items: [
      {
        medicineName: "Ibuprofen 400mg",
        dosage: "400mg",
        frequency: "Three times daily after meals",
        duration: "14 days",
        quantity: 42
      },
      {
        medicineName: "Glucosamine Sulfate",
        dosage: "750mg",
        frequency: "Once daily",
        duration: "30 days",
        quantity: 30
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-19T14:45:00Z",
    updatedAt: "2024-01-19T14:45:00Z"
  },
  {
    id: "6",
    prescriptionId: "PRX-2024-006",
    patientName: "Liya Tadesse",
    patientAge: 8,
    patientGender: "FEMALE",
    patientPhone: "+251944556677",
    doctorName: "Dr. Sofia Mengistu",
    doctorLicense: "MED-ET-12345",
    doctorSpecialization: "Pediatrics",
    diagnosis: "Acute Asthma Attack",
    instructions: "Use inhaler as directed. Avoid dust and cold air.",
    items: [
      {
        medicineName: "Salbutamol Inhaler",
        dosage: "100mcg/puff",
        frequency: "2 puffs every 4-6 hours as needed",
        duration: "30 days",
        quantity: 1,
        notes: "For emergency use"
      },
      {
        medicineName: "Prednisolone 5mg",
        dosage: "10mg",
        frequency: "Once daily for 3 days",
        duration: "3 days",
        quantity: 3
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-20T16:30:00Z",
    updatedAt: "2024-01-20T16:30:00Z"
  },
  {
    id: "7",
    prescriptionId: "PRX-2024-007",
    patientName: "Kebede Mulugeta",
    patientAge: 40,
    patientGender: "MALE",
    doctorName: "Dr. Samuel Tesfaye",
    doctorLicense: "MED-ET-12346",
    doctorSpecialization: "Gastroenterology",
    diagnosis: "Gastroesophageal Reflux Disease (GERD)",
    items: [
      {
        medicineName: "Omeprazole 20mg",
        dosage: "20mg",
        frequency: "Once daily before breakfast",
        duration: "30 days",
        quantity: 30
      },
      {
        medicineName: "Domperidone 10mg",
        dosage: "10mg",
        frequency: "Three times daily before meals",
        duration: "14 days",
        quantity: 42
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-21T08:15:00Z",
    updatedAt: "2024-01-21T08:15:00Z"
  },
  {
    id: "8",
    prescriptionId: "PRX-2024-008",
    patientName: "Selamawit Alemu",
    patientAge: 35,
    patientGender: "FEMALE",
    patientPhone: "+251955667788",
    doctorName: "Dr. Eden Mohammed",
    doctorLicense: "MED-ET-12347",
    doctorSpecialization: "Dermatology",
    diagnosis: "Acne Vulgaris",
    instructions: "Apply cream at night. Use sunscreen during daytime.",
    items: [
      {
        medicineName: "Clindamycin Gel 1%",
        dosage: "Apply thin layer",
        frequency: "Once daily at night",
        duration: "30 days",
        quantity: 1
      },
      {
        medicineName: "Benzoyl Peroxide 2.5%",
        dosage: "Apply thin layer",
        frequency: "Once daily in morning",
        duration: "30 days",
        quantity: 1
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-22T10:45:00Z",
    updatedAt: "2024-01-22T10:45:00Z"
  },
  {
    id: "9",
    prescriptionId: "PRX-2024-009",
    patientName: "Yohannes Tekle",
    patientAge: 72,
    patientGender: "MALE",
    doctorName: "Dr. Michael Asrat",
    doctorLicense: "MED-ET-12348",
    doctorSpecialization: "Neurology",
    diagnosis: "Parkinson's Disease",
    items: [
      {
        medicineName: "Levodopa/Carbidopa 100/25mg",
        dosage: "100/25mg",
        frequency: "Three times daily",
        duration: "30 days",
        quantity: 90
      },
      {
        medicineName: "Pramipexole 0.25mg",
        dosage: "0.25mg",
        frequency: "Three times daily",
        duration: "30 days",
        quantity: 90
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-23T13:20:00Z",
    updatedAt: "2024-01-23T13:20:00Z"
  },
  {
    id: "10",
    prescriptionId: "PRX-2024-010",
    patientName: "Marta Getachew",
    patientAge: 25,
    patientGender: "FEMALE",
    patientPhone: "+251966778899",
    doctorName: "Dr. Sara Bekele",
    doctorLicense: "MED-ET-12349",
    doctorSpecialization: "Psychiatry",
    diagnosis: "Generalized Anxiety Disorder",
    instructions: "Take medication regularly. Attend follow-up in 2 weeks.",
    items: [
      {
        medicineName: "Sertraline 50mg",
        dosage: "50mg",
        frequency: "Once daily",
        duration: "30 days",
        quantity: 30,
        notes: "Take in the morning"
      },
      {
        medicineName: "Lorazepam 1mg",
        dosage: "1mg",
        frequency: "As needed for anxiety",
        duration: "30 days",
        quantity: 10,
        notes: "Not to exceed 2mg per day"
      }
    ],
    status: "PENDING",
    createdAt: "2024-01-24T15:10:00Z",
    updatedAt: "2024-01-24T15:10:00Z"
  }
]