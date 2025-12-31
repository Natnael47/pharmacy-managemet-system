import { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

type ReportType = "SALES" | "PURCHASE" | "INVENTORY" | "PROFIT_LOSS";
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

    const { fromDate, toDate, reportType, exportFormat } = req.body as {
      fromDate?: string;
      toDate?: string;
      reportType: ReportType;
      exportFormat: ExportFormat;
    };

    if (!reportType || !exportFormat) {
      return res.status(400).json({ message: "reportType and exportFormat are required" });
    }

    const start = fromDate ? new Date(fromDate) : undefined;
    const end = toDate ? new Date(toDate) : undefined;
    let reportData: any[] = [];
    let reportTitle = "";

    switch (reportType) {
      case "SALES": {
        reportTitle = "Sales Report";
        const sales = await prisma.saleItem.findMany({
          where: start && end ? { createdAt: { gte: start, lte: end } } : {},
          include: { sale: true, inventory: true },
        });

        const salesByDate: Record<string, { sales: number; transactions: number }> = {};
        sales.forEach((item) => {
          const date = item.createdAt.toISOString().split("T")[0];
          if (!salesByDate[date]) salesByDate[date] = { sales: 0, transactions: 0 };
          salesByDate[date].sales += item.subTotal;
          salesByDate[date].transactions += 1;
        });

        reportData = Object.keys(salesByDate)
          .sort()
          .map((date) => ({ Date: date, Sales: salesByDate[date].sales, Transactions: salesByDate[date].transactions }));
        break;
      }

      case "PURCHASE": {
        reportTitle = "Purchase Report";
        const purchases = await prisma.purchase.findMany({
          where: start && end ? { purchaseDate: { gte: start, lte: end } } : {},
        });

        const purchasesByDate: Record<string, number> = {};
        purchases.forEach((p) => {
          const date = p.purchaseDate.toISOString().split("T")[0];
          purchasesByDate[date] = (purchasesByDate[date] || 0) + p.totalPrice;
        });

        reportData = Object.keys(purchasesByDate)
          .sort()
          .map((date) => ({ Date: date, Purchases: purchasesByDate[date] }));
        break;
      }

      case "INVENTORY": {
        reportTitle = "Inventory Report";
        const inventory = await prisma.inventory.findMany();
        reportData = inventory.map((item) => ({
          Medicine: item.medicineName,
          StockQuantity: item.stockQuantity,
          LowStockAlert: item.lowStockAlert,
          Status: item.status,
          BatchNumber: item.batchNumber || "N/A",
          Supplier: item.supplier || "N/A",
          PurchasePrice: item.purchasePrice,
          SalePrice: item.salePrice,
        }));
        break;
      }

      case "PROFIT_LOSS": {
        reportTitle = "Profit & Loss Report";
        const saleItems = await prisma.saleItem.findMany({
          where: start && end ? {
            createdAt: {
              gte: start,
              lte: end
            }
          } : {},
          include: {
            inventory: {
              select: {
                purchasePrice: true
              }
            }
          }
        });

        const purchases = await prisma.purchase.findMany({
          where: start && end ? {
            purchaseDate: {
              gte: start,
              lte: end
            }
          } : {},
        });

        const salesByDate: Record<string, {
          sales: number;
          cost: number;
          profit: number;
          transactions: number;
          itemsSold: number;
        }> = {};

        saleItems.forEach((item) => {
          const date = item.createdAt.toISOString().split("T")[0];
          if (!salesByDate[date]) {
            salesByDate[date] = {
              sales: 0,
              cost: 0,
              profit: 0,
              transactions: 0,
              itemsSold: 0
            };
          }

          const saleAmount = item.subTotal;
          const purchasePrice = item.inventory?.purchasePrice || 0;
          const quantity = item.quantity;
          const cost = purchasePrice * quantity;
          const profit = saleAmount - cost;

          salesByDate[date].sales += saleAmount;
          salesByDate[date].cost += cost;
          salesByDate[date].profit += profit;
          salesByDate[date].itemsSold += quantity;
          salesByDate[date].transactions = Object.keys(salesByDate).length;
        });
        const purchasesByDate: Record<string, number> = {};
        purchases.forEach((purchase) => {
          const date = purchase.purchaseDate.toISOString().split("T")[0];
          purchasesByDate[date] = (purchasesByDate[date] || 0) + purchase.totalPrice;
        });

        const allDates = Array.from(
          new Set([...Object.keys(salesByDate), ...Object.keys(purchasesByDate)])
        ).sort();

        reportData = allDates.map((date) => {
          const saleData = salesByDate[date] || {
            sales: 0,
            cost: 0,
            profit: 0,
            transactions: 0,
            itemsSold: 0
          };
          const purchaseTotal = purchasesByDate[date] || 0;

          const profitMargin = saleData.sales ?
            ((saleData.profit / saleData.sales) * 100) : 0;

          return {
            Date: date,
            Sales: Number(saleData.sales.toFixed(2)),
            CostOfGoodsSold: Number(saleData.cost.toFixed(2)),
            Purchases: Number(purchaseTotal.toFixed(2)),
            Profit: Number(saleData.profit.toFixed(2)),
            ProfitMargin: Number(profitMargin.toFixed(1)) + "%",
            Transactions: saleData.transactions,
            ItemsSold: saleData.itemsSold,
            AverageSaleValue: saleData.transactions ?
              Number((saleData.sales / saleData.transactions).toFixed(2)) : 0
          };
        });
        break;
      }
      default:
        return res.status(400).json({ message: "Invalid reportType" });
    }

    if (exportFormat === "EXCEL") {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Report");
      worksheet.mergeCells('A1:F1');
      worksheet.getCell('A1').value = `${reportTitle} - ${new Date().toLocaleDateString()}`;
      worksheet.getCell('A1').font = { size: 16, bold: true };
      worksheet.getCell('A1').alignment = { horizontal: 'center' };
      if (start && end) {
        worksheet.mergeCells('A2:F2');
        worksheet.getCell('A2').value = `Period: ${start.toLocaleDateString()} to ${end.toLocaleDateString()}`;
        worksheet.getCell('A2').alignment = { horizontal: 'center' };
        worksheet.getCell('A2').font = { italic: true };
      }
      worksheet.addRow([]);
      if (reportData.length > 0) {
        const headers = Object.keys(reportData[0]);
        worksheet.addRow(headers);
        const headerRow = worksheet.getRow(worksheet.rowCount);
        headerRow.font = { bold: true, color: { argb: '000000' } };
        headerRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: '2C5F2D' }
        };
        headerRow.alignment = { horizontal: 'center' };
        reportData.forEach(row => {
          const rowData = headers.map(header => row[header]);
          worksheet.addRow(rowData);
        });
        for (let i = 4; i <= worksheet.rowCount; i++) {
          const row = worksheet.getRow(i);
          row.alignment = { horizontal: 'left' };
          if (i % 2 === 0) {
            row.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'F8F9FA' }
            };
          }
        }

        worksheet.columns = headers.map(header => ({
          header,
          key: header,
          width: Math.max(header.length, 15)
        }));
      }
      const filename = `${reportTitle.replace(/\s+/g, '_')}_${Date.now()}.xlsx`;

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`
      );
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      const buffer = await workbook.xlsx.writeBuffer();
      const excelBuffer = Buffer.from(buffer);

      res.setHeader('Content-Length', excelBuffer.length);
      res.send(excelBuffer);

    } else if (exportFormat === "PDF") {
      const doc = new PDFDocument({ margin: 70, size: "A4" });
      const filename = `${reportTitle.replace(/\s+/g, '_')}_${Date.now()}.pdf`;

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`
      );
      res.setHeader("Content-Type", "application/pdf");

      doc.pipe(res);
      doc.fillColor('#2C5F2D')
        .fontSize(20)
        .font('Helvetica-Bold')
        .text(reportTitle, { align: 'center' });

      doc.moveDown(0.5);

      if (start && end) {
        doc.fillColor('#666666')
          .fontSize(12)
          .font('Helvetica')
          .text(`Period: ${start.toLocaleDateString()} to ${end.toLocaleDateString()}`, { align: 'center' });
      }

      doc.moveDown(0.5);
      doc.fillColor('#666666')
        .fontSize(10)
        .text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });

      doc.moveDown(1);

      if (reportData.length > 0) {
        const headers = Object.keys(reportData[0]);
        const columnWidths = [120, 80, 80, 80, 80, 80];
        const tableStartY = doc.y;
        doc.fillColor('#2C5F2D')
          .rect(50, tableStartY, 500, 25)
          .fill();
        doc.fillColor('#FFFFFF')
          .fontSize(10)
          .font('Helvetica-Bold');

        let xPos = 55;
        const headerTextY = tableStartY + 8;

        headers.forEach((header, i) => {
          doc.text(header, xPos, headerTextY);
          xPos += columnWidths[i] || 80;
        });
        doc.y = tableStartY + 25 + 5;
        doc.fillColor('#333333')
          .fontSize(9)
          .font('Helvetica');

        reportData.forEach((row, rowIndex) => {
          const rowStartY = doc.y;
          if (rowIndex % 2 === 0) {
            doc.fillColor('#F8F9FA')
              .rect(50, rowStartY, 500, 20)
              .fill();
          }
          doc.fillColor('#333333');

          let xPos = 55;
          const rowTextY = rowStartY + 6;

          headers.forEach((header, colIndex) => {
            const value = row[header];
            let displayValue = value;
            if (typeof value === 'number') {
              if (header.toLowerCase().includes('price') ||
                header.toLowerCase().includes('sales') ||
                header.toLowerCase().includes('purchase') ||
                header.toLowerCase().includes('profit')) {
                displayValue = `ETB ${value.toLocaleString()}`;
              } else {
                displayValue = value.toLocaleString();
              }
            }

            doc.text(String(displayValue || ''), xPos, rowTextY);
            xPos += columnWidths[colIndex] || 80;
          });

          doc.y = rowStartY + 20 + 2;
        });

        if (reportType === "PROFIT_LOSS" && reportData.length > 0) {
          doc.moveDown(1);
          doc.fillColor('#2C5F2D')
            .fontSize(12)
            .font('Helvetica-Bold')
            .text('Summary:', 50, doc.y);

          const totalSales = reportData.reduce((sum, row) => sum + (row.Sales || 0), 0);
          const totalPurchases = reportData.reduce((sum, row) => sum + (row.Purchases || 0), 0);
          const totalProfit = reportData.reduce((sum, row) => sum + (row.Profit || 0), 0);
          const totalTransactions = reportData.reduce((sum, row) => sum + (row.Transactions || 0), 0);

          doc.moveDown(0.5);
          doc.fillColor('#333333')
            .fontSize(10)
            .font('Helvetica')
            .text(`Total Sales: ETB ${totalSales.toLocaleString()}`, 60, doc.y);
          doc.text(`Total Purchases: ETB ${totalPurchases.toLocaleString()}`, 60, doc.y + 15);
          doc.text(`Total Profit: ETB ${totalProfit.toLocaleString()}`, 60, doc.y + 30);
          doc.text(`Total Transactions: ${totalTransactions}`, 60, doc.y + 45);
          doc.y += 60;
        }
      } else {
        doc.fillColor('#666666')
          .fontSize(12)
          .text('No data available for the selected period', { align: 'center' });
      }
      // const pageHeight = doc.page.height;
      // doc.fillColor('#666666')
      //    .fontSize(8)
      //    .text('Generated by Pharmacy Management System', 50, pageHeight - 50, { align: 'center' });

      doc.end();
    } else {
      return res.status(400).json({ message: "Invalid exportFormat" });
    }
  } catch (error) {
    console.error("Error exporting report:", error);
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Unauthorized: Invalid token" });
    }
    res.status(500).json({ message: "Internal server error", error: error instanceof Error ? error.message : null });
  }
}