"use client"

import { useState, useEffect } from "react"
import { ProtectedLayout } from "@/components/layout/protected-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { Settings, Store, Receipt, Shield, Save, RefreshCw } from "lucide-react"
import { useAuth } from "@/components/auth-provider"

interface PharmacySettings {
  pharmacyInfo: {
    id?: string
    pharmacyName: string
    address: string
    phoneNumber: string
    email: string
    licenseNumber: string
  }
  systemConfig: {
    id?: string
    vatRate: number
    lowStockThreshold: number
    pushNotification: boolean
    emailAlerts: boolean
  }
  receiptConfig: {
    id?: string
    header: string
    footer: string
  }
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<PharmacySettings>({
    pharmacyInfo: {
      pharmacyName: "",
      address: "",
      phoneNumber: "",
      email: "",
      licenseNumber: "",
    },
    systemConfig: {
      vatRate: 15,
      lowStockThreshold: 20,
      pushNotification: true,
      emailAlerts: false,
    },
    receiptConfig: {
      header: "Thank you for choosing our pharmacy!",
      footer: "For any queries, please contact us",
    },
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()
  const { user, accessToken } = useAuth()

  useEffect(() => {
    if (user?.role === "ADMIN") {
      fetchSettings()
    }
  }, [user])

  const fetchSettings = async () => {
    try {
      setIsLoading(true)
      const [pharmacyInfoRes, systemConfigRes, receiptConfigRes] = await Promise.all([
        fetch("/api/Settings/pharmacyInfo", {
          headers: {
            "Authorization": `Bearer ${accessToken}`
          }
        }),
        fetch("/api/Settings/system-config", {
          headers: {
            "Authorization": `Bearer ${accessToken}`
          }
        }),
        fetch("/api/Settings/receipt-config", {
          headers: {
            "Authorization": `Bearer ${accessToken}`
          }
        })
      ])

      const pharmacyInfo = pharmacyInfoRes.ok ? await pharmacyInfoRes.json() : null
      const systemConfig = systemConfigRes.ok ? await systemConfigRes.json() : null
      const receiptConfig = receiptConfigRes.ok ? await receiptConfigRes.json() : null

      setSettings({
        pharmacyInfo: pharmacyInfo || {
          pharmacyName: "",
          address: "",
          phoneNumber: "",
          email: "",
          licenseNumber: "",
        },
        systemConfig: systemConfig || {
          vatRate: 15,
          lowStockThreshold: 20,
          pushNotification: true,
          emailAlerts: false,
        },
        receiptConfig: receiptConfig || {
          header: "Thank you for choosing our pharmacy!",
          footer: "For any queries, please contact us",
        },
      })
    } catch (error) {
      console.error("Error fetching settings:", error)
      toast({
        title: "Error",
        description: "Failed to load settings",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

 const handleSave = async () => {
  if (!accessToken) {
    toast({
      title: "Error",
      description: "Authentication required",
      variant: "destructive",
    })
    return
  }

  try {
    setIsSaving(true)
    if (!settings.pharmacyInfo.id) {
      const { pharmacyName, address, phoneNumber, email, licenseNumber } = settings.pharmacyInfo
      if (!pharmacyName || !address || !phoneNumber || !email || !licenseNumber) {
        toast({
          title: "Validation Error",
          description: "Please fill in all pharmacy information fields",
          variant: "destructive",
        })
        return
      }
    }
    const pharmacyMethod = settings.pharmacyInfo.id ? "PUT" : "POST"
    const pharmacyRes = await fetch("/api/Settings/pharmacyInfo", {
      method: pharmacyMethod,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      body: JSON.stringify(settings.pharmacyInfo),
    })

    if (!pharmacyRes.ok) {
      const errorData = await pharmacyRes.json().catch(() => ({ message: "Failed to save pharmacy info" }))
      throw new Error(errorData.message || "Failed to save pharmacy info")
    }
    const systemMethod = settings.systemConfig.id ? "PUT" : "POST"
    const systemRes = await fetch("/api/Settings/system-config", {
      method: systemMethod,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      body: JSON.stringify(settings.systemConfig),
    })

    if (!systemRes.ok) {
      const errorData = await systemRes.json().catch(() => ({ message: "Failed to save system config" }))
      throw new Error(errorData.message || "Failed to save system config")
    }
    const receiptMethod = settings.receiptConfig.id ? "PUT" : "POST"
    const receiptRes = await fetch("/api/Settings/receipt-config", {
      method: receiptMethod,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      body: JSON.stringify(settings.receiptConfig),
    })

    if (!receiptRes.ok) {
      const errorData = await receiptRes.json().catch(() => ({ message: "Failed to save receipt config" }))
      throw new Error(errorData.message || "Failed to save receipt config")
    }
    await fetchSettings()

    toast({
      title: "Settings Saved",
      description: "Your pharmacy settings have been updated successfully.",
    })
  } catch (error) {
    console.error("Error saving settings:", error)
    toast({
      title: "Error",
      description: error instanceof Error ? error.message : "Failed to save settings",
      variant: "destructive",
    })
  } finally {
    setIsSaving(false)
  }
}

  const handleReset = () => {
    setSettings({
      pharmacyInfo: {
        pharmacyName: "",
        address: "",
        phoneNumber: "",
        email: "",
        licenseNumber: "",
      },
      systemConfig: {
        vatRate: 15,
        lowStockThreshold: 20,
        pushNotification: true,
        emailAlerts: false,
      },
      receiptConfig: {
        header: "Thank you for choosing our pharmacy!",
        footer: "For any queries, please contact us",
      },
    })
    toast({
      title: "Settings Reset",
      description: "Settings have been reset to default values.",
    })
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
    )
  }

  if (isLoading) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin" />
        </div>
      </ProtectedLayout>
    )
  }

  return (
    <ProtectedLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600">Configure your pharmacy management system</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pharmacy Information - Updated to work like Receipt Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Store className="mr-2 h-5 w-5" />
                Pharmacy Information
                {settings.pharmacyInfo.id && (
                  <Badge variant="secondary" className="ml-2">
                    Configured
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {settings.pharmacyInfo.id 
                  ? "Your pharmacy information is configured and displayed below" 
                  : "Add your pharmacy information to get started"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="pharmacy-name">Pharmacy Name {!settings.pharmacyInfo.id && "*"}</Label>
                <Input
                  id="pharmacy-name"
                  value={settings.pharmacyInfo.pharmacyName}
                  onChange={(e) => setSettings({
                    ...settings,
                    pharmacyInfo: { ...settings.pharmacyInfo, pharmacyName: e.target.value }
                  })}
                  placeholder={settings.pharmacyInfo.id ? "Your pharmacy name" : "Enter pharmacy name"}
                />
                {!settings.pharmacyInfo.id && (
                  <p className="text-sm text-gray-500">Enter your pharmacy's official name</p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="address">Address {!settings.pharmacyInfo.id && "*"}</Label>
                <Textarea
                  id="address"
                  value={settings.pharmacyInfo.address}
                  onChange={(e) => setSettings({
                    ...settings,
                    pharmacyInfo: { ...settings.pharmacyInfo, address: e.target.value }
                  })}
                  placeholder={settings.pharmacyInfo.id ? "Your pharmacy address" : "Enter pharmacy address"}
                  rows={3}
                />
                {!settings.pharmacyInfo.id && (
                  <p className="text-sm text-gray-500">Full address of your pharmacy</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="phone">Phone Number {!settings.pharmacyInfo.id && "*"}</Label>
                  <Input
                    id="phone"
                    value={settings.pharmacyInfo.phoneNumber}
                    onChange={(e) => setSettings({
                      ...settings,
                      pharmacyInfo: { ...settings.pharmacyInfo, phoneNumber: e.target.value }
                    })}
                    placeholder={settings.pharmacyInfo.id ? "Your phone number" : "+251-XX-XXX-XXXX"}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email {!settings.pharmacyInfo.id && "*"}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={settings.pharmacyInfo.email}
                    onChange={(e) => setSettings({
                      ...settings,
                      pharmacyInfo: { ...settings.pharmacyInfo, email: e.target.value }
                    })}
                    placeholder={settings.pharmacyInfo.id ? "Your email" : "pharmacy@email.com"}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="license">License Number {!settings.pharmacyInfo.id && "*"}</Label>
                <Input
                  id="license"
                  value={settings.pharmacyInfo.licenseNumber}
                  onChange={(e) => setSettings({
                    ...settings,
                    pharmacyInfo: { ...settings.pharmacyInfo, licenseNumber: e.target.value }
                  })}
                  placeholder={settings.pharmacyInfo.id ? "Your license number" : "Enter license number"}
                />
                {!settings.pharmacyInfo.id && (
                  <p className="text-sm text-gray-500">Official pharmacy license number</p>
                )}
              </div>
              
              {/* Display current configuration status */}
              {settings.pharmacyInfo.id && (
                <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                  <p className="text-sm text-green-800">
                    <strong>✓ Pharmacy information is configured</strong>
                    <br />
                    Your pharmacy details are saved and will appear on receipts and reports.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* System Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="mr-2 h-5 w-5" />
                System Configuration
                {settings.systemConfig.id && (
                  <Badge variant="secondary" className="ml-2">
                    Configured
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {settings.systemConfig.id 
                  ? "System configuration is active" 
                  : "Configure system behavior and defaults"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="vat-rate">VAT Rate (%)</Label>
                <Input
                  id="vat-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={settings.systemConfig.vatRate}
                  onChange={(e) => setSettings({
                    ...settings,
                    systemConfig: { 
                      ...settings.systemConfig, 
                      vatRate: Number.parseFloat(e.target.value) || 0 
                    }
                  })}
                />
                <p className="text-sm text-gray-500">Ethiopian VAT rate (default: 15%)</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="low-stock">Low Stock Threshold</Label>
                <Input
                  id="low-stock"
                  type="number"
                  min="1"
                  value={settings.systemConfig.lowStockThreshold}
                  onChange={(e) => setSettings({
                    ...settings,
                    systemConfig: { 
                      ...settings.systemConfig, 
                      lowStockThreshold: Number.parseInt(e.target.value) || 1 
                    }
                  })}
                />
                <p className="text-sm text-gray-500">Alert when stock falls below this number</p>
              </div>
              <Separator />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Push Notifications</Label>
                    <p className="text-sm text-gray-500">Receive in-app notifications</p>
                  </div>
                  <Switch
                    checked={settings.systemConfig.pushNotification}
                    onCheckedChange={(checked) => setSettings({
                      ...settings,
                      systemConfig: { ...settings.systemConfig, pushNotification: checked }
                    })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Alerts</Label>
                    <p className="text-sm text-gray-500">Receive email notifications for low stock</p>
                  </div>
                  <Switch
                    checked={settings.systemConfig.emailAlerts}
                    onCheckedChange={(checked) => setSettings({
                      ...settings,
                      systemConfig: { ...settings.systemConfig, emailAlerts: checked }
                    })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Receipt Configuration */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Receipt className="mr-2 h-5 w-5" />
                Receipt Configuration
                {settings.receiptConfig.id && (
                  <Badge variant="secondary" className="ml-2">
                    Configured
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {settings.receiptConfig.id 
                  ? "Customize your receipt header and footer" 
                  : "Configure receipt header and footer for thermal printer"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="receipt-header">Receipt Header</Label>
                <Textarea
                  id="receipt-header"
                  value={settings.receiptConfig.header}
                  onChange={(e) => setSettings({
                    ...settings,
                    receiptConfig: { ...settings.receiptConfig, header: e.target.value }
                  })}
                  placeholder="Enter header text for receipts"
                  rows={2}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="receipt-footer">Receipt Footer</Label>
                <Textarea
                  id="receipt-footer"
                  value={settings.receiptConfig.footer}
                  onChange={(e) => setSettings({
                    ...settings,
                    receiptConfig: { ...settings.receiptConfig, footer: e.target.value }
                  })}
                  placeholder="Enter footer text for receipts"
                  rows={2}
                />
              </div>
              
              {/* Receipt Preview */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Receipt Preview</h4>
                <div className="bg-white p-3 border rounded text-sm font-mono">
                  <div className="text-center border-b pb-2 mb-2">
                    <div className="font-bold">
                      {settings.pharmacyInfo.pharmacyName || "Your Pharmacy Name"}
                    </div>
                    <div className="text-xs">
                      {settings.pharmacyInfo.address || "Pharmacy Address will appear here"}
                    </div>
                    <div className="text-xs">
                      {settings.pharmacyInfo.phoneNumber || "Phone number will appear here"}
                    </div>
                  </div>
                  <div className="text-center text-xs mb-2">
                    {settings.receiptConfig.header}
                  </div>
                  <div className="border-b pb-2 mb-2">
                    <div className="flex justify-between">
                      <span>Paracetamol 500mg</span>
                      <span>ETB 25.50</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Qty: 2</span>
                      <span>ETB 51.00</span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>ETB 51.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span>VAT ({settings.systemConfig.vatRate}%):</span>
                    <span>ETB {((51 * settings.systemConfig.vatRate) / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold border-t pt-1">
                    <span>Total:</span>
                    <span>ETB {(51 * (1 + settings.systemConfig.vatRate / 100)).toFixed(2)}</span>
                  </div>
                  <div className="text-center text-xs mt-2 pt-2 border-t">
                    {settings.receiptConfig.footer}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-gray-600">
                  {settings.pharmacyInfo.id && settings.systemConfig.id && settings.receiptConfig.id 
                    ? "All configurations are saved and active" 
                    : "Configure all sections to complete setup"}
                </p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={handleReset} disabled={isSaving}>
                  Reset to Defaults
                </Button>
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  {isSaving ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ProtectedLayout>
  )
}

const Badge = ({ variant = "default", children, className }: { variant?: "default" | "secondary", children: React.ReactNode, className?: string }) => {
  const baseStyles = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
  const variants = {
    default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
    secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
  }
  
  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </span>
  )
}