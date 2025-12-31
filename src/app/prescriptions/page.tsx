"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Search, FileText, User, Stethoscope, Calendar, CheckCircle, XCircle, Loader2, MapPin } from "lucide-react"
import { prescriptionSeedData, Prescription, PrescriptionItem } from "@/lib/seed-prescriptions"
import { ProtectedLayout } from "@/components/layout/protected-layout"

interface CartItem {
  medicineName: string
  quantity: number
  price: number
  prescriptionItem: PrescriptionItem
}

// Mock prices for medicines (in real app, this would come from your inventory)
const medicinePrices: { [key: string]: number } = {
  "Amlodipine 5mg": 45.00,
  "Losartan 50mg": 60.00,
  "Amoxicillin 500mg": 25.00,
  "Paracetamol 500mg": 8.00,
  "Metformin 850mg": 35.00,
  "Glibenclamide 5mg": 28.00,
  "Atorvastatin 20mg": 75.00,
  "Folic Acid 400mcg": 15.00,
  "Iron Supplement": 40.00,
  "Ibuprofen 400mg": 12.00,
  "Glucosamine Sulfate": 120.00,
  "Salbutamol Inhaler": 150.00,
  "Prednisolone 5mg": 5.00,
  "Omeprazole 20mg": 55.00,
  "Domperidone 10mg": 30.00,
  "Clindamycin Gel 1%": 85.00,
  "Benzoyl Peroxide 2.5%": 45.00,
  "Levodopa/Carbidopa 100/25mg": 95.00,
  "Pramipexole 0.25mg": 110.00,
  "Sertraline 50mg": 65.00,
  "Lorazepam 1mg": 25.00
}

