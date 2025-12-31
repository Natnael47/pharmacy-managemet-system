"use client"

import { useState, useEffect } from "react"
import { ProtectedLayout } from "@/components/layout/protected-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { Search, Plus, Minus, Trash2, ShoppingCart, Printer, Calculator, Scan, RefreshCw } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuth } from "@/components/auth-provider"

interface Product {
  id: string
  medicineName: string
  salePrice: number
  stockQuantity: number
  batchNumber?: string
  barcode?: string
}

interface CartItem extends Product {
  quantity: number
}

export default function POSPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [cart, setCart] = useState<CartItem[]>([])
  const [customerName, setCustomerName] = useState("")
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const { toast } = useToast()
  const { user, accessToken } = useAuth()

  const [pharmacyInfo, setPharmacyInfo] = useState<any>(null)
  const [systemConfig, setSystemConfig] = useState<any>(null)
  const [receiptConfig, setReceiptConfig] = useState<any>(null)
  const [showInvoice, setShowInvoice] = useState(false)
  const [invoiceData, setInvoiceData] = useState<any>(null)

  useEffect(() => {
    if (user && accessToken) {
      fetchProducts()
      fetchSettings()
    }
  }, [user, accessToken])

  const fetchProducts = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/inventory/pos", {
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setProducts(data.filter((item: any) => item.stockQuantity > 0)) 
      }
    } catch (error) {
      console.error("Error fetching products:", error)
      toast({
        title: "Error",
        description: "Failed to load products",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchSettings = async () => {
    try {
      const [pharmacyRes, systemRes, receiptRes] = await Promise.all([
        fetch("/api/Settings/pharmacyInfo", {
          headers: { "Authorization": `Bearer ${accessToken}` }
        }),
        fetch("/api/Settings/system-config", {
          headers: { "Authorization": `Bearer ${accessToken}` }
        }),
        fetch("/api/Settings/receipt-config", {
          headers: { "Authorization": `Bearer ${accessToken}` }
        })
      ])

      if (pharmacyRes.ok) setPharmacyInfo(await pharmacyRes.json())
      if (systemRes.ok) setSystemConfig(await systemRes.json())
      if (receiptRes.ok) setReceiptConfig(await receiptRes.json())
    } catch (error) {
      console.error("Error fetching settings:", error)
    }
  }

  const VAT_RATE = systemConfig?.vatRate ? systemConfig.vatRate / 100 : 0.15

  const filteredProducts = products.filter(
    (product) => 
      product.medicineName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (product.barcode && product.barcode.includes(searchTerm))
  )

  const addToCart = (product: Product) => {
    const existingItem = cart.find((item) => item.id === product.id)

    if (existingItem) {
      if (existingItem.quantity < product.stockQuantity) {
        setCart(cart.map((item) => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        ))
      } else {
        toast({
          title: "Insufficient Stock",
          description: `Only ${product.stockQuantity} items available`,
          variant: "destructive",
        })
      }
    } else {
      setCart([...cart, { ...product, quantity: 1 }])
    }
  }

  const updateQuantity = (id: string, newQuantity: number) => {
    const product = products.find((p) => p.id === id)
    if (!product) return

    if (newQuantity <= 0) {
      removeFromCart(id)
      return
    }

    if (newQuantity > product.stockQuantity) {
      toast({
        title: "Insufficient Stock",
        description: `Only ${product.stockQuantity} items available`,
        variant: "destructive",
      })
      return
    }

    setCart(cart.map((item) => 
      item.id === id ? { ...item, quantity: newQuantity } : item
    ))
  }

  const removeFromCart = (id: string) => {
    setCart(cart.filter((item) => item.id !== id))
  }

  const subtotal = cart.reduce((sum, item) => sum + item.salePrice * item.quantity, 0)
  const vatAmount = subtotal * VAT_RATE
  const total = subtotal + vatAmount

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to cart before checkout",
        variant: "destructive",
      })
      return
    }
    const invoice = {
      id: `INV-${Date.now()}`,
      date: new Date().toISOString(),
      customerName: customerName || "Walk-in Customer",
      items: cart,
      subtotal: subtotal,
      vatAmount: vatAmount,
      total: total,
      paymentMethod: "Cash",
      cashier: user?.fullName || "Cashier",
      pharmacyInfo: pharmacyInfo || {
        pharmacyName: "Pharmacy",
        address: "Address not configured",
        phoneNumber: "Phone not configured",
        licenseNumber: "License not configured"
      },
      receiptConfig: receiptConfig || {
        header: "Thank you for your purchase!",
        footer: "Thank you for choosing us!"
      }
    }

    setInvoiceData(invoice)
    setShowInvoice(true)
  }

  const confirmSale = async () => {
    if (!accessToken || !user) {
      toast({
        title: "Error",
        description: "Authentication required",
        variant: "destructive",
      })
      return
    }

    try {
      setIsProcessing(true)

      const saleData = {
        items: cart.map(item => ({
          inventoryId: item.id,
          quantity: item.quantity
        })),
        vat: vatAmount,
        customerName: customerName || undefined
      }

      const response = await fetch("/api/sales/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify(saleData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Failed to create sale")
      }

      const result = await response.json()

      toast({
        title: "Sale Completed",
        description: `Sale #${result.sale.id} processed successfully`,
      })

      setCart([])
      setCustomerName("")
      setShowInvoice(false)
      await fetchProducts()

    } catch (error) {
      console.error("Error creating sale:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to process sale",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handlePrint = () => {
    const printContent = document.getElementById("invoice-content")
    if (printContent && invoiceData) {
      const printWindow = window.open("", "_blank")
      if (printWindow) {
        printWindow.document.write(`
        <html>
          <head>
            <title>Invoice ${invoiceData.id}</title>
            <style>
              body { font-family: 'Courier New', monospace; font-size: 12px; margin: 0; padding: 20px; }
              .invoice { max-width: 300px; margin: 0 auto; }
              .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 10px; margin-bottom: 10px; }
              .item { display: flex; justify-content: space-between; margin: 5px 0; }
              .total { border-top: 1px dashed #000; padding-top: 10px; margin-top: 10px; font-weight: bold; }
              .footer { text-align: center; margin-top: 20px; font-size: 10px; }
            </style>
          </head>
          <body>
            <div class="invoice">
              <div class="header">
                <h2>${invoiceData.pharmacyInfo.pharmacyName}</h2>
                <p>${invoiceData.pharmacyInfo.address}</p>
                <p>${invoiceData.pharmacyInfo.phoneNumber}</p>
                <p>License: ${invoiceData.pharmacyInfo.licenseNumber}</p>
              </div>
              
              <div style="margin: 10px 0;">
                <div><strong>Invoice #:</strong> ${invoiceData.id}</div>
                <div><strong>Date:</strong> ${new Date(invoiceData.date).toLocaleString()}</div>
                <div><strong>Customer:</strong> ${invoiceData.customerName}</div>
                <div><strong>Cashier:</strong> ${invoiceData.cashier}</div>
              </div>

              <div style="border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 10px 0; margin: 10px 0;">
                <h3>Items Purchased</h3>
                ${invoiceData.items.map((item: CartItem) => `
                  <div style="margin: 5px 0;">
                    <div style="display: flex; justify-content: space-between;">
                      <span>${item.medicineName}</span>
                      <span>ETB ${(item.salePrice * item.quantity).toFixed(2)}</span>
                    </div>
                    <div style="font-size: 10px; color: #666;">
                      Qty: ${item.quantity} × ETB ${item.salePrice.toFixed(2)}
                    </div>
                  </div>
                `).join('')}
              </div>

              <div style="margin: 10px 0;">
                <div style="display: flex; justify-content: space-between;">
                  <span>Subtotal:</span>
                  <span>ETB ${invoiceData.subtotal.toFixed(2)}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span>VAT (${(VAT_RATE * 100).toFixed(0)}%):</span>
                  <span>ETB ${invoiceData.vatAmount.toFixed(2)}</span>
                </div>
                <div style="display: flex; justify-content: space-between; font-weight: bold; border-top: 1px dashed #000; padding-top: 5px; margin-top: 5px;">
                  <span>Total:</span>
                  <span>ETB ${invoiceData.total.toFixed(2)}</span>
                </div>
              </div>

              <div class="footer">
                <p>${invoiceData.receiptConfig.header}</p>
                <p>${invoiceData.receiptConfig.footer}</p>
                <p style="margin-top: 10px;">*** COMPUTER GENERATED INVOICE ***</p>
              </div>
            </div>
          </body>
        </html>
      `)
        printWindow.document.close()
        printWindow.print()
        printWindow.close()
      }
    }
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "CHAHIER")) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <ShoppingCart className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
            <p className="mt-1 text-sm text-gray-500">You don't have permission to access the POS system.</p>
          </div>
        </div>
      </ProtectedLayout>
    )
  }

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Point of Sale</h1>
            <p className="text-gray-600">Process sales and manage transactions</p>
          </div>
          <Button onClick={fetchProducts} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Products
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Product Search and List */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Product Search</CardTitle>
                <CardDescription>Search by name or scan barcode</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search products or scan barcode..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button variant="outline" size="icon">
                    <Scan className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Available Products</CardTitle>
                <CardDescription>
                  {isLoading ? "Loading products..." : `${filteredProducts.length} products available`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center items-center h-32">
                    <RefreshCw className="h-8 w-8 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        className="border rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => addToCart(product)}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-medium">{product.medicineName}</h3>
                            <p className="text-sm text-gray-600">
                              Stock: {product.stockQuantity} {product.batchNumber && `| Batch: ${product.batchNumber}`}
                            </p>
                            <p className="text-lg font-bold text-green-600">ETB {product.salePrice.toFixed(2)}</p>
                          </div>
                          <Button size="sm">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Cart and Checkout */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ShoppingCart className="mr-2 h-5 w-5" />
                  Shopping Cart
                  {cart.length > 0 && (
                    <span className="ml-2 bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                      {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  <Input
                    placeholder="Customer name (optional)"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {cart.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">Cart is empty</p>
                  ) : (
                    cart.map((item) => (
                      <div key={item.id} className="flex items-center justify-between border-b pb-2">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.medicineName}</p>
                          <p className="text-xs text-gray-600">ETB {item.salePrice.toFixed(2)} each</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => removeFromCart(item.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <Separator className="my-4" />

                {/* Totals */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>ETB {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>VAT ({(VAT_RATE * 100).toFixed(0)}%):</span>
                    <span>ETB {vatAmount.toFixed(2)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total:</span>
                    <span>ETB {total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="space-y-2 mt-4">
                  <Button 
                    className="w-full" 
                    onClick={handleCheckout} 
                    disabled={cart.length === 0 || isProcessing}
                    size="lg"
                  >
                    {isProcessing ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Calculator className="mr-2 h-4 w-4" />
                    )}
                    {isProcessing ? "Processing..." : "Confirm Sale"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Invoice Dialog */}
      <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Preview</DialogTitle>
            <DialogDescription>Review the invoice details before completing the sale</DialogDescription>
          </DialogHeader>

          {invoiceData && (
            <div id="invoice-content" className="space-y-4">
              {/* Invoice Header */}
              <div className="text-center border-b pb-4">
                <h2 className="text-lg font-bold">{invoiceData.pharmacyInfo.pharmacyName}</h2>
                <p className="text-sm text-gray-600">{invoiceData.pharmacyInfo.address}</p>
                <p className="text-sm text-gray-600">{invoiceData.pharmacyInfo.phoneNumber}</p>
                <p className="text-xs text-gray-500">License: {invoiceData.pharmacyInfo.licenseNumber}</p>
              </div>

              {/* Invoice Details */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">Invoice #:</span>
                  <span>{invoiceData.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Date:</span>
                  <span>{new Date(invoiceData.date).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Customer:</span>
                  <span>{invoiceData.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Cashier:</span>
                  <span>{invoiceData.cashier}</span>
                </div>
              </div>

              {/* Items */}
              <div className="border-t border-b py-4">
                <h3 className="font-medium mb-3">Items Purchased</h3>
                <div className="space-y-2">
                  {invoiceData.items.map((item: CartItem, index: number) => (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">{item.medicineName}</span>
                        <span className="text-sm">ETB {(item.salePrice * item.quantity).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-600">
                        <span>
                          Qty: {item.quantity} × ETB {item.salePrice.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>ETB {invoiceData.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>VAT ({(VAT_RATE * 100).toFixed(0)}%):</span>
                  <span>ETB {invoiceData.vatAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total:</span>
                  <span>ETB {invoiceData.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center text-xs text-gray-500 border-t pt-4">
                <p>{invoiceData.receiptConfig.header}</p>
                <p>{invoiceData.receiptConfig.footer}</p>
                <p className="mt-2">*** COMPUTER GENERATED INVOICE ***</p>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowInvoice(false)}>
              Cancel
            </Button>
            <Button onClick={handlePrint} className="flex-1">
              <Printer className="mr-2 h-4 w-4" />
              Print Invoice
            </Button>
            <Button onClick={confirmSale} disabled={isProcessing} className="flex-1">
              {isProcessing ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Complete Sale
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedLayout>
  )
}