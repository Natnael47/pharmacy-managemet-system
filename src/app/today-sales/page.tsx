"use client"

import { useState, useEffect } from "react"
import { ProtectedLayout } from "@/components/layout/protected-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { DollarSign, TrendingUp, Package, RefreshCw, Download, BarChart3, FileText } from "lucide-react"
import { useAuth } from "@/components/auth-provider"

interface TodaySalesItem {
  medicineName: string
  quantity: number
  unitPrice: number
  salePrice: number
  subTotal: number
  purchasePrice: number
  profit: number
  cashierName: string
}

interface TodaySalesData {
  totalSales: number
  totalSalePrice: number
  totalProfit: number
  totalProducts: number
  lowStockAlert: number
  totalTransactions: number
  averageTransactionValue: number
  profitMargin: string
  itemsSold: number
  date: string
  detailedItems: TodaySalesItem[]
}

export default function TodaySalesPage() {
  const { user, accessToken } = useAuth()
  const [salesData, setSalesData] = useState<TodaySalesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const { toast } = useToast()

  const fetchTodaySales = async () => {
    if (!accessToken) return

    try {
      setRefreshing(true)
      const response = await fetch('/api/admin/reports/today-summary', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setSalesData(data)
      } else {
        throw new Error('Failed to fetch today\'s sales data')
      }
    } catch (error) {
      console.error('Error fetching today\'s sales:', error)
      toast({
        title: "Error",
        description: "Failed to load today's sales report",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchTodaySales()
  }, [accessToken])

  const handleRefresh = () => {
    fetchTodaySales()
  }

  const exportToCSV = () => {
    if (!salesData) return

    const headers = ['Medicine Name', 'Quantity', 'Sale Price (Unit)', 'Total Sale Price', 'Purchase Price (Unit)', 'Total Cost', 'Profit', 'Cashier']
    const rows = salesData.detailedItems.map(item => [
      item.medicineName,
      item.quantity,
      item.salePrice.toFixed(2),
      item.subTotal.toFixed(2),
      item.purchasePrice.toFixed(2),
      (item.purchasePrice * item.quantity).toFixed(2),
      item.profit.toFixed(2),
      item.cashierName
    ])

    const csvContent = [
      ['Today\'s Sales Report', salesData.date],
      [],
      ['Summary'],
      ['Total Sales', salesData.totalSales.toFixed(2)],
      ['Total Profit', salesData.totalProfit.toFixed(2)],
      ['Total Transactions', salesData.totalTransactions],
      ['Items Sold', salesData.itemsSold],
      ['Average Transaction Value', salesData.averageTransactionValue.toFixed(2)],
      ['Profit Margin', salesData.profitMargin],
      [],
      headers,
      ...rows,
      [],
      ['Grand Total', '', '', salesData.totalSales.toFixed(2), '', '', salesData.totalProfit.toFixed(2), '']
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `today_sales_report_${salesData.date}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast({
      title: "Export Successful",
      description: "Today's sales report has been exported to CSV",
    })
  }

  if (loading) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center min-h-screen">
          <RefreshCw className="h-8 w-8 animate-spin" />
        </div>
      </ProtectedLayout>
    )
  }

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Today's Sales Report</h1>
            <p className="text-gray-600">
              Detailed sales analysis for {salesData?.date ? new Date(salesData.date).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              }) : 'today'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleRefresh} disabled={refreshing} variant="outline">
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button onClick={exportToCSV} variant="outline" disabled={!salesData}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ETB {salesData?.totalSales?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </div>
              <p className="text-xs text-muted-foreground">Total revenue today</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ETB {salesData?.totalProfit?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </div>
              <p className="text-xs text-muted-foreground">Profit margin: {salesData?.profitMargin || '0%'}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Transactions</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{salesData?.totalTransactions || 0}</div>
              <p className="text-xs text-muted-foreground">
                Avg: ETB {salesData?.averageTransactionValue?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Items Sold</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{salesData?.itemsSold || 0}</div>
              <p className="text-xs text-muted-foreground">Total items sold today</p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Sales Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5" />
              Detailed Sales Breakdown
            </CardTitle>
            <CardDescription>
              Complete list of all sales transactions with prices and profit analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            {salesData && salesData.detailedItems && salesData.detailedItems.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine Name</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Sale Price (Unit)</TableHead>
                      <TableHead className="text-right">Total Sale Price</TableHead>
                      <TableHead className="text-right">Purchase Price (Unit)</TableHead>
                      <TableHead className="text-right">Total Cost</TableHead>
                      <TableHead className="text-right">Profit</TableHead>
                      <TableHead>Cashier</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {salesData.detailedItems.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.medicineName}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">
                          ETB {item.salePrice.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          ETB {item.subTotal.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-gray-600">
                          ETB {item.purchasePrice.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-gray-600">
                          ETB {(item.purchasePrice * item.quantity).toFixed(2)}
                        </TableCell>
                        <TableCell className={`text-right font-medium ${
                          item.profit >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          ETB {item.profit.toFixed(2)}
                        </TableCell>
                        <TableCell>{item.cashierName}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold bg-gray-50">
                      <TableCell colSpan={3} className="text-right">Grand Total:</TableCell>
                      <TableCell className="text-right">
                        ETB {salesData.totalSales.toFixed(2)}
                      </TableCell>
                      <TableCell colSpan={2}></TableCell>
                      <TableCell className="text-right text-green-600">
                        ETB {salesData.totalProfit.toFixed(2)}
                      </TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg font-medium">No sales recorded today</p>
                <p className="text-sm">Sales will appear here once transactions are made</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Analysis Section */}
        {salesData && salesData.detailedItems && salesData.detailedItems.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Sales Analysis</CardTitle>
              <CardDescription>Key insights from today's sales performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">Top Selling Item</p>
                  <p className="text-lg font-bold text-blue-700">
                    {(() => {
                      const topItem = salesData.detailedItems.reduce((prev, current) => 
                        (prev.quantity > current.quantity) ? prev : current
                      )
                      return `${topItem.medicineName} (${topItem.quantity} units)`
                    })()}
                  </p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-sm font-medium text-green-900">Highest Profit Item</p>
                  <p className="text-lg font-bold text-green-700">
                    {(() => {
                      const topProfit = salesData.detailedItems.reduce((prev, current) => 
                        (prev.profit > current.profit) ? prev : current
                      )
                      return `${topProfit.medicineName} (ETB ${topProfit.profit.toFixed(2)})`
                    })()}
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <p className="text-sm font-medium text-purple-900">Average Sale Price</p>
                  <p className="text-lg font-bold text-purple-700">
                    ETB {salesData.detailedItems.length > 0 
                      ? (salesData.detailedItems.reduce((sum, item) => sum + item.salePrice, 0) / salesData.detailedItems.length).toFixed(2)
                      : '0.00'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </ProtectedLayout>
  )
}


