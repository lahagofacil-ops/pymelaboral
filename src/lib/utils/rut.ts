export function limpiarRut(rut: string): string {
  return rut.replace(/[^0-9kK]/g, "").toUpperCase();
}

export function formatearRut(rut: string): string {
  const clean = limpiarRut(rut);
  if (clean.length < 2) return clean;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);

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

export function validarRut(rut: string): boolean {
  const clean = limpiarRut(rut);
  if (clean.length < 2) return false;

  const body = clean.slice(0, -1);
  const dvProvided = clean.slice(-1);

  let sum = 0;
  let multiplier = 2;

  for (let i = body.length - 1; i >= 0; i--) {
    sum += parseInt(body[i], 10) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  let dvExpected: string;

  if (remainder === 11) {
    dvExpected = "0";
  } else if (remainder === 10) {
    dvExpected = "K";
  } else {
    dvExpected = remainder.toString();
  }

  return dvProvided === dvExpected;
}
