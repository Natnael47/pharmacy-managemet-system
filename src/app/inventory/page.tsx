"use client"

import { useState, useEffect } from "react"
import { ProtectedLayout } from "@/components/layout/protected-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Search, Plus, Edit, Trash2, AlertTriangle, ChevronDown, Clock, Skull, RefreshCw, X } from "lucide-react"
import { CreateInventoryInput, createInventorySchema } from "@/lib/validations/inventory"
import { useAuth } from "@/components/auth-provider"
import { OutOfSalePopover } from "@/components/out-of-sale-popover"
import { useRouter } from "next/navigation"

interface Medicine {
  id: string
  medicineName: string
  stockQuantity: number
  batchNumber: string
  expiryDate: string
  purchasePrice: number
  salePrice: number
  supplier?: string
  lowStockAlert?: number
  status: "LOW_STOCK" | "IN_STOCK"
  isOutOfSale: boolean
}

interface PurchasedMedicine {
  id: string; 
  medicineName: string
  batchNumber: string
  expiryDate: string
  purchasePrice: number
  supplier?: string
  totalQuantity: number; 
  addedToInventory: number; 
  remainingQuantity: number; 
  isFullyAdded: boolean;
}

interface ExpiryAlerts {
  expired: Array<{
    medicineName: string
    batchNumber: string
    expiryDate?: Date
    stockQuantity: number
    status: string
  }>
  expiringSoon: Array<{
    medicineName: string
    batchNumber: string
    expiryDate?: Date
    daysUntilExpiry: number
    stockQuantity: number
    status: string
  }>
}

