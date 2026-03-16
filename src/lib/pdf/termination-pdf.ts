/**
 * Generación de PDFs de finiquito y carta de despido.
 */

import { jsPDF } from "jspdf";
import { DESCRIPCIONES_CAUSALES, type CausalTermino, type ResultadoFiniquito } from "@/lib/legal-engine/termination";

interface FiniquitoPDFInput {
  empresa: { razonSocial: string; rut: string };
  trabajador: { nombre: string; rut: string };
  resultado: ResultadoFiniquito;
  causal: CausalTermino;
}

function formatCLP(amount: number): string {
  return "$" + Math.round(amount).toLocaleString("es-CL");
}

function formatFecha(fecha: Date | string): string {
  const d = new Date(fecha);
  return d.toLocaleDateString("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function generarPDFFiniquito(input: FiniquitoPDFInput): jsPDF {
  const doc = new jsPDF();
  const { empresa, trabajador, resultado, causal } = input;
  const causalInfo = DESCRIPCIONES_CAUSALES[causal];

  let y = 20;
  const marginLeft = 20;
  const pageWidth = 170;

  // Header
  doc.setFillColor(31, 78, 121);
  doc.rect(0, 0, 210, 15, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("FINIQUITO DE TRABAJO", 105, 10, { align: "center" });

  // Reset
  doc.setTextColor(0, 0, 0);
  y = 30;

  // Intro
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const intro = `En Santiago, a ${formatFecha(new Date())}, entre ${empresa.razonSocial}, RUT ${empresa.rut}, y don/a ${trabajador.nombre}, RUT ${trabajador.rut}, se deja constancia de lo siguiente:`;
  const introLines = doc.splitTextToSize(intro, pageWidth);
  doc.text(introLines, marginLeft, y);
  y += introLines.length * 5 + 8;

  // PRIMERO
  doc.setFont("helvetica", "bold");
  doc.text("PRIMERO:", marginLeft, y);
  doc.setFont("helvetica", "normal");
  y += 6;
  const primero = `Con fecha ${formatFecha(resultado.fechaTermino)} se puso término al contrato de trabajo que unía a las partes, por la causal contemplada en el ${causalInfo.articulo} del Código del Trabajo: ${causalInfo.descripcion}.`;
  const primeroLines = doc.splitTextToSize(primero, pageWidth);
  doc.text(primeroLines, marginLeft, y);
  y += primeroLines.length * 5 + 8;

  // SEGUNDO
  doc.setFont("helvetica", "bold");
  doc.text("SEGUNDO:", marginLeft, y);
  doc.setFont("helvetica", "normal");
  y += 6;
  doc.text("El empleador pagará al trabajador las siguientes prestaciones:", marginLeft, y);
  y += 10;

  // Table of amounts
  const items: [string, number][] = [];
  if (resultado.indemnizacionAnos > 0) {
    items.push([`Indemnización por años de servicio (${resultado.anosIndemnizados} años)`, resultado.indemnizacionAnos]);
  }
  if (resultado.indemnizacionAviso > 0) {
    items.push(["Indemnización sustitutiva aviso previo", resultado.indemnizacionAviso]);
  }
  items.push([`Vacaciones proporcionales (${resultado.diasVacacionesPendientes} días)`, resultado.vacacionesProporcionales]);
  items.push([`Remuneraciones pendientes (${resultado.diasPendientes} días)`, resultado.remuneracionesPendientes]);
  if (resultado.gratificacionProporcional > 0) {
    items.push(["Gratificación proporcional", resultado.gratificacionProporcional]);
  }

  for (const [label, amount] of items) {
    doc.text(label, marginLeft + 5, y);
    doc.text(formatCLP(amount), 180, y, { align: "right" });
    y += 6;
  }

  // Line
  doc.setLineWidth(0.5);
  doc.line(marginLeft, y, 190, y);
  y += 6;

  // Total
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL", marginLeft + 5, y);
  doc.text(formatCLP(resultado.total), 180, y, { align: "right" });
  y += 12;

  // TERCERO
  doc.setFontSize(10);
  doc.text("TERCERO:", marginLeft, y);
  doc.setFont("helvetica", "normal");
  y += 6;
  const tercero = "El trabajador declara que con el pago de las sumas señaladas, no tiene cargo ni cobro alguno que formular en contra del empleador, por concepto alguno derivado de la relación laboral.";
  const terceroLines = doc.splitTextToSize(tercero, pageWidth);
  doc.text(terceroLines, marginLeft, y);
  y += terceroLines.length * 5 + 8;

  // CUARTO
  doc.setFont("helvetica", "bold");
  doc.text("CUARTO:", marginLeft, y);
  doc.setFont("helvetica", "normal");
  y += 6;
  doc.text("Se deja constancia que las cotizaciones previsionales se encuentran pagadas.", marginLeft, y);
  y += 20;

  // Signatures
  doc.setLineWidth(0.3);
  doc.line(marginLeft, y, 85, y);
  doc.line(115, y, 190, y);
  y += 5;
  doc.setFontSize(9);
  doc.text("El Empleador", 52, y, { align: "center" });
  doc.text("El Trabajador", 152, y, { align: "center" });
  y += 12;

  // Footer note
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  const nota = "NOTA: Este finiquito debe ser ratificado ante un ministro de fe (Notario Público o Inspector del Trabajo) para tener plena validez legal.";
  const notaLines = doc.splitTextToSize(nota, pageWidth);
  doc.text(notaLines, marginLeft, y);

  // PymeLaboral footer
  doc.setFontSize(7);
  doc.text("Generado por PymeLaboral", 105, 290, { align: "center" });

  return doc;
}

export function generarPDFCartaDespido(input: {
  empresa: { razonSocial: string; rut: string };
  trabajador: { nombre: string; rut: string };
  causal: CausalTermino;
  fechaTermino: Date;
  hechos: string;
}): jsPDF {
  const doc = new jsPDF();
  const { empresa, trabajador, causal, fechaTermino, hechos } = input;
  const causalInfo = DESCRIPCIONES_CAUSALES[causal];

  let y = 20;
  const marginLeft = 20;
  const pageWidth = 170;

  // Header
  doc.setFillColor(31, 78, 121);
  doc.rect(0, 0, 210, 15, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("CARTA DE DESPIDO", 105, 10, { align: "center" });

  doc.setTextColor(0, 0, 0);
  y = 30;

  // Date and city
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Santiago, ${formatFecha(new Date())}`, marginLeft, y);
  y += 12;

  // Addressee
  doc.text(`Señor/a ${trabajador.nombre}`, marginLeft, y);
  y += 5;
  doc.text("Presente", marginLeft, y);
  y += 10;

  doc.text("De mi consideración:", marginLeft, y);
  y += 8;

  // Body
  const body1 = `Por medio de la presente comunico a usted que ${empresa.razonSocial} ha decidido poner término a su contrato de trabajo a contar del ${formatFecha(fechaTermino)}, fundado en la causal contemplada en el ${causalInfo.articulo} del Código del Trabajo, esto es, ${causalInfo.descripcion.toLowerCase()}.`;
  const body1Lines = doc.splitTextToSize(body1, pageWidth);
  doc.text(body1Lines, marginLeft, y);
  y += body1Lines.length * 5 + 8;

  doc.text("Los hechos que fundamentan esta decisión son los siguientes:", marginLeft, y);
  y += 8;

  const hechosLines = doc.splitTextToSize(hechos || "[Describir hechos]", pageWidth);
  doc.text(hechosLines, marginLeft, y);
  y += hechosLines.length * 5 + 8;

  const body2 = "Se pone a su disposición el finiquito correspondiente y los montos que por ley le corresponden.";
  doc.text(doc.splitTextToSize(body2, pageWidth), marginLeft, y);
  y += 12;

  doc.text("Atentamente,", marginLeft, y);
  y += 20;

  // Signature
  doc.setLineWidth(0.3);
  doc.line(marginLeft, y, 100, y);
  y += 5;
  doc.setFontSize(9);
  doc.text(empresa.razonSocial, marginLeft, y);
  y += 5;
  doc.text(`RUT ${empresa.rut}`, marginLeft, y);
  y += 12;

  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text("c.c. Inspección del Trabajo", marginLeft, y);

  doc.setFontSize(7);
  doc.text("Generado por PymeLaboral", 105, 290, { align: "center" });

  return doc;
}
