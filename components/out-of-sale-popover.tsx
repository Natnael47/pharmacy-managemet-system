"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { X, Loader2 } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover"

type OutOfSaleReason = "EXPIRED" | "OUT_OF_STOCK" | "DAMAGED" | "RECALLED" | "DISCONTINUED" | "OTHER"

interface OutOfSalePopoverProps {
  medicineName: string
  onConfirm: (reason: OutOfSaleReason, description?: string) => void
  isLoading?: boolean
}

export function OutOfSalePopover({
  medicineName,
  onConfirm,
  isLoading = false
}: OutOfSalePopoverProps) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<OutOfSaleReason>("EXPIRED")
  const [description, setDescription] = useState("")

  const handleConfirm = () => {
    onConfirm(reason, description.trim() || undefined)
    setOpen(false)
    setReason("EXPIRED")
    setDescription("")
  }

  const handleCancel = () => {
    setOpen(false)
    setReason("EXPIRED")
    setDescription("")
  }

  const getReasonDescription = (reason: OutOfSaleReason) => {
    const descriptions = {
      EXPIRED: "Medicine has expired",
      OUT_OF_STOCK: "Out of stock permanently",
      DAMAGED: "Medicine is damaged",
      RECALLED: "Recalled by manufacturer",
      DISCONTINUED: "Discontinued product",
      OTHER: "Other reason"
    }
    return descriptions[reason]
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button 
          size="sm" 
          variant="destructive"
          className="h-8 w-8 p-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Mark as Out of Sale</h4>
            <p className="text-sm text-muted-foreground">
              {medicineName}
            </p>
          </div>
          
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="reason" className="text-xs">Reason</Label>
              <Select value={reason} onValueChange={(value: OutOfSaleReason) => setReason(value)}>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                  <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
                  <SelectItem value="DAMAGED">Damaged</SelectItem>
                  <SelectItem value="RECALLED">Recalled</SelectItem>
                  <SelectItem value="DISCONTINUED">Discontinued</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {getReasonDescription(reason)}
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description" className="text-xs">
                Notes {reason === "OTHER" && "(Required)"}
              </Label>
              <Textarea
                id="description"
                placeholder={
                  reason === "EXPIRED" ? "Batch/expiry details..." :
                  reason === "DAMAGED" ? "Damage description..." :
                  reason === "OTHER" ? "Specify reason..." :
                  "Additional notes..."
                }
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required={reason === "OTHER"}
                className="h-16 text-sm"
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button 
              variant="outline" 
              onClick={handleCancel} 
              disabled={isLoading}
              className="h-8 text-xs"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleConfirm}
              disabled={isLoading || (reason === "OTHER" && !description.trim())}
              className="h-8 text-xs bg-red-600 hover:bg-red-700"
            >
              {isLoading ? (
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
              ) : null}
              {isLoading ? "Marking..." : "Confirm"}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}