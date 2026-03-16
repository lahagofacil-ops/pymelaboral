import jsPDF from "jspdf";
import { formatRut } from "@/lib/utils/format";

interface PayrollPDFData {
  empresa: {
    razonSocial: string;
    rut: string;
    direccion?: string | null;
    comuna?: string | null;
  };
  trabajador: {
    nombre: string;
    apellidoPaterno: string;
    apellidoMaterno?: string | null;
    rut: string;
    afp: string;
    salud: string;
  };
  periodo: string;
  sueldoBase: number;
  gratificacion: number;
  horasExtra: number;
  bonos: number;
  otrosHaberes: number;
  totalHaberes: number;
  afp: number;
  comisionAfp: number;
  salud: number;
  cesantiaTrab: number;
  impuestoRenta: number;
  otrosDescuentos: number;
  totalDescuentos: number;
  liquido: number;
  sis: number;
  cesantiaEmp: number;
  mutual: number;
  aporteReforma: number;
  totalCostoEmp: number;
  detalleCalculo?: {
    tasaAfp?: number;
    tasaComision?: number;
    tasaSalud?: number;
    tasaCesantiaTrab?: number;
    tasaCesantiaEmp?: number;
    tasaSis?: number;
    tasaMutual?: number;
    tasaReforma?: number;
  };
}

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

function fmtCLP(n: number): string {
  return "$" + Math.round(n).toLocaleString("es-CL");
}

function fmtPct(n: number): string {
  return (n * 100).toFixed(2).replace(".", ",") + "%";
}

function periodoTexto(periodo: string): string {
  const [y, m] = periodo.split("-");
  return `${MESES[parseInt(m) - 1]} ${y}`;
}

