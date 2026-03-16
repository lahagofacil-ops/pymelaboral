/**
 * Generación del RIOHS (Reglamento Interno de Orden, Higiene y Seguridad).
 * Obligatorio para empresas con 10+ trabajadores (Art. 153 CT).
 */

import { jsPDF } from "jspdf";

export interface RIOHSInput {
  empresa: {
    razonSocial: string;
    rut: string;
    giro: string;
    direccion: string;
    comuna: string;
    region: string;
    representante: string;
    representanteRut: string;
    mutualidad: string;
  };
  config: {
    jornadaHoras: number;
    distribucionDias: number;
    sistemaGratificacion: string;
  };
  canalDenunciaUrl: string;
  totalTrabajadores: number;
}

export function generarPDFRIOHS(input: RIOHSInput): jsPDF {
  const doc = new jsPDF();
  const { empresa, config } = input;
  const marginLeft = 20;
  const pageWidth = 170;
  let y = 20;

  const addPage = () => { doc.addPage(); y = 20; };

  const addTitle = (text: string) => {
    if (y > 250) addPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(31, 78, 121);
    doc.text(text, marginLeft, y);
    y += 8;
    doc.setTextColor(0, 0, 0);
  };

  const addSubtitle = (text: string) => {
    if (y > 260) addPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(text, marginLeft, y);
    y += 6;
  };

  const addParagraph = (text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(text, pageWidth);
    if (y + lines.length * 4.5 > 278) addPage();
    doc.text(lines, marginLeft, y);
    y += lines.length * 4.5 + 3;
  };

  const addItem = (text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(text, pageWidth - 5);
    if (y + lines.length * 4.5 > 278) addPage();
    doc.text(lines, marginLeft + 5, y);
    y += lines.length * 4.5 + 1;
  };

  const diasDistribucion = config.distribucionDias === 6 ? "lunes a sábado" : "lunes a viernes";

  // ===== PORTADA =====
  doc.setFillColor(31, 78, 121);
  doc.rect(0, 0, 210, 40, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("REGLAMENTO INTERNO", 105, 15, { align: "center" });
  doc.setFontSize(14);
  doc.text("DE ORDEN, HIGIENE Y SEGURIDAD", 105, 24, { align: "center" });
  doc.setFontSize(10);
  doc.text("(RIOHS)", 105, 32, { align: "center" });

  doc.setTextColor(0, 0, 0);
  y = 55;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(empresa.razonSocial, 105, y, { align: "center" });
  y += 7;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`RUT: ${empresa.rut}`, 105, y, { align: "center" });
  y += 5;
  doc.text(`${empresa.direccion}, ${empresa.comuna}`, 105, y, { align: "center" });
  y += 5;
  doc.text(`Región ${empresa.region}`, 105, y, { align: "center" });
  y += 15;

  doc.setFontSize(9);
  doc.text(`Fecha de elaboración: ${new Date().toLocaleDateString("es-CL")}`, 105, y, { align: "center" });
  y += 5;
  doc.text(`Representante Legal: ${empresa.representante}`, 105, y, { align: "center" });

  // ===== TÍTULO I =====
  addPage();
  addTitle("TÍTULO I: DISPOSICIONES GENERALES");

  addSubtitle("Artículo 1. Ámbito de aplicación");
  addParagraph(`El presente Reglamento Interno de Orden, Higiene y Seguridad regula las condiciones, requisitos, derechos, obligaciones y prohibiciones a que deben sujetarse todos los trabajadores de ${empresa.razonSocial}, en relación con sus labores, permanencia y vida en las dependencias de la empresa.`);

  addSubtitle("Artículo 2. Marco legal");
  addParagraph("Este reglamento se dicta en cumplimiento de lo establecido en el Título III del Libro I del Código del Trabajo (artículos 153 al 157), la Ley 16.744 sobre Accidentes del Trabajo y Enfermedades Profesionales, el D.S. N° 40 que aprueba el Reglamento sobre Prevención de Riesgos Profesionales, el D.S. N° 594 sobre Condiciones Sanitarias y Ambientales Básicas en los Lugares de Trabajo, y la Ley 21.643 (Ley Karin) sobre prevención del acoso y violencia en el trabajo.");

  addSubtitle("Artículo 3. Obligatoriedad");
  addParagraph("El presente reglamento será obligatorio para todos los trabajadores de la empresa, desde el momento de su contratación. Se entregará un ejemplar a cada trabajador, dejando constancia escrita de su recepción.");

  // ===== TÍTULO II =====
  addTitle("TÍTULO II: DEL CONTRATO DE TRABAJO");

  addSubtitle("Artículo 4. Condiciones de ingreso");
  addParagraph("Todo trabajador que ingrese a la empresa deberá presentar los siguientes documentos:");
  addItem("a) Cédula de identidad vigente.");
  addItem("b) Certificado de afiliación a AFP y sistema de salud.");
  addItem("c) Certificado de estudios cuando el cargo lo requiera.");
  addItem("d) Certificado de antecedentes al día, cuando sea requerido.");
  addItem("e) Finiquito del empleador anterior, si corresponde.");

  addSubtitle("Artículo 5. Escrituración del contrato");
  addParagraph("El contrato de trabajo se escriturará dentro de los 15 días siguientes a la incorporación del trabajador, o dentro de 5 días si se trata de un contrato por obra, trabajo determinado o de duración inferior a 30 días. El contrato se firmará en dos ejemplares, quedando uno en poder de cada parte.");

  // ===== TÍTULO III =====
  addTitle("TÍTULO III: DE LA JORNADA DE TRABAJO");

  addSubtitle("Artículo 6. Jornada ordinaria");
  addParagraph(`La jornada ordinaria de trabajo será de ${config.jornadaHoras} horas semanales, distribuidas de ${diasDistribucion}. La jornada diaria no podrá exceder de 10 horas.`);

  addSubtitle("Artículo 7. Descanso para colación");
  addParagraph("Los trabajadores gozarán de un descanso de 30 minutos para colación, el cual no se considerará como trabajado para computar la duración de la jornada diaria.");

  addSubtitle("Artículo 8. Horas extraordinarias");
  addParagraph("Se considerarán horas extraordinarias las que excedan la jornada ordinaria, con un máximo de 2 horas diarias. Se pagarán con un recargo del 50% sobre el sueldo convenido para la jornada ordinaria. Solo podrán pactarse para atender necesidades o situaciones temporales de la empresa.");

  addSubtitle("Artículo 9. Control de asistencia");
  addParagraph("La empresa llevará un registro de control de asistencia para todos sus trabajadores, en el cual se dejará constancia de las horas de entrada y salida. El trabajador está obligado a registrar personalmente su asistencia.");

  // ===== TÍTULO IV =====
  addTitle("TÍTULO IV: DE LAS REMUNERACIONES");

  addSubtitle("Artículo 10. Forma y período de pago");
  addParagraph("Las remuneraciones se pagarán en moneda de curso legal, mediante transferencia electrónica, los últimos días hábiles de cada mes. Junto con el pago, se entregará al trabajador la liquidación de sueldo correspondiente.");

  addSubtitle("Artículo 11. Descuentos legales");
  addParagraph("De las remuneraciones se descontarán las cotizaciones de seguridad social: AFP (10% + comisión), salud (7% FONASA o plan de Isapre), seguro de cesantía y, cuando corresponda, impuesto único de segunda categoría.");

  addSubtitle("Artículo 12. Gratificación legal");
  if (config.sistemaGratificacion === "ART50") {
    addParagraph("La empresa pagará gratificación legal conforme al Artículo 50 del Código del Trabajo, equivalente al 25% de la remuneración mensual del trabajador, con un tope de 4,75 ingresos mínimos mensuales al año.");
  } else {
    addParagraph("La empresa pagará gratificación legal conforme al Artículo 47 del Código del Trabajo, distribuyendo el 30% de las utilidades líquidas entre todos los trabajadores con derecho.");
  }

  // ===== TÍTULO V =====
  addTitle("TÍTULO V: DE LOS FERIADOS Y PERMISOS");

  addSubtitle("Artículo 13. Feriado anual");
  addParagraph("Los trabajadores con más de un año de servicio tendrán derecho a un feriado anual de 15 días hábiles, con remuneración íntegra. El feriado se concederá preferentemente en primavera o verano, según las necesidades del servicio.");

  addSubtitle("Artículo 14. Permisos legales");
  addParagraph("Los trabajadores tendrán derecho a los siguientes permisos con goce de remuneraciones:");
  addItem("a) 5 días por matrimonio o acuerdo de unión civil (Art. 207 bis CT).");
  addItem("b) 5 días por nacimiento de un hijo (Art. 195 CT).");
  addItem("c) 7 días por fallecimiento del cónyuge o de un hijo (Art. 66 CT).");
  addItem("d) 3 días por fallecimiento de padre o hermano (Art. 66 CT).");
  addItem("e) 1 día por mudanza (Art. 53 bis CT, una vez al año).");
  addItem("f) Medio día para examen preventivo de salud (Art. 66 bis CT).");

  // ===== TÍTULO VI =====
  addTitle("TÍTULO VI: DE LAS LICENCIAS MÉDICAS");

  addSubtitle("Artículo 15. Licencias médicas");
  addParagraph("El trabajador enfermo o imposibilitado para asistir al trabajo deberá dar aviso al empleador dentro de las 24 horas siguientes. La licencia médica deberá presentarse dentro del plazo de 2 días hábiles desde la fecha de emisión, para su tramitación ante la entidad de salud correspondiente.");

  // ===== TÍTULO VII =====
  addTitle("TÍTULO VII: OBLIGACIONES DE LOS TRABAJADORES");

  addSubtitle("Artículo 16. Obligaciones");
  addParagraph("Son obligaciones de todos los trabajadores:");
  addItem("a) Cumplir el contrato de trabajo y el presente reglamento interno.");
  addItem("b) Asistir puntualmente a sus labores y registrar su asistencia.");
  addItem("c) Desempeñar las labores convenidas con el debido cuidado y esmero.");
  addItem("d) Cuidar los bienes, herramientas, maquinarias e instalaciones de la empresa.");
  addItem("e) Mantener un trato respetuoso con jefaturas, compañeros de trabajo y público.");
  addItem("f) Informar inmediatamente cualquier enfermedad o accidente que sufra.");
  addItem("g) Usar los elementos de protección personal que la empresa proporcione.");
  addItem("h) Dar aviso oportuno de toda ausencia al trabajo, indicando la causa.");
  addItem("i) Colaborar en la mantención de las condiciones de higiene y seguridad.");
  addItem("j) Cumplir las medidas de prevención del acoso y violencia en el trabajo.");

  // ===== TÍTULO VIII =====
  addTitle("TÍTULO VIII: PROHIBICIONES DE LOS TRABAJADORES");

  addSubtitle("Artículo 17. Prohibiciones");
  addParagraph("Se prohíbe a los trabajadores:");
  addItem("a) Presentarse al trabajo bajo los efectos del alcohol o drogas.");
  addItem("b) Fumar en los recintos de la empresa, salvo en áreas autorizadas.");
  addItem("c) Utilizar equipos, herramientas o materiales de la empresa para fines ajenos al trabajo.");
  addItem("d) Revelar información confidencial de la empresa, sus clientes o trabajadores.");
  addItem("e) Faltar al trabajo sin justificación o sin aviso oportuno.");
  addItem("f) Portar armas de cualquier tipo dentro de las instalaciones.");
  addItem("g) Ejercer conductas de acoso sexual, laboral o violencia en el trabajo.");
  addItem("h) Ejecutar negociaciones dentro del giro del negocio que el empleador prohíba.");
  addItem("i) Dormir durante la jornada de trabajo.");

  // ===== TÍTULO IX =====
  addTitle("TÍTULO IX: SANCIONES");

  addSubtitle("Artículo 18. Tipos de sanciones");
  addParagraph("Las infracciones al presente reglamento serán sancionadas con:");
  addItem("a) Amonestación verbal, para faltas leves.");
  addItem("b) Amonestación escrita, para faltas reiteradas o de mayor gravedad.");
  addItem("c) Multa de hasta el 25% de la remuneración diaria del infractor.");

  addSubtitle("Artículo 19. Procedimiento");
  addParagraph("Toda sanción será notificada por escrito al trabajador, quien podrá reclamar ante la Inspección del Trabajo. Las multas serán destinadas a fondos de bienestar de los trabajadores.");

  // ===== TÍTULO X =====
  addTitle("TÍTULO X: PROCEDIMIENTO DE RECLAMOS (Art. 154 N°6)");

  addSubtitle("Artículo 20. Presentación de reclamos");
  addParagraph("Todo trabajador podrá presentar reclamos ante su jefe directo o ante la administración de la empresa, quien deberá dar respuesta por escrito dentro de un plazo de 10 días hábiles.");

  addSubtitle("Artículo 21. Derecho a recurrir");
  addParagraph("Sin perjuicio de lo anterior, el trabajador podrá recurrir en cualquier momento ante la Inspección del Trabajo correspondiente.");

  // ===== TÍTULO XI =====
  addTitle("TÍTULO XI: NORMAS DE HIGIENE Y SEGURIDAD");

  addSubtitle("Artículo 22. Condiciones sanitarias");
  addParagraph("La empresa mantendrá las condiciones sanitarias y ambientales necesarias para proteger la vida y la salud de los trabajadores, conforme al D.S. N° 594. Los lugares de trabajo contarán con agua potable, servicios higiénicos, iluminación y ventilación adecuadas.");

  addSubtitle("Artículo 23. Elementos de protección personal");
  addParagraph("La empresa proporcionará gratuitamente a los trabajadores los elementos de protección personal adecuados a los riesgos de cada puesto de trabajo. Su uso es obligatorio durante la jornada laboral.");

  addSubtitle("Artículo 24. Prevención de incendios");
  addParagraph("La empresa mantendrá extintores en cantidad suficiente y en buen estado. Los trabajadores serán capacitados en el uso de extintores y en la evacuación del lugar de trabajo.");

  addSubtitle("Artículo 25. Accidentes del trabajo");
  addParagraph(`Todo accidente del trabajo, por leve que sea, deberá ser informado de inmediato al empleador. La empresa derivará al trabajador accidentado a la mutualidad correspondiente (${empresa.mutualidad}) para su atención médica.`);

  addSubtitle("Artículo 26. Derecho a saber");
  addParagraph("La empresa informará oportuna y convenientemente a todos sus trabajadores acerca de los riesgos que entrañan sus labores, las medidas preventivas y los métodos de trabajo correctos, conforme al D.S. N° 40.");

  // ===== TÍTULO XII =====
  addTitle("TÍTULO XII: PROTOCOLO LEY KARIN (Ley 21.643)");

  addSubtitle("Artículo 27. Definiciones");
  addParagraph("Para efectos de este reglamento se entiende por:");
  addItem("a) Acoso sexual: requerimientos de carácter sexual no consentidos que amenacen o perjudiquen la situación laboral del afectado.");
  addItem("b) Acoso laboral: conducta de agresión u hostigamiento, por cualquier medio, que resulte en menoscabo, maltrato o humillación del trabajador.");
  addItem("c) Violencia en el trabajo: conducta ejercida por terceros ajenos a la relación laboral que afecte al trabajador durante la prestación de servicios.");

  addSubtitle("Artículo 28. Medidas de prevención");
  addParagraph("La empresa se compromete a:");
  addItem("a) Difundir este protocolo entre todos los trabajadores.");
  addItem("b) Realizar capacitaciones periódicas sobre prevención del acoso y la violencia.");
  addItem("c) Promover un ambiente laboral basado en el respeto mutuo.");
  addItem("d) Mantener un canal de denuncia confidencial y accesible.");
  addItem("e) Evaluar periódicamente los riesgos psicosociales.");

  addSubtitle("Artículo 29. Procedimiento de denuncia");
  addParagraph("Cualquier trabajador víctima o testigo de acoso o violencia podrá denunciar a través de:");
  addItem(`a) Canal de denuncia digital: ${input.canalDenunciaUrl}`);
  addItem("b) Directamente ante la Inspección del Trabajo.");
  addItem("c) Ante el empleador, de forma verbal o escrita.");
  addParagraph("La denuncia puede ser anónima. Se garantiza confidencialidad durante todo el proceso.");

  addSubtitle("Artículo 30. Investigación");
  addParagraph("Recibida la denuncia, se adoptarán medidas de resguardo inmediatas. La investigación deberá concluir en un plazo máximo de 30 días corridos. Las conclusiones serán remitidas a la Inspección del Trabajo.");

  addSubtitle("Artículo 31. Atención psicológica");
  addParagraph(`El trabajador afectado será derivado a ${empresa.mutualidad} para atención psicológica temprana, conforme a la Ley 21.643.`);

  // ===== TÍTULO XIII =====
  addTitle("TÍTULO XIII: IGUALDAD DE REMUNERACIONES (Ley 20.348)");

  addSubtitle("Artículo 32. Principio de igualdad");
  addParagraph("El empleador deberá dar cumplimiento al principio de igualdad de remuneraciones entre hombres y mujeres que presten un mismo trabajo, no siendo consideradas arbitrarias las diferencias objetivas basadas en capacidades, calificaciones, idoneidad, responsabilidad o productividad.");

  addSubtitle("Artículo 33. Procedimiento de reclamo");
  addParagraph("Cualquier trabajador que considere infringido el principio de igualdad de remuneraciones podrá presentar reclamo por escrito ante la administración de la empresa, la que deberá responder dentro de 30 días.");

  // ===== TÍTULO XIV =====
  if (input.totalTrabajadores >= 100) {
    addTitle("TÍTULO XIV: INCLUSIÓN LABORAL (Ley 21.015)");
    addSubtitle("Artículo 34. Cuota de inclusión");
    addParagraph("La empresa, al contar con 100 o más trabajadores, cumplirá con la obligación de contratar al menos un 1% de personas con discapacidad o beneficiarias de pensión de invalidez, conforme a la Ley 21.015.");
  }

  // ===== DISPOSICIONES FINALES =====
  addTitle("DISPOSICIONES FINALES");

  addSubtitle("Artículo 35. Vigencia");
  addParagraph("El presente reglamento entrará en vigencia 30 días después de la fecha de su notificación a los trabajadores. La empresa fijará ejemplares en al menos dos sitios visibles del lugar de trabajo.");

  addSubtitle("Artículo 36. Entrega");
  addParagraph("Se entregará un ejemplar del presente reglamento a cada trabajador, a los sindicatos si los hubiere, y al delegado del personal. Asimismo, se remitirá copia a la Dirección del Trabajo y al Ministerio de Salud.");

  addSubtitle("Artículo 37. Modificaciones");
  addParagraph("Cualquier modificación al presente reglamento será comunicada a los trabajadores con 30 días de anticipación.");

  // ===== FIRMA =====
  y += 10;
  if (y > 240) addPage();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`${empresa.comuna}, ${new Date().toLocaleDateString("es-CL")}`, marginLeft, y);
  y += 20;

  doc.line(marginLeft, y, marginLeft + 60, y);
  y += 5;
  doc.text(empresa.representante, marginLeft, y);
  y += 4;
  doc.text(`RUT: ${empresa.representanteRut}`, marginLeft, y);
  y += 4;
  doc.text("Representante Legal", marginLeft, y);
  y += 4;
  doc.text(empresa.razonSocial, marginLeft, y);

  // Watermark en cada página
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(128, 128, 128);
    doc.text("Generado por PymeLaboral", 105, 290, { align: "center" });
    doc.text(`Página ${i} de ${totalPages}`, 190, 290, { align: "right" });
  }

  return doc;
}