export default function PrescriptionPOS() {
  const [prescriptionId, setPrescriptionId] = useState("")
  const [prescription, setPrescription] = useState<Prescription | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [cart, setCart] = useState<CartItem[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  
  const { toast } = useToast()

  const searchPrescription = async () => {
    if (!prescriptionId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a prescription ID",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const foundPrescription = prescriptionSeedData.find(
        p => p.prescriptionId.toLowerCase() === prescriptionId.trim().toLowerCase()
      )

      if (!foundPrescription) {
        toast({
          title: "Prescription Not Found",
          description: `No prescription found with ID: ${prescriptionId}`,
          variant: "destructive",
        })
        setPrescription(null)
        return
      }

      setPrescription(foundPrescription)
      
      toast({
        title: "Prescription Found",
        description: "Doctor's order loaded successfully",
      })

    } catch (error) {
      console.error("Error searching prescription:", error)
      toast({
        title: "Error",
        description: "Failed to search prescription",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const addToCart = (item: PrescriptionItem) => {
    const existingItem = cart.find(cartItem => cartItem.medicineName === item.medicineName)
    
    if (existingItem) {
      toast({
        title: "Already Added",
        description: `${item.medicineName} is already in cart`,
        variant: "default",
      })
      return
    }

    const price = medicinePrices[item.medicineName] || 0
    const cartItem: CartItem = {
      medicineName: item.medicineName,
      quantity: item.quantity,
      price: price,
      prescriptionItem: item
    }

    setCart([...cart, cartItem])
    toast({
      title: "Added to Cart",
      description: `${item.medicineName} added to cart`,
    })
  }

  const removeFromCart = (medicineName: string) => {
    setCart(cart.filter(item => item.medicineName !== medicineName))
  }

  const updateCartQuantity = (medicineName: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(medicineName)
      return
    }

    setCart(cart.map(item => 
      item.medicineName === medicineName 
        ? { ...item, quantity }
        : item
    ))
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: { variant: "secondary" as const, label: "Pending", color: "text-yellow-600" },
      PROCESSING: { variant: "default" as const, label: "Processing", color: "text-green-600" },
      COMPLETED: { variant: "default" as const, label: "Completed", color: "text-green-600" },
      CANCELLED: { variant: "destructive" as const, label: "Cancelled", color: "text-red-600" }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING
    return <Badge variant={config.variant} className={config.color}>{config.label}</Badge>
  }

  const calculateTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0)
  }

  const processSale = async () => {
    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to cart before processing",
        variant: "destructive",
      })
      return
    }

    if (!prescription) {
      toast({
        title: "No Prescription",
        description: "No prescription selected",
        variant: "destructive",
      })
      return
    }

    setIsProcessing(true)
    try {
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // In a real app, you would send this to your backend
      const saleData = {
        prescriptionId: prescription.prescriptionId,
        items: cart,
        totalAmount: calculateTotal(),
        timestamp: new Date().toISOString()
      }

      console.log("Processing sale:", saleData) // For demo purposes

      toast({
        title: "Sale Completed Successfully!",
        description: `Prescription ${prescription.prescriptionId} processed. Total: ETB ${calculateTotal().toFixed(2)}`,
      })

      // Reset everything
      setPrescription(null)
      setCart([])
      setPrescriptionId("")

    } catch (error) {
      console.error("Error processing sale:", error)
      toast({
        title: "Error",
        description: "Failed to process sale",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const clearSearch = () => {
    setPrescriptionId("")
    setPrescription(null)
    setCart([])
  }

  return (
     <ProtectedLayout>
    <div className="space-y-6">
      {/* Search Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="mr-2 h-5 w-5" />
            Prescription Search & POS
          </CardTitle>
          <CardDescription>
            Search prescription by ID (PRX-2024-001 to PRX-2024-010) to view doctor's order and process sale
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder="Enter Prescription ID (e.g., PRX-2024-001)"
                value={prescriptionId}
                onChange={(e) => setPrescriptionId(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchPrescription()}
              />
              <div className="text-xs text-gray-500 mt-2">
                Try: PRX-2024-001, PRX-2024-002, ..., PRX-2024-010
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={searchPrescription} disabled={isLoading}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Search
              </Button>
              {prescription && (
                <Button onClick={clearSearch} variant="outline">
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {prescription && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prescription Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  <FileText className="mr-2 h-5 w-5" />
                  Prescription Details
                </span>
                {getStatusBadge(prescription.status)}
              </CardTitle>
              <CardDescription>
                Prescription ID: <strong>{prescription.prescriptionId}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Patient Info */}
              <div className="p-4 bg-green-50 rounded-lg border">
                <div className="flex items-center text-sm font-medium mb-3">
                  <User className="mr-2 h-4 w-4" />
                  Patient Information
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Name:</span> {prescription.patientName}
                  </div>
                </div>
                <div className="flex items-center text-sm mt-3">
                  <Calendar className="mr-2 h-4 w-4" />
                  <span className="font-medium">Date:</span>
                  <span className="ml-2">{new Date(prescription.createdAt).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}</span>
                </div>
              </div>

              {/* Doctor Info */}
              <div className="p-4 bg-green-50 rounded-lg border">
                <div className="flex items-center text-sm font-medium mb-3">
                  <Stethoscope className="mr-2 h-4 w-4" />
                  Prescribing Doctor
                </div>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Name:</span> Dr. {prescription.doctorName}
                  </div>
                </div>
              </div>

              {/* Diagnosis */}
              {prescription.diagnosis && (
                <div className="p-4 bg-orange-50 rounded-lg border">
                  <div className="font-medium text-sm mb-2">Diagnosis</div>
                  <p className="text-sm">{prescription.diagnosis}</p>
                </div>
              )}

              {/* Medicines */}
              <div>
                <h4 className="font-medium mb-3 text-lg">Prescribed Medicines</h4>
                <div className="space-y-4">
                  {prescription.items.map((item, index) => (
                    <div key={index} className="p-4 border rounded-lg bg-white shadow-sm">
                      <div className="flex justify-between items-start mb-3">
                        <div className="font-medium text-base">{item.medicineName}</div>
                        <div className="text-sm font-medium text-green-600">
                          ETB {medicinePrices[item.medicineName]?.toFixed(2) || "0.00"}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                        <div><span className="font-medium">Dosage:</span> {item.dosage}</div>
                        <div><span className="font-medium">Frequency:</span> {item.frequency}</div>
                        <div><span className="font-medium">Duration:</span> {item.duration}</div>
                        <div><span className="font-medium">Quantity:</span> {item.quantity}</div>
                      </div>
                      {item.notes && (
                        <div className="text-sm p-2 bg-yellow-50 rounded border">
                          <span className="font-medium">Notes:</span> {item.notes}
                        </div>
                      )}
                      <div className="mt-3">
                        <Button 
                          size="sm" 
                          onClick={() => addToCart(item)}
                          disabled={cart.some(cartItem => cartItem.medicineName === item.medicineName)}
                          className="w-full"
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          {cart.some(cartItem => cartItem.medicineName === item.medicineName) ? "Added to Cart" : "Add to Cart"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {prescription.instructions && (
                <div className="p-4 bg-purple-50 rounded-lg border">
                  <h4 className="font-medium mb-2">Special Instructions</h4>
                  <p className="text-sm">{prescription.instructions}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* POS Cart */}
          <Card>
            <CardHeader>
              <CardTitle>Point of Sale</CardTitle>
              <CardDescription>
                Review and process the prescription sale
              </CardDescription>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <FileText className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium mb-2">Cart is Empty</p>
                  <p className="text-sm">Add medicines from the prescription to process sale</p>
                </div>
              ) : (
                <>
                  <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                    {cart.map((item, index) => (
                      <div key={index} className="p-4 border rounded-lg bg-white shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                          <div className="font-medium">{item.medicineName}</div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFromCart(item.medicineName)}
                            className="h-8 w-8 p-0"
                          >
                            <XCircle className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                          <div><span className="font-medium">Dosage:</span> {item.prescriptionItem.dosage}</div>
                          <div><span className="font-medium">Price:</span> ETB {item.price.toFixed(2)}</div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Label htmlFor={`quantity-${index}`} className="text-sm font-medium">Quantity:</Label>
                            <Input
                              id={`quantity-${index}`}
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateCartQuantity(item.medicineName, parseInt(e.target.value) || 1)}
                              className="w-20 h-8"
                            />
                          </div>
                          <div className="font-medium text-lg">
                            ETB {(item.price * item.quantity).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t pt-4 space-y-4">
                    <div className="flex justify-between text-lg font-medium">
                      <span>Total Amount:</span>
                      <span className="text-2xl text-green-600">ETB {calculateTotal().toFixed(2)}</span>
                    </div>
                    
                    <div className="space-y-2">
                      <Button 
                        className="w-full" 
                        size="lg"
                        onClick={processSale}
                        disabled={isProcessing}
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Processing Sale...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Process Prescription Sale
                          </>
                        )}
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => setCart([])}
                        disabled={cart.length === 0}
                      >
                        Clear Cart
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
    </ProtectedLayout>
  )
}