export function generarPDFLiquidacion(data: PayrollPDFData): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "letter" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentW = pageW - margin * 2;
  let y = 20;

  const nombreTrabajador = `${data.trabajador.nombre} ${data.trabajador.apellidoPaterno} ${data.trabajador.apellidoMaterno || ""}`.trim();
  const det = data.detalleCalculo || {};

  // Header
  doc.setFillColor(31, 78, 121); // #1F4E79
  doc.rect(margin, y, contentW, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("LIQUIDACIÓN DE SUELDO", pageW / 2, y + 9, { align: "center" });
  y += 20;

  // Empresa info
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Empresa:", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.empresa.razonSocial, margin + 22, y);
  doc.setFont("helvetica", "bold");
  doc.text("RUT Empresa:", pageW / 2, y);
  doc.setFont("helvetica", "normal");
  doc.text(formatRut(data.empresa.rut), pageW / 2 + 30, y);
  y += 5;

  if (data.empresa.direccion) {
    doc.setFont("helvetica", "bold");
    doc.text("Dirección:", margin, y);
    doc.setFont("helvetica", "normal");
    doc.text(
      `${data.empresa.direccion}${data.empresa.comuna ? ", " + data.empresa.comuna : ""}`,
      margin + 22,
      y
    );
    y += 5;
  }

  // Separator
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageW - margin, y);
  y += 5;

  // Trabajador info
  doc.setFont("helvetica", "bold");
  doc.text("Trabajador:", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(nombreTrabajador, margin + 25, y);
  doc.setFont("helvetica", "bold");
  doc.text("RUT:", pageW / 2, y);
  doc.setFont("helvetica", "normal");
  doc.text(formatRut(data.trabajador.rut), pageW / 2 + 12, y);
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.text("Período:", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(periodoTexto(data.periodo), margin + 22, y);
  doc.setFont("helvetica", "bold");
  doc.text("AFP:", pageW / 2, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.trabajador.afp, pageW / 2 + 12, y);
  doc.setFont("helvetica", "bold");
  doc.text("Salud:", pageW / 2 + 50, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.trabajador.salud, pageW / 2 + 65, y);
  y += 8;

  // Helper for section headers
  const sectionHeader = (title: string) => {
    doc.setFillColor(240, 240, 240);
    doc.rect(margin, y - 4, contentW, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(31, 78, 121);
    doc.text(title, margin + 3, y);
    doc.setTextColor(0, 0, 0);
    y += 6;
  };

  // Helper for row
  const row = (label: string, amount: number, pct?: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(9);
    doc.text(label, margin + 5, y);
    if (pct) {
      doc.setTextColor(120, 120, 120);
      doc.text(pct, margin + 90, y);
      doc.setTextColor(0, 0, 0);
    }
    doc.text(fmtCLP(amount), pageW - margin - 5, y, { align: "right" });
    y += 5;
  };

  // HABERES
  sectionHeader("HABERES");
  row("Sueldo base", data.sueldoBase);
  if (data.gratificacion > 0) row("Gratificación legal (Art.50)", data.gratificacion);
  if (data.horasExtra > 0) row("Horas extraordinarias", data.horasExtra);
  if (data.bonos > 0) row("Bonos", data.bonos);
  if (data.otrosHaberes > 0) row("Otros haberes", data.otrosHaberes);
  doc.setDrawColor(31, 78, 121);
  doc.line(margin, y - 1, pageW - margin, y - 1);
  row("TOTAL HABERES", data.totalHaberes, undefined, true);
  y += 3;

  // DESCUENTOS
  sectionHeader("DESCUENTOS");
  row("AFP " + data.trabajador.afp, -data.afp, det.tasaAfp ? fmtPct(det.tasaAfp) : undefined);
  row("Comisión AFP", -data.comisionAfp, det.tasaComision ? fmtPct(det.tasaComision) : undefined);
  row("Salud " + data.trabajador.salud, -data.salud, det.tasaSalud ? fmtPct(det.tasaSalud) : undefined);
  if (data.cesantiaTrab > 0)
    row("Seguro Cesantía", -data.cesantiaTrab, det.tasaCesantiaTrab ? fmtPct(det.tasaCesantiaTrab) : undefined);
  row("Impuesto Único 2da Cat.", -data.impuestoRenta);
  if (data.otrosDescuentos > 0) row("Otros descuentos", -data.otrosDescuentos);
  doc.setDrawColor(31, 78, 121);
  doc.line(margin, y - 1, pageW - margin, y - 1);
  row("TOTAL DESCUENTOS", -data.totalDescuentos, undefined, true);
  y += 5;

  // LÍQUIDO
  doc.setFillColor(15, 110, 86); // #0F6E56
  doc.rect(margin, y - 4, contentW, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("SUELDO LÍQUIDO", margin + 5, y + 1);
  doc.text(fmtCLP(data.liquido), pageW - margin - 5, y + 1, { align: "right" });
  doc.setTextColor(0, 0, 0);
  y += 14;

  // APORTE EMPLEADOR
  sectionHeader("APORTE EMPLEADOR (no descuenta del sueldo)");
  row("Seguro Invalidez (SIS)", data.sis, det.tasaSis ? fmtPct(det.tasaSis) : undefined);
  row("Seguro Cesantía Empleador", data.cesantiaEmp, det.tasaCesantiaEmp ? fmtPct(det.tasaCesantiaEmp) : undefined);
  row("Mutual", data.mutual, det.tasaMutual ? fmtPct(det.tasaMutual) : undefined);
  if (data.aporteReforma > 0)
    row("Aporte Reforma Pensiones", data.aporteReforma, det.tasaReforma ? fmtPct(det.tasaReforma) : undefined);
  doc.setDrawColor(31, 78, 121);
  doc.line(margin, y - 1, pageW - margin, y - 1);
  row("TOTAL APORTE EMPLEADOR", data.totalCostoEmp, undefined, true);
  y += 3;

  // COSTO TOTAL
  doc.setFillColor(31, 78, 121);
  doc.rect(margin, y - 4, contentW, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("COSTO TOTAL EMPRESA", margin + 5, y + 1);
  doc.text(fmtCLP(data.totalHaberes + data.totalCostoEmp), pageW - margin - 5, y + 1, {
    align: "right",
  });
  doc.setTextColor(0, 0, 0);
  y += 20;

  // Firmas
  doc.setDrawColor(0, 0, 0);
  doc.setFontSize(8);
  const firmaY = y + 15;
  doc.line(margin + 10, firmaY, margin + 70, firmaY);
  doc.text("Firma Empleador", margin + 25, firmaY + 4);
  doc.line(pageW - margin - 70, firmaY, pageW - margin - 10, firmaY);
  doc.text("Firma Trabajador", pageW - margin - 55, firmaY + 4);

  // Footer
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text(
    "Generado por PymeLaboral — pymelaboral.cl",
    pageW / 2,
    doc.internal.pageSize.getHeight() - 10,
    { align: "center" }
  );

  return doc;
}
