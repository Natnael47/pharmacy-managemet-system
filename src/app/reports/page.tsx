"use client"

import { useState, useEffect } from "react"
import { ProtectedLayout } from "@/components/layout/protected-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { FileText, Download, Calendar, DollarSign, TrendingUp, Package, Shield, BarChart3, RefreshCw } from "lucide-react"
import { useAuth } from "@/components/auth-provider"

interface ReportData {
  date: string
  sales: number
  purchases: number
  profit: number
  transactions: number
  profitMargin?: string
}

interface SummaryData {
  totalSales: number
  totalPurchases: number
  totalProfit: number
  profitMargin: string
  totalTransactions: number
}

export default function ReportsPage() {
  const [reportType, setReportType] = useState<"SALES" | "PURCHASE" | "INVENTORY" | "PROFIT_LOSS">("SALES")
  const [dateFrom, setDateFrom] = useState("2024-01-01")
  const [dateTo, setDateTo] = useState(
    new Date().toISOString().split("T")[0]
  )
  const [isGenerating, setIsGenerating] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [reportData, setReportData] = useState<ReportData[]>([])
  const [summaryData, setSummaryData] = useState<SummaryData>({
    totalSales: 0,
    totalPurchases: 0,
    totalProfit: 0,
    profitMargin: "0%",
    totalTransactions: 0
  })
  const { toast } = useToast()
  const { user, accessToken } = useAuth()

  useEffect(() => {
    if (user?.role === "ADMIN") {
      fetchSummaryData()
      fetchReportData()
    }
  }, [user, reportType, dateFrom, dateTo])

  const fetchSummaryData = async () => {
    if (!accessToken) return

    try {
      const response = await fetch("/api/admin/reports/summary", {
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setSummaryData(data)
      }
    } catch (error) {
      console.error("Error fetching summary data:", error)
      toast({
        title: "Error",
        description: "Failed to load summary data",
        variant: "destructive",
      })
    }
  }

  const generateQuickReport = async (type: "daily" | "low-stock" | "monthly" | "expiring", format: "PDF" | "EXCEL") => {
    if (!accessToken) {
      toast({
        title: "Error",
        description: "Authentication required",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsGenerating(true);

      const reportTypeMap = {
        "daily": "DAILY_SALES",
        "low-stock": "LOW_STOCK",
        "monthly": "MONTHLY_PROFIT",
        "expiring": "EXPIRING_MEDICINES"
      } as const;

      const response = await fetch("/api/admin/reports/quick-export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          reportType: reportTypeMap[type],
          exportFormat: format
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to generate ${type} report`);
      }

      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error('Empty response received');
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;

      const reportNames = {
        "daily": "daily_sales",
        "low-stock": "low_stock_items",
        "monthly": "monthly_profit",
        "expiring": "expiring_medicines"
      };

      const extension = format === "EXCEL" ? "xlsx" : "pdf";
      const timestamp = new Date().toISOString().split('T')[0];
      a.download = `${reportNames[type]}_${timestamp}.${extension}`;

      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Quick Report Generated",
        description: `${type.replace('-', ' ')} report has been generated in ${format} format`,
      });
    } catch (error) {
      console.error("Error generating quick report:", error);
      toast({
        title: "Error",
        description: `Failed to generate ${type} report: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const fetchReportData = async () => {
    if (!accessToken) return

    try {
      setIsLoading(true)
      const response = await fetch("/api/admin/reports/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          fromDate: dateFrom,
          toDate: dateTo,
          reportType: reportType
        })
      })

      if (response.ok) {
        const data = await response.json()
        setReportData(data.report || [])
      } else {
        throw new Error("Failed to fetch report data")
      }
    } catch (error) {
      console.error("Error fetching report data:", error)
      toast({
        title: "Error",
        description: "Failed to load report data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const generateReport = async (format: "PDF" | "EXCEL") => {
    if (!accessToken) {
      toast({
        title: "Error",
        description: "Authentication required",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsGenerating(true);

      const response = await fetch("/api/admin/reports/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          fromDate: dateFrom,
          toDate: dateTo,
          reportType: reportType,
          exportFormat: format
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to generate ${format} report`);
      }
      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error('Empty response received');
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      const extension = format === "EXCEL" ? "xlsx" : "pdf";
      const timestamp = new Date().toISOString().split('T')[0];
      a.download = `${reportType.toLowerCase()}_report_${timestamp}.${extension}`;

      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Report Generated",
        description: `${reportType} report has been generated in ${format} format`,
      });
    } catch (error) {
      console.error("Error generating report:", error);
      toast({
        title: "Error",
        description: `Failed to generate ${format} report: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  }

  const handleQuickReport = async (type: "daily" | "low-stock" | "monthly" | "expiring") => {
    let quickReportType: typeof reportType = "SALES";
    let quickDateFrom = dateFrom;
    let quickDateTo = dateTo;

    switch (type) {
      case "daily":
        quickReportType = "SALES";
        const today = new Date().toISOString().split('T')[0];
        quickDateFrom = today;
        quickDateTo = today;
        break;
      case "low-stock":
        quickReportType = "INVENTORY";
        break;
      case "monthly":
        quickReportType = "PROFIT_LOSS";
        const now = new Date();
        quickDateFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        quickDateTo = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
        break;
      case "expiring":
        toast({
          title: "Info",
          description: "Expiring medicines report coming soon",
        });
        return;
    }

    setReportType(quickReportType);
    setDateFrom(quickDateFrom);
    setDateTo(quickDateTo);

    toast({
      title: "Quick Report",
      description: `Generating ${type} report...`,
    });
  }
  if (user?.role !== "ADMIN") {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Shield className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Access Denied</h3>
            <p className="mt-1 text-sm text-gray-500">You don't have permission to access this page.</p>
          </div>
        </div>
      </ProtectedLayout>
    );
  }

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600">Generate detailed reports and analyze business performance</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">ETB {summaryData.totalSales.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Purchases</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">ETB {summaryData.totalPurchases.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">ETB {summaryData.totalProfit.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">{summaryData.profitMargin} margin</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Transactions</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryData.totalTransactions}</div>
              <p className="text-xs text-muted-foreground">Total transactions</p>
            </CardContent>
          </Card>
        </div>

        {/* Report Generation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5" />
              Generate Reports
            </CardTitle>
            <CardDescription>Create detailed reports for analysis and record keeping</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="grid gap-2">
                <Label htmlFor="report-type">Report Type</Label>
                <Select value={reportType} onValueChange={(value: typeof reportType) => setReportType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SALES">Sales Report</SelectItem>
                    <SelectItem value="PURCHASE">Purchase Report</SelectItem>
                    <SelectItem value="INVENTORY">Inventory Report</SelectItem>
                    <SelectItem value="PROFIT_LOSS">Profit & Loss</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="date-from">From Date</Label>
                <Input
                  id="date-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="date-to">To Date</Label>
                <Input
                  id="date-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label>Export Format</Label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => generateReport("PDF")}
                    disabled={isGenerating}
                    className="flex-1"
                  >
                    {isGenerating ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    PDF
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => generateReport("EXCEL")}
                    disabled={isGenerating}
                    className="flex-1"
                  >
                    {isGenerating ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    Excel
                  </Button>
                </div>
              </div>
            </div>
            <Button onClick={fetchReportData} disabled={isLoading}>
              {isLoading ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              Refresh Data
            </Button>
          </CardContent>
        </Card>

        {/* Report Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Report Preview</CardTitle>
            <CardDescription>
              Preview of {reportType.toLowerCase()} data from {dateFrom} to {dateTo}
              {isLoading && " (Loading...)"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    {reportType === "SALES" && (
                      <>
                        <TableHead>Sales (ETB)</TableHead>
                        <TableHead>Transactions</TableHead>
                      </>
                    )}
                    {reportType === "PURCHASE" && (
                      <TableHead>Purchases (ETB)</TableHead>
                    )}
                    {reportType === "INVENTORY" && (
                      <>
                        <TableHead>Medicine Name</TableHead>
                        <TableHead>Stock Quantity</TableHead>
                        <TableHead>Low Stock Alert</TableHead>
                        <TableHead>Status</TableHead>
                      </>
                    )}
                    {reportType === "PROFIT_LOSS" && (
                      <>
                        <TableHead>Sales (ETB)</TableHead>
                        <TableHead>Purchases (ETB)</TableHead>
                        <TableHead>Profit (ETB)</TableHead>
                        <TableHead>Transactions</TableHead>
                        <TableHead>Profit Margin</TableHead>
                      </>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto" />
                        <p className="mt-2">Loading report data...</p>
                      </TableCell>
                    </TableRow>
                  ) : reportData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">
                        No data available for the selected period
                      </TableCell>
                    </TableRow>
                  ) : (
                    reportData.map((row, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          {reportType === "INVENTORY" ? "-" : new Date(row.date).toLocaleDateString()}
                        </TableCell>

                        {reportType === "SALES" && (
                          <>
                            <TableCell className="font-medium">{row.sales?.toLocaleString() || 0}</TableCell>
                            <TableCell>{row.transactions || 0}</TableCell>
                          </>
                        )}

                        {reportType === "PURCHASE" && (
                          <TableCell>{row.purchases?.toLocaleString() || 0}</TableCell>
                        )}

                        {reportType === "INVENTORY" && (
                          <>
                            <TableCell className="font-medium">{(row as any).medicineName}</TableCell>
                            <TableCell>{(row as any).stockQuantity}</TableCell>
                            <TableCell>{(row as any).lowStockAlert || "-"}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded-full text-xs ${(row as any).status === "LOW_STOCK"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-green-100 text-green-800"
                                }`}>
                                {(row as any).status || "IN_STOCK"}
                              </span>
                            </TableCell>
                          </>
                        )}

                        {reportType === "PROFIT_LOSS" && (
                          <>
                            <TableCell className="font-medium">{row.sales?.toLocaleString() || 0}</TableCell>
                            <TableCell>{row.purchases?.toLocaleString() || 0}</TableCell>
                            <TableCell className={`font-medium ${(row.profit || 0) >= 0 ? "text-green-600" : "text-red-600"
                              }`}>
                              {(row.profit || 0).toLocaleString()}
                            </TableCell>
                            <TableCell>{row.transactions || 0}</TableCell>
                            <TableCell>{row.profitMargin || "0%"}</TableCell>
                          </>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Reports</CardTitle>
            <CardDescription>Generate commonly used reports with one click</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Daily Sales */}
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="h-20 flex-col"
                  onClick={() => handleQuickReport("daily")}
                >
                  <DollarSign className="h-6 w-6 mb-2" />
                  Daily Sales
                </Button>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("daily", "PDF")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("daily", "EXCEL")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    Excel
                  </Button>
                </div>
              </div>

              {/* Low Stock Items */}
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="h-20 flex-col"
                  onClick={() => handleQuickReport("low-stock")}
                >
                  <Package className="h-6 w-6 mb-2" />
                  Low Stock Items
                </Button>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("low-stock", "PDF")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("low-stock", "EXCEL")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    Excel
                  </Button>
                </div>
              </div>

              {/* Monthly Profit */}
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="h-20 flex-col"
                  onClick={() => handleQuickReport("monthly")}
                >
                  <TrendingUp className="h-6 w-6 mb-2" />
                  Monthly Profit
                </Button>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("monthly", "PDF")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("monthly", "EXCEL")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    Excel
                  </Button>
                </div>
              </div>

              {/* Expiring Medicines */}
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="h-20 flex-col"
                  onClick={() => handleQuickReport("expiring")}
                >
                  <Calendar className="h-6 w-6 mb-2" />
                  Expiring Medicines
                </Button>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("expiring", "PDF")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateQuickReport("expiring", "EXCEL")}
                    disabled={isGenerating}
                    className="flex-1 text-xs"
                  >
                    Excel
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ProtectedLayout>
  )
}