export default function InventoryPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [purchasedMedicines, setPurchasedMedicines] = useState<PurchasedMedicine[]>([])
  const [expiryAlerts, setExpiryAlerts] = useState<ExpiryAlerts>({ expired: [], expiringSoon: [] })
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingPurchased, setIsLoadingPurchased] = useState(false)
  const [isLoadingExpiry, setIsLoadingExpiry] = useState(false)
  const [showMedicineDropdown, setShowMedicineDropdown] = useState(false)
  const [medicineSearch, setMedicineSearch] = useState("")
  const [isMarkingOutOfSale, setIsMarkingOutOfSale] = useState(false)
  const [selectedPurchaseItemId, setSelectedPurchaseItemId] = useState<string>("")
  const [hasError, setHasError] = useState(false) // Add error state
  
  const [formData, setFormData] = useState({
    medicineName: "",
    stockQuantity: "",
    lowStockAlert: "",
    batchNumber: "",
    expiryDate: "",
    purchasePrice: "",
    salePrice: "",
    supplier: "",
  })
  
  const { toast } = useToast()
  const { accessToken, user, isAuthenticated } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isAuthenticated) {
      console.log("User not authenticated, redirecting...")
      return
    }
    
    if (accessToken) {
      console.log("Token available, fetching data...")
      fetchMedicines()
      fetchPurchasedMedicines()
      fetchExpiryAlerts()
    }
  }, [accessToken, isAuthenticated])

  const fetchMedicines = async () => {
    if (!accessToken) {
      console.log("No access token available for medicines fetch")
      setIsLoading(false)
      setHasError(true)
      return
    }

    try {
      setHasError(false)
      console.log("Fetching medicines with token...")
      const response = await fetch("/api/inventory", {
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      })
      
      if (response.status === 401) {
        console.log("Unauthorized access to medicines")
        setHasError(true)
        toast({
          title: "Authentication Error",
          description: "Please login again",
          variant: "destructive",
        })
        return
      }

      if (response.ok) {
        const data = await response.json()
        setMedicines(data)
        console.log("Medicines fetched successfully:", data.length)
      } else {
        setHasError(true)
        throw new Error(`Failed to fetch medicines: ${response.status}`)
      }
    } catch (error) {
      console.error("Error fetching medicines:", error)
      setHasError(true)
      toast({
        title: "Error",
        description: "Failed to fetch medicines",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPurchasedMedicines = async () => {
    if (!accessToken) {
      console.log("No access token available for purchased medicines fetch")
      setHasError(true)
      return
    }

    try {
      setIsLoadingPurchased(true)
      setHasError(false)
      console.log("Fetching purchased medicines with token...")
      const response = await fetch("/api/inventory/purchased", {
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      })

      if (response.status === 401) {
        console.log("Unauthorized access to purchased medicines")
        setHasError(true)
        toast({
          title: "Authentication Error",
          description: "Please login again",
          variant: "destructive",
        })
        return
      }

      if (response.ok) {
        const data = await response.json()
        console.log("Purchased medicines API response:", data)
        setPurchasedMedicines(data)
        console.log("Purchased medicines fetched successfully:", data.length)
      } else {
        setHasError(true)
        throw new Error(`Failed to fetch purchased medicines: ${response.status}`)
      }
    } catch (error) {
      console.error("Error fetching purchased medicines:", error)
      setHasError(true)
      toast({
        title: "Error",
        description: "Failed to fetch purchased medicines",
        variant: "destructive",
      })
    } finally {
      setIsLoadingPurchased(false)
    }
  }

  const fetchExpiryAlerts = async () => {
    if (!accessToken) {
      console.log("No access token available for expiry alerts fetch")
      setHasError(true)
      return
    }

    try {
      setIsLoadingExpiry(true)
      setHasError(false)
      console.log("Fetching expiry alerts with token...")
      const response = await fetch("/api/admin/reports/expired", {
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      })

      if (response.status === 401) {
        console.log("Unauthorized access to expiry alerts")
        setHasError(true)
        toast({
          title: "Authentication Error",
          description: "Please login again",
          variant: "destructive",
        })
        setExpiryAlerts({ expired: [], expiringSoon: [] })
        return
      }

      if (response.ok) {
        const data = await response.json()
        setExpiryAlerts(data)
        console.log("Expiry alerts fetched successfully:", {
          expired: data.expired.length,
          expiringSoon: data.expiringSoon.length
        })
      } else {
        console.error("Failed to fetch expiry alerts:", response.status)
        setHasError(true)
        setExpiryAlerts({ expired: [], expiringSoon: [] })
      }
    } catch (error) {
      console.error("Error fetching expiry alerts:", error)
      setHasError(true)
      toast({
        title: "Error",
        description: "Failed to fetch expiry alerts",
        variant: "destructive",
      })
      setExpiryAlerts({ expired: [], expiringSoon: [] })
    } finally {
      setIsLoadingExpiry(false)
    }
  }

  const filteredMedicines = medicines.filter(
    (medicine) =>
      medicine.medicineName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      medicine.batchNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      medicine.supplier?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const filteredPurchasedMedicines = purchasedMedicines.filter(
    (medicine) =>
      medicine.medicineName.toLowerCase().includes(medicineSearch.toLowerCase())
  )

  const lowStockMedicines = medicines.filter((medicine) => 
    medicine.stockQuantity <= (medicine.lowStockAlert || 10)
  )

  const resetForm = () => {
    setFormData({
      medicineName: "",
      stockQuantity: "",
      lowStockAlert: "",
      batchNumber: "",
      expiryDate: "",
      purchasePrice: "",
      salePrice: "",
      supplier: "",
    })
    setMedicineSearch("")
    setSelectedPurchaseItemId("")
  }

  const handleMedicineSelect = (medicine: PurchasedMedicine) => {
    console.log("Selected medicine data:", medicine);
    const existingMedicine = medicines.find(med => med.medicineName === medicine.medicineName);
    
    setFormData({
      ...formData,
      medicineName: medicine.medicineName,
      batchNumber: medicine.batchNumber,
      expiryDate: medicine.expiryDate ? new Date(medicine.expiryDate).toISOString().split('T')[0] : "",
      purchasePrice: medicine.purchasePrice.toString(),
      stockQuantity: medicine.remainingQuantity.toString(), 
      salePrice: existingMedicine ? existingMedicine.salePrice.toString() : (medicine.purchasePrice * 1.2).toFixed(2),
      supplier: medicine.supplier || "",
    });
    setSelectedPurchaseItemId(medicine.id);
    setShowMedicineDropdown(false);
    setMedicineSearch(medicine.medicineName);
    
    if (existingMedicine) {
      toast({
        title: "Existing Medicine Found",
        description: `Using existing sale price: ETB ${existingMedicine.salePrice.toFixed(2)}`,
      });
    }
  }

  const handleAdd = async () => {
    try {
      if (!formData.medicineName || !formData.stockQuantity || !formData.batchNumber || !formData.expiryDate) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields (Medicine Name, Stock Quantity, Batch Number, Expiry Date)",
          variant: "destructive",
        })
        return
      }

      const stockQuantity = Number.parseInt(formData.stockQuantity)
      
      const selectedMedicine = purchasedMedicines.find(med => med.id === selectedPurchaseItemId)
      if (selectedMedicine && stockQuantity > selectedMedicine.remainingQuantity) {
        toast({
          title: "Validation Error",
          description: `Cannot add more than ${selectedMedicine.remainingQuantity} units. Only ${selectedMedicine.remainingQuantity} units remaining from purchase.`,
          variant: "destructive",
        })
        return
      }

      const inventoryData = {
        medicineName: formData.medicineName,
        stockQuantity: stockQuantity,
        lowStockAlert: formData.lowStockAlert ? Number.parseInt(formData.lowStockAlert) : undefined,
        batchNumber: formData.batchNumber,
        expiryDate: formData.expiryDate,
        purchasePrice: Number.parseFloat(formData.purchasePrice) || 0,
        salePrice: Number.parseFloat(formData.salePrice) || 0,
        supplier: formData.supplier || undefined,
        purchaseItemId: selectedPurchaseItemId || undefined,
      }

      createInventorySchema.parse(inventoryData)

      const response = await fetch("/api/inventory/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify(inventoryData),
      })

      if (response.status === 401) {
        toast({
          title: "Authentication Error",
          description: "Please login again",
          variant: "destructive",
        })
        return
      }

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Failed to add medicine")
      }

      await fetchMedicines()
      await fetchPurchasedMedicines() 
      await fetchExpiryAlerts()
      setIsAddDialogOpen(false)
      resetForm()
      toast({
        title: "Medicine Added",
        description: "New medicine has been added to inventory",
      })
    } catch (error) {
      console.error("Error adding medicine:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add medicine",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (medicine: Medicine) => {
    setEditingMedicine(medicine)
    setFormData({
      medicineName: medicine.medicineName,
      stockQuantity: medicine.stockQuantity.toString(),
      lowStockAlert: medicine.lowStockAlert?.toString() || "",
      batchNumber: medicine.batchNumber,
      expiryDate: medicine.expiryDate ? new Date(medicine.expiryDate).toISOString().split('T')[0] : "",
      purchasePrice: medicine.purchasePrice.toString(),
      salePrice: medicine.salePrice.toString(),
      supplier: medicine.supplier || "",
    })
  }

  const handleUpdate = async () => {
    if (!editingMedicine) return

    try {
      if (!formData.batchNumber || !formData.expiryDate) {
        toast({
          title: "Validation Error",
          description: "Batch Number and Expiry Date are required",
          variant: "destructive",
        })
        return
      }

      const inventoryData: CreateInventoryInput = {
        medicineName: formData.medicineName,
        stockQuantity: Number.parseInt(formData.stockQuantity),
        lowStockAlert: formData.lowStockAlert ? Number.parseInt(formData.lowStockAlert) : undefined,
        batchNumber: formData.batchNumber,
        expiryDate: formData.expiryDate,
        purchasePrice: Number.parseFloat(formData.purchasePrice) || 0,
        salePrice: Number.parseFloat(formData.salePrice) || 0,
        supplier: formData.supplier || undefined,
      }

      createInventorySchema.parse(inventoryData)

      const response = await fetch(`/api/inventory/${editingMedicine.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify(inventoryData),
      })

      if (response.status === 401) {
        toast({
          title: "Authentication Error",
          description: "Please login again",
          variant: "destructive",
        })
        return
      }

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Failed to update medicine")
      }

      await fetchMedicines()
      await fetchExpiryAlerts()
      setEditingMedicine(null)
      resetForm()
      toast({
        title: "Medicine Updated",
        description: "Medicine information has been updated",
      })
    } catch (error) {
      console.error("Error updating medicine:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update medicine",
        variant: "destructive",
      })
    }
  }

  const handleMarkOutOfSale = async (medicineId: string, reason: string, description?: string) => {
    try {
      setIsMarkingOutOfSale(true)
      const response = await fetch(`/api/inventory/${medicineId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          action: "mark-out-of-sale",
          reason,
          description
        })
      })

      if (response.status === 401) {
        toast({
          title: "Authentication Error",
          description: "Please login again",
          variant: "destructive",
        })
        return
      }

      if (!response.ok) {
        throw new Error("Failed to mark medicine as out of sale")
      }

      await fetchMedicines()
      await fetchExpiryAlerts()
      
      toast({
        title: "Medicine Marked Out of Sale",
        description: "Medicine has been marked as out of sale and will not appear in sales",
      })
    } catch (error) {
      console.error("Error marking medicine as out of sale:", error)
      toast({
        title: "Error",
        description: "Failed to mark medicine as out of sale",
        variant: "destructive",
      })
    } finally {
      setIsMarkingOutOfSale(false)
    }
  }

  const handleRestore = async (medicineId: string) => {
    try {
      const response = await fetch(`/api/inventory/${medicineId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          action: "restore"
        })
      })

      if (response.status === 401) {
        toast({
          title: "Authentication Error",
          description: "Please login again",
          variant: "destructive",
        })
        return
      }

      if (!response.ok) {
        throw new Error("Failed to restore medicine")
      }

      await fetchMedicines()
      await fetchExpiryAlerts()
      
      toast({
        title: "Medicine Restored",
        description: "Medicine has been restored to active inventory",
      })
    } catch (error) {
      console.error("Error restoring medicine:", error)
      toast({
        title: "Error",
        description: "Failed to restore medicine",
        variant: "destructive",
      })
    }
  }

  const getStockStatus = (medicine: Medicine) => {
    if (medicine.isOutOfSale) return { label: "Out of Sale", variant: "destructive" as const }
    if (medicine.stockQuantity === 0) return { label: "Out of Stock", variant: "destructive" as const }
    if (medicine.stockQuantity <= (medicine.lowStockAlert || 10)) return { label: "Low Stock", variant: "destructive" as const }
    return { label: "In Stock", variant: "default" as const }
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString()
  }

  const retryApiCalls = () => {
    if (accessToken) {
      console.log("Retrying API calls...")
      setIsLoading(true)
      setIsLoadingExpiry(true)
      setIsLoadingPurchased(true)
      fetchMedicines()
      fetchPurchasedMedicines()
      fetchExpiryAlerts()
    }
  }

  if (isLoading) {
    return (
      <ProtectedLayout>
        <div className="flex justify-center items-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div>Loading inventory data...</div>
            <Button onClick={retryApiCalls} variant="outline" disabled>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Loading...
            </Button>
          </div>
        </div>
      </ProtectedLayout>
    )
  }

  // FIXED: Only show error state when there's an actual error
  if (hasError && medicines.length === 0) {
    return (
      <ProtectedLayout>
        <div className="flex justify-center items-center h-64 flex-col space-y-4">
          <div className="text-center">
            <div className="text-lg font-semibold mb-2">Failed to load inventory data</div>
            <div className="text-gray-600 mb-4">Please check your connection and try again</div>
          </div>
          <Button onClick={retryApiCalls} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </div>
      </ProtectedLayout>
    )
  }

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        {/* Add a retry button in the header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
            <p className="text-gray-600">Manage medicine stock and monitor levels</p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={retryApiCalls} 
              variant="outline" 
              size="sm"
              disabled={isLoading}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Data
            </Button>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Medicine
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Medicine</DialogTitle>
                  <DialogDescription>Select a medicine from purchased items and fill the remaining information.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  {/* Medicine Name Dropdown */}
                  <div className="grid gap-2">
                    <Label htmlFor="medicineName">Medicine Name *</Label>
                    <div className="relative">
                      <Input
                        id="medicineName"
                        value={medicineSearch}
                        onChange={(e) => {
                          setMedicineSearch(e.target.value)
                          setShowMedicineDropdown(true)
                        }}
                        onFocus={() => setShowMedicineDropdown(true)}
                        placeholder="Search and select medicine"
                        className="pr-10"
                      />
                      <ChevronDown className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                      
                      {/* Dropdown Menu */}
                      {showMedicineDropdown && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                          {isLoadingPurchased ? (
                            <div className="p-2 text-sm text-gray-500">Loading medicines...</div>
                          ) : filteredPurchasedMedicines.length === 0 ? (
                            <div className="p-2 text-sm text-gray-500">No medicines found</div>
                          ) : (
                            filteredPurchasedMedicines.map((medicine, index) => {
                              const existingInInventory = medicines.find(med => med.medicineName === medicine.medicineName);
                              
                              return (
                                <div
                                  key={index}
                                  className={`p-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0 ${
                                    medicine.remainingQuantity === 0 ? 'opacity-50' : ''
                                  }`}
                                  onClick={() => medicine.remainingQuantity > 0 && handleMedicineSelect(medicine)}
                                >
                                  <div className="font-medium flex items-center justify-between">
                                    {medicine.medicineName}
                                    {existingInInventory && (
                                      <Badge variant="outline" className="text-xs">
                                        In Inventory
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    Batch: {medicine.batchNumber}
                                    {medicine.expiryDate && ` • Expiry: ${new Date(medicine.expiryDate).toLocaleDateString()}`}
                                    {medicine.supplier && ` • Supplier: ${medicine.supplier}`}
                                    {medicine.purchasePrice && ` • Cost: ETB ${medicine.purchasePrice}`}
                                    {existingInInventory && ` • Current Price: ETB ${existingInInventory.salePrice.toFixed(2)}`}
                                    <div className="mt-1 text-xs">
                                      <span className={`font-medium ${
                                        medicine.remainingQuantity === 0 ? 'text-red-600' : 'text-green-600'
                                      }`}>
                                        Available: {medicine.remainingQuantity} of {medicine.totalQuantity}
                                      </span>
                                      {medicine.addedToInventory > 0 && (
                                        <span className="text-green-600 ml-2">
                                          (Already added: {medicine.addedToInventory})
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="stockQuantity">Stock Quantity *</Label>
                      <Input
                        id="stockQuantity"
                        type="number"
                        value={formData.stockQuantity}
                        onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                        placeholder="0"
                        min="1"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="lowStockAlert">Low Stock Alert</Label>
                      <Input
                        id="lowStockAlert"
                        type="number"
                        value={formData.lowStockAlert}
                        onChange={(e) => setFormData({ ...formData, lowStockAlert: e.target.value })}
                        placeholder="10"
                      />
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="batchNumber">Batch Number *</Label>
                    <Input
                      id="batchNumber"
                      value={formData.batchNumber}
                      onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                      placeholder="Enter batch number"
                      required
                    />
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="expiryDate">Expiry Date *</Label>
                    <Input
                      id="expiryDate"
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="purchasePrice">Purchase Price</Label>
                      <Input
                        id="purchasePrice"
                        type="number"
                        step="0.01"
                        value={formData.purchasePrice}
                        onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                        placeholder="0.00"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="salePrice">Sale Price</Label>
                      <Input
                        id="salePrice"
                        type="number"
                        step="0.01"
                        value={formData.salePrice}
                        onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="supplier">Supplier</Label>
                    <Input
                      id="supplier"
                      value={formData.supplier}
                      onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                      placeholder="Enter supplier name"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => {
                    setIsAddDialogOpen(false)
                    resetForm()
                  }}>
                    Cancel
                  </Button>
                  <Button onClick={handleAdd}>Add Medicine</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* All Alerts in One Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Expired Medicines Alert */}
          <Card className="border-red-200 bg-red-50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-red-700 text-lg">
                <Skull className="mr-2 h-5 w-5" />
                Expired Medicines
              </CardTitle>
              <CardDescription className="text-red-600">
                {expiryAlerts.expired.length} item(s) expired
              </CardDescription>
            </CardHeader>
            <CardContent>
              {expiryAlerts.expired.length > 0 ? (
                <div className="space-y-3 max-h-40 overflow-y-auto">
                  {expiryAlerts.expired.map((medicine, index) => (
                    <div key={index} className="bg-white p-3 rounded border border-red-200">
                      <p className="font-medium text-sm">{medicine.medicineName}</p>
                      <p className="text-xs text-red-600">
                        Batch: {medicine.batchNumber}
                      </p>
                      <p className="text-xs text-red-600">
                        Expired: {medicine.expiryDate ? formatDate(medicine.expiryDate) : "N/A"}
                      </p>
                      <p className="text-xs text-red-600">
                        Stock: {medicine.stockQuantity}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-red-600 text-center py-4">No expired medicines</p>
              )}
            </CardContent>
          </Card>

          {/* Expiring Soon Alert */}
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-orange-700 text-lg">
                <Clock className="mr-2 h-5 w-5" />
                Expiring Soon
              </CardTitle>
              <CardDescription className="text-orange-600">
                {expiryAlerts.expiringSoon.length} item(s) within 30 days
              </CardDescription>
            </CardHeader>
            <CardContent>
              {expiryAlerts.expiringSoon.length > 0 ? (
                <div className="space-y-3 max-h-40 overflow-y-auto">
                  {expiryAlerts.expiringSoon.map((medicine, index) => (
                    <div key={index} className="bg-white p-3 rounded border border-orange-200">
                      <p className="font-medium text-sm">{medicine.medicineName}</p>
                      <p className="text-xs text-orange-600">
                        Batch: {medicine.batchNumber}
                      </p>
                      <p className="text-xs text-orange-600">
                        Expires: {medicine.expiryDate ? formatDate(medicine.expiryDate) : "N/A"}
                      </p>
                      <p className="text-xs text-orange-600">
                        {medicine.daysUntilExpiry} days remaining
                      </p>
                      <p className="text-xs text-orange-600">
                        Stock: {medicine.stockQuantity}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-orange-600 text-center py-4">No expiring soon medicines</p>
              )}
            </CardContent>
          </Card>

          {/* Low Stock Alert */}
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-yellow-700 text-lg">
                <AlertTriangle className="mr-2 h-5 w-5" />
                Low Stock
              </CardTitle>
              <CardDescription className="text-yellow-600">
                {lowStockMedicines.length} item(s) need attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              {lowStockMedicines.length > 0 ? (
                <div className="space-y-3 max-h-40 overflow-y-auto">
                  {lowStockMedicines.map((medicine) => (
                    <div key={medicine.id} className="bg-white p-3 rounded border border-yellow-200">
                      <p className="font-medium text-sm">{medicine.medicineName}</p>
                      <p className="text-xs text-yellow-600">
                        Batch: {medicine.batchNumber}
                      </p>
                      <p className="text-xs text-yellow-600">
                        Only {medicine.stockQuantity} left
                      </p>
                      <p className="text-xs text-yellow-600">
                        Threshold: {medicine.lowStockAlert || 10}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-yellow-600 text-center py-4">No low stock medicines</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Search Inventory</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, batch number, or supplier..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Inventory Table */}
        <Card>
          <CardHeader>
            <CardTitle>Medicine Inventory</CardTitle>
            <CardDescription>
              Total: {medicines.length} medicines | 
              Low Stock: {lowStockMedicines.length} | 
              Expiring Soon: {expiryAlerts.expiringSoon.length} | 
              Expired: {expiryAlerts.expired.length}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine Name</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Purchase Price</TableHead>
                    <TableHead>Sale Price</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMedicines.length > 0 ? (
                    filteredMedicines.map((medicine) => {
                      const status = getStockStatus(medicine)
                      return (
                        <TableRow key={medicine.id}>
                          <TableCell className="font-medium">{medicine.medicineName}</TableCell>
                          <TableCell>{medicine.stockQuantity}</TableCell>
                          <TableCell>{medicine.batchNumber}</TableCell>
                          <TableCell>{medicine.expiryDate ? new Date(medicine.expiryDate).toLocaleDateString() : "-"}</TableCell>
                          <TableCell>ETB {medicine.purchasePrice.toFixed(2)}</TableCell>
                          <TableCell>ETB {medicine.salePrice.toFixed(2)}</TableCell>
                          <TableCell>{medicine.supplier || "-"}</TableCell>
                          <TableCell>
                            <Badge variant={status.variant}>{status.label}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => handleEdit(medicine)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              
                              {medicine.isOutOfSale ? (
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  onClick={() => handleRestore(medicine.id)}
                                  className="text-green-600 border-green-600 hover:bg-green-50 h-8"
                                  title="Restore to active inventory"
                                >
                                  <RefreshCw className="h-4 w-4" />
                                </Button>
                              ) : (
                                <OutOfSalePopover
                                  medicineName={medicine.medicineName}
                                  onConfirm={(reason, description) => handleMarkOutOfSale(medicine.id, reason, description)}
                                  isLoading={isMarkingOutOfSale}
                                />
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                        {searchTerm ? 'No medicines found matching your search' : 'No medicines in inventory'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={!!editingMedicine} onOpenChange={() => setEditingMedicine(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Medicine</DialogTitle>
              <DialogDescription>Update the medicine information.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-medicineName">Medicine Name</Label>
                <Input
                  id="edit-medicineName"
                  value={formData.medicineName}
                  onChange={(e) => setFormData({ ...formData, medicineName: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-stockQuantity">Stock Quantity</Label>
                  <Input
                    id="edit-stockQuantity"
                    type="number"
                    value={formData.stockQuantity}
                    onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-lowStockAlert">Low Stock Alert</Label>
                  <Input
                    id="edit-lowStockAlert"
                    type="number"
                    value={formData.lowStockAlert}
                    onChange={(e) => setFormData({ ...formData, lowStockAlert: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-batchNumber">Batch Number *</Label>
                <Input
                  id="edit-batchNumber"
                  value={formData.batchNumber}
                  onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-expiryDate">Expiry Date *</Label>
                <Input
                  id="edit-expiryDate"
                  type="date"
                  value={formData.expiryDate}
                  onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-purchasePrice">Purchase Price</Label>
                  <Input
                    id="edit-purchasePrice"
                    type="number"
                    step="0.01"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-salePrice">Sale Price</Label>
                  <Input
                    id="edit-salePrice"
                    type="number"
                    step="0.01"
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-supplier">Supplier</Label>
                <Input
                  id="edit-supplier"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingMedicine(null)}>
                Cancel
              </Button>
              <Button onClick={handleUpdate}>Update Medicine</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedLayout>
  )
}