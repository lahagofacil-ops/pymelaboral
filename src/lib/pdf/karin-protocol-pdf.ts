/**
 * Generación del PDF del protocolo Ley Karin.
 */

import { jsPDF } from "jspdf";

interface ProtocoloPDFInput {
  empresa: {
    razonSocial: string;
    rut: string;
    direccion?: string | null;
    comuna?: string | null;
  };
  canalDenunciaUrl: string;
}

export function generarPDFProtocoloKarin(input: ProtocoloPDFInput): jsPDF {
  const doc = new jsPDF();
  const { empresa, canalDenunciaUrl } = input;
  const marginLeft = 20;
  const pageWidth = 170;
  let y = 20;

  const addPage = () => {
    doc.addPage();
    y = 20;
  };

  const addTitle = (text: string) => {
    if (y > 250) addPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(31, 78, 121);
    doc.text(text, marginLeft, y);
    y += 8;
    doc.setTextColor(0, 0, 0);
  };

  const addParagraph = (text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(text, pageWidth);
    if (y + lines.length * 5 > 275) addPage();
    doc.text(lines, marginLeft, y);
    y += lines.length * 5 + 4;
  };

  // Header
  doc.setFillColor(31, 78, 121);
  doc.rect(0, 0, 210, 25, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("PROTOCOLO DE PREVENCIÓN", 105, 10, { align: "center" });
  doc.setFontSize(12);
  doc.text("Ley 21.643 — Ley Karin", 105, 18, { align: "center" });

  doc.setTextColor(0, 0, 0);
  y = 35;

  // Empresa info
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(empresa.razonSocial, marginLeft, y);
  doc.setFont("helvetica", "normal");
  y += 5;
  doc.text(`RUT: ${empresa.rut}`, marginLeft, y);
  y += 5;
  if (empresa.direccion) {
    doc.text(`${empresa.direccion}${empresa.comuna ? `, ${empresa.comuna}` : ""}`, marginLeft, y);
    y += 5;
  }
  doc.text(`Fecha: ${new Date().toLocaleDateString("es-CL")}`, marginLeft, y);
  y += 12;

  // Section 1
  addTitle("1. OBJETIVO");
  addParagraph("El presente protocolo tiene por objetivo establecer las medidas de prevención, procedimientos de denuncia e investigación del acoso sexual, acoso laboral y violencia en el trabajo, en cumplimiento de la Ley 21.643 (Ley Karin), que modifica el Código del Trabajo en materia de prevención, investigación y sanción del acoso laboral, sexual y violencia en el trabajo.");

  // Section 2
  addTitle("2. DEFINICIONES");
  addParagraph("a) Acoso Sexual: El que una persona realice en forma indebida, por cualquier medio, requerimientos de carácter sexual, no consentidos por quien los recibe y que amenacen o perjudiquen su situación laboral o sus oportunidades en el empleo.");
  addParagraph("b) Acoso Laboral: Toda conducta que constituya agresión u hostigamiento ejercida por el empleador o por uno o más trabajadores, en contra de otro u otros trabajadores, por cualquier medio, ya sea que se manifieste una sola vez o de manera reiterada, y que tenga como resultado para el o los afectados su menoscabo, maltrato o humillación, o bien que amenace o perjudique su situación laboral o sus oportunidades en el empleo.");
  addParagraph("c) Violencia en el Trabajo: Toda conducta ejercida por terceros ajenos a la relación laboral del trabajador y que afecte a éste durante la prestación de servicios, por cualquier medio, y que tenga como resultado para el o los afectados su menoscabo, maltrato, humillación o amenace o perjudique su situación laboral.");

  // Section 3
  addTitle("3. MEDIDAS DE PREVENCIÓN");
  addParagraph("La empresa se compromete a implementar las siguientes medidas preventivas:");
  addParagraph("a) Difundir este protocolo entre todos los trabajadores de la empresa.");
  addParagraph("b) Realizar capacitaciones periódicas sobre prevención del acoso y la violencia en el trabajo.");
  addParagraph("c) Promover un ambiente laboral basado en el respeto mutuo y la dignidad de las personas.");
  addParagraph("d) Habilitar y mantener un canal de denuncia confidencial y accesible para todos los trabajadores.");
  addParagraph("e) Evaluar periódicamente los riesgos psicosociales en el lugar de trabajo.");

  // Section 4
  addTitle("4. PROCEDIMIENTO DE DENUNCIA");
  addParagraph("Cualquier trabajador que sea víctima o testigo de conductas de acoso sexual, acoso laboral o violencia en el trabajo, puede realizar una denuncia a través de los siguientes canales:");
  addParagraph(`a) Canal de Denuncia Digital (confidencial): ${canalDenunciaUrl}`);
  addParagraph("b) Directamente ante la Inspección del Trabajo correspondiente.");
  addParagraph("c) Ante el empleador o su representante, de forma verbal o escrita.");
  addParagraph("La denuncia puede ser realizada de forma anónima. En caso de identificarse, se garantiza la confidencialidad del denunciante durante todo el proceso.");

  // Section 5
  addTitle("5. MEDIDAS DE RESGUARDO");
  addParagraph("Recibida la denuncia, el empleador adoptará de inmediato las medidas de resguardo necesarias respecto de los involucrados, tales como:");
  addParagraph("a) Separación de los espacios físicos de los involucrados.");
  addParagraph("b) Redistribución del tiempo de jornada.");
  addParagraph("c) Derivación del trabajador afectado al organismo administrador del seguro de accidentes del trabajo (mutualidad) para atención psicológica.");
  addParagraph("d) Cualquier otra medida que garantice la protección del denunciante.");

  // Section 6
  addTitle("6. PROCEDIMIENTO DE INVESTIGACIÓN");
  addParagraph("a) El empleador dispondrá la realización de una investigación interna o derivará la denuncia a la Inspección del Trabajo.");
  addParagraph("b) La investigación deberá concluirse en un plazo máximo de 30 días corridos desde la recepción de la denuncia.");
  addParagraph("c) Las conclusiones de la investigación serán puestas en conocimiento del empleador, del denunciante y del denunciado.");
  addParagraph("d) Si la denuncia fue investigada internamente, las conclusiones deberán ser remitidas a la Inspección del Trabajo.");

  // Section 7
  addTitle("7. SANCIONES");
  addParagraph("Si se comprueban los hechos denunciados, el empleador aplicará las sanciones correspondientes, que podrán incluir:");
  addParagraph("a) Amonestación verbal o escrita.");
  addParagraph("b) Multa conforme al Reglamento Interno.");
  addParagraph("c) Término del contrato de trabajo por las causales establecidas en el artículo 160 del Código del Trabajo.");

  // Section 8
  addTitle("8. DERECHOS DEL DENUNCIANTE");
  addParagraph("a) Derecho a la confidencialidad durante todo el proceso.");
  addParagraph("b) Derecho a no sufrir represalias por haber realizado la denuncia.");
  addParagraph("c) Derecho a ser informado del resultado de la investigación.");
  addParagraph("d) Derecho a atención psicológica a través de la mutualidad de la empresa.");
  addParagraph("e) Derecho a recurrir a la Inspección del Trabajo en cualquier momento del proceso.");

  // Footer
  y += 10;
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  addParagraph("Este protocolo ha sido elaborado en cumplimiento de la Ley 21.643 que modifica el Código del Trabajo en materia de prevención, investigación y sanción del acoso laboral, sexual y violencia en el trabajo.");

  // Watermark
  doc.setFontSize(7);
  doc.text("Generado por PymeLaboral", 105, 290, { align: "center" });

  return doc;
}
