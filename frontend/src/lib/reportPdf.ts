import type { jsPDF as JsPDFDocument } from 'jspdf';
import type { SalesReportDTO, TurnoCajaDTO } from './api';
import { buildPaymentBreakdown, computeReportMetrics } from './reportAnalytics';

const brand = {
  brown: [99, 32, 21] as [number, number, number],
  red: [201, 16, 25] as [number, number, number],
  gold: [255, 190, 37] as [number, number, number],
  cream: [255, 248, 239] as [number, number, number],
  muted: [120, 80, 68] as [number, number, number],
  border: [239, 201, 165] as [number, number, number],
};

const currency = (value: number | string) => `Bs ${Number(value || 0).toFixed(2)}`;
const dateTime = (value: string | Date | null | undefined) => value
  ? new Intl.DateTimeFormat('es-BO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/La_Paz' }).format(new Date(value))
  : 'En curso';

export async function downloadSalesReportPdf(
  report: SalesReportDTO,
  cashHistory: TurnoCajaDTO[],
  desde: string,
  hasta: string,
) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const tableDoc = doc as JsPDFDocument & { lastAutoTable?: { finalY: number } };

  const sectionTitle = (title: string, y: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...brand.brown);
    doc.text(title.toLocaleUpperCase('es-BO'), margin, y);
  };

  const drawChart = (
    title: string,
    rows: Array<{ label: string; value: number; displayValue?: string }>,
    x: number,
    width: number,
    maxRows = 5,
  ) => {
    const headingY = 61;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...brand.brown);
    doc.text(title.toLocaleUpperCase('es-BO'), x, headingY);
    const data = rows.slice(0, maxRows);
    if (!data.length) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...brand.muted);
      doc.text('Sin datos para este periodo.', x, headingY + 9);
      return;
    }

    const maxValue = Math.max(1, ...data.map((row) => row.value));
    data.forEach((row, index) => {
      const y = headingY + 8 + index * 8;
      const label = row.label.length > 23 ? `${row.label.slice(0, 22)}…` : row.label;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...brand.brown);
      doc.text(label, x, y);
      doc.setFont('helvetica', 'bold');
      doc.text(row.displayValue ?? String(row.value), x + width, y, { align: 'right' });
      doc.setFillColor(...brand.border);
      doc.roundedRect(x, y + 1.7, width, 2, 1, 1, 'F');
      doc.setFillColor(...(index === 0 ? brand.red : brand.gold));
      doc.roundedRect(x, y + 1.7, Math.max(1, width * row.value / maxValue), 2, 1, 1, 'F');
    });
  };

  const metrics = computeReportMetrics(report);
  const paymentBreakdown = buildPaymentBreakdown(report);

  doc.setFillColor(...brand.cream);
  doc.roundedRect(margin, 34, 86, 19, 3, 3, 'F');
  doc.roundedRect(105, 34, 86, 19, 3, 3, 'F');
  doc.roundedRect(196, 34, 87, 19, 3, 3, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...brand.muted);
  doc.text('INGRESOS REGISTRADOS', margin + 5, 41);
  doc.text('VENTAS COMPLETADAS', 110, 41);
  doc.text('TICKET PROMEDIO', 201, 41);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...brand.red);
  doc.text(currency(report.ingresos_totales), margin + 5, 49);
  doc.setTextColor(...brand.brown);
  doc.text(`${report.cantidad_ventas} (${metrics.totalUnidades} uds)`, 110, 49);
  doc.text(currency(metrics.ticketPromedio), 201, 49);

  const chartWidth = 128;
  drawChart(
    'Métodos de pago',
    paymentBreakdown.map((row) => ({
      label: row.metodo,
      value: row.monto,
      displayValue: `${currency(row.monto)} (${row.porcentaje}%)`,
    })),
    margin,
    chartWidth,
    4,
  );
  drawChart(
    'Productos más vendidos',
    report.productos.map((row) => ({
      label: row.producto,
      value: Number(row.cantidad),
      displayValue: `${row.cantidad} uds · ${currency(row.ingresos)}`,
    })),
    155,
    chartWidth,
    5,
  );

  const commonTableStyles = {
    theme: 'grid' as const,
    styles: { font: 'helvetica', fontSize: 7, cellPadding: 2, overflow: 'linebreak' as const, textColor: brand.brown, lineColor: brand.border, lineWidth: 0.15 },
    headStyles: { fillColor: brand.brown, textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' as const },
    alternateRowStyles: { fillColor: brand.cream },
    margin: { left: margin, right: margin, top: 31, bottom: 16 },
    rowPageBreak: 'avoid' as const,
  };

  sectionTitle('Detalle de ventas', 109);
  autoTable(doc, {
    ...commonTableStyles,
    startY: 112,
    head: [['Comprobante', 'Fecha y hora', 'Método', 'Detalle de productos', 'Estado', 'Total']],
    body: report.ventas.length ? report.ventas.map((sale) => [
      sale.numero_comprobante,
      dateTime(sale.fecha_venta),
      sale.metodo_pago,
      (sale.detalles || []).map((detail) => `${detail.cantidad} x ${detail.producto?.nombre || detail.nombre_producto || `Producto ${detail.id_producto}`}`).join('\n'),
      sale.estado_venta,
      currency(sale.total),
    ]) : [['—', '—', '—', 'No se registraron ventas en este rango.', '—', '—']],
    columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 30 }, 2: { cellWidth: 24 }, 3: { cellWidth: 'auto' }, 4: { cellWidth: 23 }, 5: { cellWidth: 25, halign: 'right' } },
  });

  const nextSection = (title: string) => {
    let y = (tableDoc.lastAutoTable?.finalY ?? 112) + 9;
    if (y > pageHeight - 25) {
      doc.addPage();
      y = 38;
    }
    sectionTitle(title, y);
    return y + 3;
  };

  autoTable(doc, {
    ...commonTableStyles,
    startY: nextSection('Resumen por producto'),
    head: [['Producto', 'Cantidad vendida', 'Ingresos']],
    body: report.productos.length
      ? report.productos.map((row) => [row.producto, String(row.cantidad), currency(row.ingresos)])
      : [['—', '0', 'Bs 0.00']],
    columnStyles: { 1: { halign: 'right', cellWidth: 42 }, 2: { halign: 'right', cellWidth: 42 } },
  });

  autoTable(doc, {
    ...commonTableStyles,
    startY: nextSection('Sesiones de caja recientes'),
    head: [['Apertura', 'Cierre', 'Responsable', 'Estado', 'Efectivo esperado', 'Contado', 'Diferencia']],
    body: cashHistory.length ? cashHistory.map((shift) => [
      dateTime(shift.fecha_apertura),
      dateTime(shift.fecha_cierre),
      shift.usuario_apertura?.nombre_completo || shift.usuario_apertura?.correo || '—',
      shift.estado,
      currency(shift.monto_esperado ?? 0),
      shift.monto_contado == null ? '—' : currency(shift.monto_contado),
      shift.diferencia == null ? '—' : currency(shift.diferencia),
    ]) : [['—', '—', '—', 'Sin sesiones de caja.', '—', '—', '—']],
    columnStyles: { 0: { cellWidth: 32 }, 1: { cellWidth: 32 }, 2: { cellWidth: 45 }, 3: { cellWidth: 22 }, 4: { cellWidth: 36, halign: 'right' }, 5: { cellWidth: 30, halign: 'right' }, 6: { cellWidth: 30, halign: 'right' } },
  });

  const generatedAt = dateTime(new Date());
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFillColor(...brand.brown);
    doc.rect(0, 0, pageWidth, 27, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('BROASTER EXPRESS', margin, 11);
    doc.setFontSize(9);
    doc.text('Reporte de ventas y caja', margin, 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Periodo: ${desde} al ${hasta}   |   Generado: ${generatedAt}`, pageWidth - margin, 18, { align: 'right' });
    doc.setDrawColor(...brand.border);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);
    doc.setTextColor(...brand.muted);
    doc.setFontSize(7);
    doc.text(`Documento generado desde el sistema Broaster Express  |  Página ${page} de ${totalPages}`, margin, pageHeight - 6);
  }

  doc.save(`reporte-ventas-${desde}-${hasta}.pdf`);
}
