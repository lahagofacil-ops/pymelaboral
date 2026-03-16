interface Alerta {
  title: string;
  description: string;
  level: string;
}

export function generarMensajeProactivo(
  nombreUsuario: string,
  alertas: Alerta[]
): string | null {
  if (alertas.length === 0) return null;

  const urgentes = alertas.filter((a) => a.level === "urgente");
  const importantes = alertas.filter((a) => a.level === "importante");

  const partes: string[] = [];

  const nombre = nombreUsuario.split(" ")[0];
  partes.push(`Hola ${nombre}. `);

  if (urgentes.length > 0) {
    partes.push(
      `⚠️ Tienes **${urgentes.length} asunto${urgentes.length > 1 ? "s" : ""} urgente${urgentes.length > 1 ? "s" : ""}**:\n`
    );
    for (const a of urgentes) {
      partes.push(`• ${a.title}\n`);
    }
  }

  if (importantes.length > 0) {
    if (urgentes.length > 0) {
      partes.push(
        `\nAdemás, ${importantes.length} pendiente${importantes.length > 1 ? "s" : ""} importante${importantes.length > 1 ? "s" : ""}:\n`
      );
    } else {
      partes.push(
        `Tienes **${importantes.length} pendiente${importantes.length > 1 ? "s" : ""}**:\n`
      );
    }
    for (const a of importantes) {
      partes.push(`• ${a.title}\n`);
    }
  }

  partes.push("\n¿Necesitas ayuda con alguno de estos temas?");

  return partes.join("");
}
