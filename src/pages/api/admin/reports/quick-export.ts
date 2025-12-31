import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

type QuickReportType = "DAILY_SALES" | "LOW_STOCK" | "MONTHLY_PROFIT" | "EXPIRING_MEDICINES";
type ExportFormat = "PDF" | "EXCEL";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized: No token provided" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY!) as { role: string };
    if (decoded.role !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden: Only Admins can export reports" });
    }

    const { reportType, exportFormat } = req.body as {
      reportType: QuickReportType;
      exportFormat: ExportFormat;
    };

    if (!reportType || !exportFormat) {
      return res.status(400).json({ message: "reportType and exportFormat are required" });
    }

    let reportData: any[] = [];
    let reportTitle = "";
    let dateRange = "";

    switch (reportType) {
      case "DAILY_SALES": {
        reportTitle = "Daily Sales Report";
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateRange = today.toLocaleDateString();

        const saleItems = await prisma.saleItem.findMany({
          where: {
            createdAt: {
              gte: today,
              lt: tomorrow
            }
          },
          include: {
            inventory: {
              select: {
                purchasePrice: true,
                medicineName: true
              }
            },
            sale: {
              select: {
                cashier: {
                  select: {
                    fullName: true
                  }
                }
              }
            }
          }
        });

        const salesByMedicine: Record<string, { quantity: number; sales: number; cost: number; profit: number }> = {};
        let totalSales = 0;
        let totalProfit = 0;
        let totalItems = 0;

        saleItems.forEach(item => {
          const medicineName = item.inventory.medicineName;
          if (!salesByMedicine[medicineName]) {
            salesByMedicine[medicineName] = { quantity: 0, sales: 0, cost: 0, profit: 0 };
          }

          const saleAmount = item.subTotal;
          const purchasePrice = item.inventory.purchasePrice || 0;
          const cost = purchasePrice * item.quantity;
          const profit = saleAmount - cost;

          salesByMedicine[medicineName].quantity += item.quantity;
          salesByMedicine[medicineName].sales += saleAmount;
          salesByMedicine[medicineName].cost += cost;
          salesByMedicine[medicineName].profit += profit;

          totalSales += saleAmount;
          totalProfit += profit;
          totalItems += item.quantity;
        });

        reportData = Object.entries(salesByMedicine).map(([medicine, data]) => ({
          Medicine: medicine,
          Quantity: data.quantity,
          Sales: Number(data.sales.toFixed(2)),
          Cost: Number(data.cost.toFixed(2)),
          Profit: Number(data.profit.toFixed(2)),
          ProfitMargin: data.sales ? Number(((data.profit / data.sales) * 100).toFixed(1)) + "%" : "0%"
        }));

        reportData.push({
          Medicine: "TOTAL",
          Quantity: totalItems,
          Sales: Number(totalSales.toFixed(2)),
          Cost: Number((totalSales - totalProfit).toFixed(2)),
          Profit: Number(totalProfit.toFixed(2)),
          ProfitMargin: totalSales ? Number(((totalProfit / totalSales) * 100).toFixed(1)) + "%" : "0%"
        });

        break;
      }

      case "LOW_STOCK": {
        reportTitle = "Low Stock Items Report";
        
        const systemConfig = await prisma.systemConfig.findFirst({
          select: {
            lowStockThreshold: true
          }
        });

        const defaultLowStockThreshold = systemConfig?.lowStockThreshold || 10;
        const lowStockItems = await prisma.inventory.findMany({
          where: {
            OR: [
              {
                lowStockAlert: { not: null },
                stockQuantity: { lt: prisma.inventory.fields.lowStockAlert }
              },
              {
                lowStockAlert: null,
                stockQuantity: { lt: defaultLowStockThreshold }
              }
            ]
          },
          select: {
            medicineName: true,
            stockQuantity: true,
            lowStockAlert: true,
            batchNumber: true,
            expiryDate: true,
            supplier: true,
            salePrice: true,
            purchasePrice: true
          }
        });

        reportData = lowStockItems.map(item => ({
          Medicine: item.medicineName,
          CurrentStock: item.stockQuantity,
          LowStockThreshold: item.lowStockAlert || defaultLowStockThreshold,
          BatchNumber: item.batchNumber || "N/A",
          ExpiryDate: item.expiryDate ? item.expiryDate.toLocaleDateString() : "N/A",
          Supplier: item.supplier || "N/A",
          SalePrice: item.salePrice,
          PurchasePrice: item.purchasePrice,
          Status: item.stockQuantity === 0 ? "OUT_OF_STOCK" : "LOW_STOCK"
        }));

        dateRange = `As of ${new Date().toLocaleDateString()}`;
        break;
      }

      case "MONTHLY_PROFIT": {
        reportTitle = "Monthly Profit & Loss Report";
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        dateRange = `${startOfMonth.toLocaleDateString()} to ${endOfMonth.toLocaleDateString()}`;

        const saleItems = await prisma.saleItem.findMany({
          where: {
            createdAt: {
              gte: startOfMonth,
              lte: endOfMonth
            }
          },
          include: {
            inventory: {
              select: {
                purchasePrice: true
              }
            }
          }
        });

        const dailyData: Record<string, { sales: number; cost: number; profit: number; transactions: number }> = {};
        
        saleItems.forEach(item => {
          const date = item.createdAt.toISOString().split("T")[0];
          if (!dailyData[date]) {
            dailyData[date] = { sales: 0, cost: 0, profit: 0, transactions: 0 };
          }

          const saleAmount = item.subTotal;
          const purchasePrice = item.inventory?.purchasePrice || 0;
          const cost = purchasePrice * item.quantity;
          const profit = saleAmount - cost;

          dailyData[date].sales += saleAmount;
          dailyData[date].cost += cost;
          dailyData[date].profit += profit;
          dailyData[date].transactions += 1;
        });

        reportData = Object.entries(dailyData)
          .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
          .map(([date, data]) => ({
            Date: date,
            Sales: Number(data.sales.toFixed(2)),
            Cost: Number(data.cost.toFixed(2)),
            Profit: Number(data.profit.toFixed(2)),
            Transactions: data.transactions,
            ProfitMargin: data.sales ? Number(((data.profit / data.sales) * 100).toFixed(1)) + "%" : "0%"
          }));

        const monthlyTotals = reportData.reduce((acc, day) => ({
          sales: acc.sales + day.Sales,
          cost: acc.cost + day.Cost,
          profit: acc.profit + day.Profit,
          transactions: acc.transactions + day.Transactions
        }), { sales: 0, cost: 0, profit: 0, transactions: 0 });

        reportData.push({
          Date: "MONTHLY TOTAL",
          Sales: Number(monthlyTotals.sales.toFixed(2)),
          Cost: Number(monthlyTotals.cost.toFixed(2)),
          Profit: Number(monthlyTotals.profit.toFixed(2)),
          Transactions: monthlyTotals.transactions,
          ProfitMargin: monthlyTotals.sales ? Number(((monthlyTotals.profit / monthlyTotals.sales) * 100).toFixed(1)) + "%" : "0%"
        });

        break;
      }

      case "EXPIRING_MEDICINES": {
        reportTitle = "Expiring Medicines Report";
        const today = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(today.getDate() + 30);

        const expiringMedicines = await prisma.inventory.findMany({
          where: {
            expiryDate: {
              not: undefined,
              gte: today,
              lte: thirtyDaysFromNow
            }
          },
          select: {
            medicineName: true,
            batchNumber: true,
            expiryDate: true,
            stockQuantity: true,
            supplier: true,
            purchasePrice: true,
            salePrice: true
          },
          orderBy: {
            expiryDate: 'asc'
          }
        });

        reportData = expiringMedicines.map(item => {
          const expiryDate = item.expiryDate!;
          const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          
          return {
            Medicine: item.medicineName,
            BatchNumber: item.batchNumber || "N/A",
            ExpiryDate: expiryDate.toLocaleDateString(),
            DaysUntilExpiry: daysUntilExpiry,
            StockQuantity: item.stockQuantity,
            Supplier: item.supplier || "N/A",
            PurchasePrice: item.purchasePrice,
            SalePrice: item.salePrice,
            Status: daysUntilExpiry <= 7 ? "CRITICAL" : daysUntilExpiry <= 15 ? "WARNING" : "ALERT"
          };
        });

        dateRange = `Expiring within 30 days (${today.toLocaleDateString()} to ${thirtyDaysFromNow.toLocaleDateString()})`;
        break;
      }

      default:
        return res.status(400).json({ message: "Invalid report type" });
    }

    if (exportFormat === "EXCEL") {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Report");
   
      worksheet.mergeCells('A1:H1');
      worksheet.getCell('A1').value = reportTitle;
      worksheet.getCell('A1').font = { size: 16, bold: true };
      worksheet.getCell('A1').alignment = { horizontal: 'center' };
      

      if (dateRange) {
        worksheet.mergeCells('A2:H2');
        worksheet.getCell('A2').value = dateRange;
        worksheet.getCell('A2').alignment = { horizontal: 'center' };
        worksheet.getCell('A2').font = { italic: true };
      }
      
      worksheet.addRow([]);
      

      if (reportData.length > 0) {
        const headers = Object.keys(reportData[0]);
        worksheet.addRow(headers);
        const headerRow = worksheet.getRow(worksheet.rowCount);
        headerRow.font = { bold: true };
        headerRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: '2C5F2D' }
        };
        headerRow.alignment = { horizontal: 'center' };
        
        reportData.forEach((row, index) => {
          const rowData = headers.map(header => row[header]);
          const worksheetRow = worksheet.addRow(rowData);
          
          if (row.Medicine === "TOTAL" || row.Date === "MONTHLY TOTAL") {
            worksheetRow.font = { bold: true };
            worksheetRow.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'E8F5E8' }
            };
          }
        });
        
        worksheet.columns = headers.map(header => ({
          header,
          key: header,
          width: Math.max(header.length, 12)
        }));
      }

      const filename = `${reportTitle.replace(/\s+/g, '_')}_${Date.now()}.xlsx`;
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      
      const buffer = await workbook.xlsx.writeBuffer();
      const excelBuffer = Buffer.from(buffer);
      res.setHeader('Content-Length', excelBuffer.length);
      res.send(excelBuffer);

    } else if (exportFormat === "PDF") {
  const doc = new PDFDocument({ 
    margin: 30,
    size: "A4",
    layout: 'landscape'
  });
  
  const filename = `${reportTitle.replace(/\s+/g, '_')}_${Date.now()}.pdf`;

  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Type", "application/pdf");

  doc.pipe(res);
  
  doc.fillColor('#2C5F2D')
    .fontSize(18)
    .font('Helvetica-Bold')
    .text(reportTitle, { align: 'center' });

  doc.moveDown(0.3);

  if (dateRange) {
    doc.fillColor('#666666')
      .fontSize(10)
      .font('Helvetica')
      .text(dateRange, { align: 'center' });
  }

  doc.moveDown(0.5);
  doc.fillColor('#999999')
    .fontSize(8)
    .font('Helvetica')
    .text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });

  doc.moveDown(0.8);
  let currentPage = 1;

  if (reportData.length > 0) {
    const headers = Object.keys(reportData[0]);
    
    const pageWidth = doc.page.width - 60;
    const minColumnWidth = 60;
    const maxColumnWidth = 120;
    
    const reportColumnConfigs: Record<string, Record<string, number>> = {
      "DAILY_SALES": {
        "Medicine": 100,
        "Quantity": 50,
        "Sales": 70,
        "Cost": 70,
        "Profit": 70,
        "ProfitMargin": 60
      },
      "LOW_STOCK": {
        "Medicine": 100,
        "CurrentStock": 50,
        "LowStockThreshold": 60,
        "BatchNumber": 70,
        "ExpiryDate": 70,
        "Supplier": 80,
        "SalePrice": 60,
        "PurchasePrice": 60,
        "Status": 50
      },
      "MONTHLY_PROFIT": {
        "Date": 70,
        "Sales": 70,
        "Cost": 70,
        "Profit": 70,
        "Transactions": 50,
        "ProfitMargin": 60
      },
      "EXPIRING_MEDICINES": {
        "Medicine": 100,
        "BatchNumber": 70,
        "ExpiryDate": 70,
        "DaysUntilExpiry": 50,
        "StockQuantity": 50,
        "Supplier": 80,
        "SalePrice": 60,
        "PurchasePrice": 60,
        "Status": 50
      }
    };

    let columnWidths: number[];
    const customWidths = reportColumnConfigs[reportType];
    
    if (customWidths) {
      columnWidths = headers.map(header => customWidths[header] || minColumnWidth);
    } else {
      columnWidths = headers.map(header => {
        const headerLength = header.length;
        const maxDataLength = Math.max(
          headerLength,
          ...reportData.map(row => {
            const value = row[header];
            return String(value || '').length;
          })
        );
        
        let width = Math.max(minColumnWidth, maxDataLength * 6);
        return Math.min(width, maxColumnWidth);
      });
    }
    const totalWidth = columnWidths.reduce((sum, width) => sum + width, 0);
    if (totalWidth > pageWidth) {
      const scaleFactor = pageWidth / totalWidth;
      columnWidths.forEach((width, index) => {
        columnWidths[index] = Math.max(minColumnWidth, width * scaleFactor);
      });
    }

    const tableStartY = doc.y;
    const headerHeight = 20;
    
    doc.fillColor('#2C5F2D')
      .rect(30, tableStartY, pageWidth, headerHeight)
      .fill();
    
    doc.fillColor('#FFFFFF')
      .fontSize(9)
      .font('Helvetica-Bold');

    let xPos = 35;
    headers.forEach((header, i) => {
      const displayHeader = header.length > 15 ? header.substring(0, 15) + '...' : header;
      doc.text(displayHeader, xPos, tableStartY + 6, {
        width: columnWidths[i] - 10,
        align: 'left'
      });
      xPos += columnWidths[i];
    });

    doc.y = tableStartY + headerHeight + 2;
    doc.fillColor('#333333')
      .fontSize(8)
      .font('Helvetica');

    const rowHeight = 16;

    reportData.forEach((row, rowIndex) => {
      if (doc.y + rowHeight > doc.page.height - 50) {
        doc.addPage();
        doc.y = 30;
        currentPage++;
        doc.fillColor('#2C5F2D')
          .rect(30, doc.y, pageWidth, headerHeight)
          .fill();
        
        doc.fillColor('#FFFFFF')
          .fontSize(9)
          .font('Helvetica-Bold');

        let newXPos = 35;
        headers.forEach((header, i) => {
          const displayHeader = header.length > 15 ? header.substring(0, 15) + '...' : header;
          doc.text(displayHeader, newXPos, doc.y + 6, {
            width: columnWidths[i] - 10,
            align: 'left'
          });
          newXPos += columnWidths[i];
        });
        
        doc.y += headerHeight + 2;
      }

      const rowStartY = doc.y;
      
      if (row.Medicine === "TOTAL" || row.Date === "MONTHLY TOTAL") {
        doc.fillColor('#E8F5E8')
          .rect(30, rowStartY, pageWidth, rowHeight)
          .fill();
        doc.font('Helvetica-Bold');
      } else if (rowIndex % 2 === 0) {
        doc.fillColor('#F8F9FA')
          .rect(30, rowStartY, pageWidth, rowHeight)
          .fill();
      } else {
        doc.fillColor('#FFFFFF')
          .rect(30, rowStartY, pageWidth, rowHeight)
          .fill();
      }
      
      doc.fillColor('#333333');

      let xPos = 35;
      headers.forEach((header, colIndex) => {
        const value = row[header];
        let displayValue = value;
        
        if (typeof value === 'number') {
          if (header.toLowerCase().includes('price') || 
              header.toLowerCase().includes('sales') || 
              header.toLowerCase().includes('profit') ||
              header.toLowerCase().includes('cost')) {
            displayValue = `ETB ${value.toFixed(2)}`;
          } else if (header.toLowerCase().includes('margin')) {
            displayValue = value;
          } else {
            displayValue = value.toString();
          }
        }
        
        const text = String(displayValue || '');
        const displayText = text.length > 20 ? text.substring(0, 20) + '...' : text;
        
        if (header === 'Status') {
          if (value === 'CRITICAL' || value === 'OUT_OF_STOCK') {
            doc.fillColor('#DC2626');
          } else if (value === 'WARNING' || value === 'LOW_STOCK') {
            doc.fillColor('#F59E0B');
          } else if (value === 'ALERT') {
            doc.fillColor('#3B82F6');
          }
        }
        
        doc.text(displayText, xPos, rowStartY + 5, {
          width: columnWidths[colIndex] - 10,
          align: 'left'
        });
        doc.fillColor('#333333');
        xPos += columnWidths[colIndex];
      });

      if (!(row.Medicine === "TOTAL" || row.Date === "MONTHLY TOTAL")) {
        doc.font('Helvetica');
      }

      doc.y = rowStartY + rowHeight + 1;
    });
    if ((reportType === "DAILY_SALES" || reportType === "MONTHLY_PROFIT") && doc.y < doc.page.height - 100) {
      const summaryY = doc.y + 10;
      
      doc.fillColor('#2C5F2D')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Quick Summary', 30, summaryY);
      
      const totalRow = reportData[reportData.length - 1];
      if (totalRow) {
        doc.fillColor('#333333')
          .fontSize(8)
          .font('Helvetica')
          .text(`Total Sales: ETB ${totalRow.Sales?.toLocaleString() || '0'}`, 30, summaryY + 15)
          .text(`Total Profit: ETB ${totalRow.Profit?.toLocaleString() || '0'}`, 30, summaryY + 28)
          .text(`Profit Margin: ${totalRow.ProfitMargin || '0%'}`, 30, summaryY + 41);
      }
    }
  } else {
    doc.fillColor('#666666')
      .fontSize(12)
      .text('No data available for the selected criteria', { align: 'center' });
  }



  doc.end();
} else {
  return res.status(400).json({ message: "Invalid export format" });
}

  } catch (error) {
    console.error("Error generating quick report:", error);
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Unauthorized: Invalid token" });
    }
    res.status(500).json({ 
      message: "Internal server error", 
      error: error instanceof Error ? error.message : null 
    });
  }
}