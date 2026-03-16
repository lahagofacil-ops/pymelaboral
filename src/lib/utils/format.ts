const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

/**
 * Formatea un número como moneda chilena: $1.234.567
 */
export function formatCLP(amount: number): string {
  return "$" + Math.round(amount).toLocaleString("es-CL");
}

/**
 * Formatea un número como porcentaje: 10,50%
 */
export function formatPorcentaje(valor: number, decimales: number = 2): string {
  return (valor * 100).toFixed(decimales).replace(".", ",") + "%";
}

/**
 * Formatea un RUT chileno con puntos y guión
 */
export function formatRut(rut: string): string {
  const clean = rut.replace(/[^0-9kK]/g, "");
  if (clean.length < 2) return clean;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1).toUpperCase();

  let formatted = "";
  let count = 0;
  for (let i = body.length - 1; i >= 0; i--) {
    formatted = body[i] + formatted;
    count++;
    if (count % 3 === 0 && i > 0) {
      formatted = "." + formatted;
    }
  }

  return formatted + "-" + dv;
}

/**
 * Formatea una fecha como DD/MM/YYYY
 */
export function formatDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formatea una fecha como DD/MM/YYYY (alias)
 */
export function formatFecha(fecha: Date | string): string {
  const d = new Date(fecha);
  return d.toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Formatea un período "2026-03" como "Marzo 2026"
 */
export function formatPeriodo(periodo: string): string {
  const [year, month] = periodo.split("-");
  const monthIndex = parseInt(month, 10) - 1;
  if (monthIndex < 0 || monthIndex > 11) return periodo;
  return `${MESES[monthIndex]} ${year}`;
}

/**
 * Parsea un monto ingresado por el usuario: "1.234.567" → 1234567
 */
export function parseCLP(texto: string): number {
  return parseInt(texto.replace(/[$.]/g, "").replace(",", ".")) || 0;
}

/**
 * Retorna el período actual en formato "YYYY-MM"
 */
export function periodoActual(): string {
  const now = new Date();
  return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
}

/**
 * Retorna el mes/año para un offset desde el actual
 * offset=0 → mes actual, offset=-1 → mes anterior, etc.
 */
export function periodoOffset(offset: number): string {
  const now = new Date();
  now.setMonth(now.getMonth() + offset);
  return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
}
