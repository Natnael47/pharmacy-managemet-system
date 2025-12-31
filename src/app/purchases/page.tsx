"use client"

import { useState, useEffect } from "react"
import { ProtectedLayout } from "@/components/layout/protected-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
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
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { Plus, Search, Calendar, DollarSign, Package, Truck } from "lucide-react"

interface PurchaseItem {
  medicineName: string
  quantity: number
  unitPrice: number
  batchNumber: string
  expiryDate: string
  total: number
}

interface Purchase {
  id: string
  purchaseDate: string
  supplierName: string
  totalPrice: number
  notes?: string
  items: PurchaseItem[]
  createdAt: string
}

interface PurchaseSummary {
  totalPurchases: string
  monthlyPurchases: string
  totalOrders: number
}

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [summary, setSummary] = useState<PurchaseSummary>({
    totalPurchases: "0",
    monthlyPurchases: "0",
    totalOrders: 0
  })
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [formData, setFormData] = useState({
    supplierName: "",
    purchaseDate: new Date().toISOString().split('T')[0],
    notes: "",
    items: [{ medicineName: "", quantity: "", unitPrice: "", batchNumber: "", expiryDate: "" }],
  })
  const { toast } = useToast()
  const { user: currentUser, accessToken } = useAuth()

  useEffect(() => {
    if (accessToken) {
      fetchPurchases()
      fetchSummary()
    }
  }, [accessToken])

  const fetchPurchases = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/purchase", {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setPurchases(data)
      } else {
        throw new Error("Failed to fetch purchases")
      }
    } catch (error) {
      console.error("Error fetching purchases:", error)
      toast({
        title: "Error",
        description: "Failed to load purchases",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchSummary = async () => {
    try {
      const response = await fetch("/api/purchase/summary")
      if (response.ok) {
        const data = await response.json()
        setSummary(data)
      }
    } catch (error) {
      console.error("Error fetching summary:", error)
    }
  }

  const filteredPurchases = purchases.filter(
    (purchase) =>
      purchase.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      purchase.id.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const resetForm = () => {
    setFormData({
      supplierName: "",
      purchaseDate: new Date().toISOString().split('T')[0],
      notes: "",
      items: [{ medicineName: "", quantity: "", unitPrice: "", batchNumber: "", expiryDate: "" }],
    })
  }

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { medicineName: "", quantity: "", unitPrice: "", batchNumber: "", expiryDate: "" }],
    })
  }

  const removeItem = (index: number) => {
    const newItems = formData.items.filter((_, i) => i !== index)
    setFormData({ ...formData, items: newItems })
  }

  const updateItem = (index: number, field: string, value: string) => {
    const newItems = formData.items.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    setFormData({ ...formData, items: newItems })
  }

  const calculateTotal = () => {
    return formData.items.reduce((total, item) => {
      const quantity = Number.parseFloat(item.quantity) || 0
      const unitPrice = Number.parseFloat(item.unitPrice) || 0
      return total + quantity * unitPrice
    }, 0)
  }

  const handleSubmit = async () => {
    if (!formData.supplierName || !formData.purchaseDate || formData.items.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }
    for (const item of formData.items) {
      if (!item.medicineName || !item.quantity || !item.unitPrice || !item.batchNumber || !item.expiryDate) {
        toast({
          title: "Validation Error",
          description: "Please fill in all fields for each medicine item",
          variant: "destructive",
        })
        return
      }
    }

    const purchaseItems = formData.items.map((item) => ({
      medicineName: item.medicineName,
      quantity: Number.parseInt(item.quantity),
      unitPrice: Number.parseFloat(item.unitPrice),
      batchNumber: item.batchNumber,
      expiryDate: item.expiryDate,
    }))

    try {
      const response = await fetch("/api/purchase/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          supplierName: formData.supplierName,
          purchaseDate: new Date(formData.purchaseDate).toISOString(),
          notes: formData.notes,
          items: purchaseItems,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        setIsAddDialogOpen(false)
        resetForm()
        await fetchPurchases() 
        await fetchSummary() 
        toast({
          title: "Purchase Added",
          description: "New purchase record has been created successfully and inventory updated",
        })
      } else {
        const error = await response.json()
        throw new Error(error.message || "Failed to create purchase")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create purchase",
        variant: "destructive",
      })
    }
  }

  if (isLoading) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">Loading purchases...</div>
        </div>
      </ProtectedLayout>
    )
  }

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Purchase Management</h1>
            <p className="text-gray-600">Track purchases and manage supplier transactions</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Purchase
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Purchase</DialogTitle>
                <DialogDescription>Record a new purchase transaction with supplier details. All fields are required for each medicine item.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="supplierName">Supplier Name *</Label>
                    <Input
                      id="supplierName"
                      value={formData.supplierName}
                      onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                      placeholder="Enter supplier name"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="purchaseDate">Purchase Date *</Label>
                    <Input
                      id="purchaseDate"
                      type="date"
                      value={formData.purchaseDate}
                      onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label>Purchase Items *</Label>
                  <div className="space-y-3">
                    {formData.items.map((item, index) => (
                      <div key={index} className="grid grid-cols-12 gap-2 items-end border p-3 rounded-lg bg-gray-50">
                        <div className="col-span-4">
                          <Label>Medicine Name</Label>
                          <Input
                            placeholder="Medicine name"
                            value={item.medicineName}
                            onChange={(e) => updateItem(index, "medicineName", e.target.value)}
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Quantity</Label>
                          <Input
                            type="number"
                            placeholder="Qty"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, "quantity", e.target.value)}
                            min="1"
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Unit Price</Label>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Unit price"
                            value={item.unitPrice}
                            onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
                            min="0"
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Batch Number</Label>
                          <Input
                            placeholder="Batch number"
                            value={item.batchNumber}
                            onChange={(e) => updateItem(index, "batchNumber", e.target.value)}
                          />
                        </div>
                        <div className="col-span-2">
                          <Label>Expiry Date</Label>
                          <Input
                            type="date"
                            value={item.expiryDate}
                            onChange={(e) => updateItem(index, "expiryDate", e.target.value)}
                          />
                        </div>
                        <div className="col-span-12 flex justify-end mt-2">
                          {formData.items.length > 1 && (
                            <Button type="button" variant="destructive" size="sm" onClick={() => removeItem(index)}>
                              Remove Item
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button type="button" variant="outline" onClick={addItem}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Another Item
                  </Button>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes about this purchase"
                    rows={3}
                  />
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-medium">Total Amount:</span>
                    <span className="text-xl font-bold">ETB {calculateTotal().toFixed(2)}</span>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>Add Purchase</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Purchases</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">ETB {parseFloat(summary.totalPurchases).toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">All time purchases</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">ETB {parseFloat(summary.monthlyPurchases).toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Current month purchases</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalOrders}</div>
              <p className="text-xs text-muted-foreground">Purchase orders</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardHeader>
            <CardTitle>Search Purchases</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by supplier or purchase ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Purchases Table */}
        <Card>
          <CardHeader>
            <CardTitle>Purchase History</CardTitle>
            <CardDescription>Complete record of all purchase transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Purchase ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPurchases.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">{purchase.id}</TableCell>
                      <TableCell>{new Date(purchase.purchaseDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Truck className="mr-2 h-4 w-4 text-gray-400" />
                          {purchase.supplierName}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          {purchase.items.map((item, index) => (
                            <div key={index} className="text-sm border-l-4 border-green-200 pl-2">
                              <div className="font-medium">{item.medicineName}</div>
                              <div className="text-xs text-gray-600">
                                Qty: {item.quantity} | Price: ETB {item.unitPrice} | 
                                Batch: {item.batchNumber} | 
                                Expiry: {new Date(item.expiryDate).toLocaleDateString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">ETB {purchase.totalPrice.toFixed(2)}</TableCell>
                      <TableCell className="max-w-xs truncate">{purchase.notes || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </ProtectedLayout>
  )
}