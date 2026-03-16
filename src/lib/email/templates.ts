const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const BRAND_COLOR = "#1F4E79";

function baseLayout(content: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;">
    <tr>
      <td align="center" style="padding:24px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background-color:${BRAND_COLOR};padding:20px 24px;text-align:center;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="background-color:#ffffff;border-radius:6px;padding:4px 10px;font-size:14px;font-weight:bold;color:${BRAND_COLOR};">PL</td>
                  <td style="padding-left:10px;font-size:18px;font-weight:bold;color:#ffffff;">PymeLaboral</td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:24px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:16px 24px;border-top:1px solid #e5e7eb;text-align:center;">
              <p style="margin:0;font-size:12px;color:#9ca3af;">
                Este email fue enviado por PymeLaboral.<br>
                <a href="${APP_URL}" style="color:${BRAND_COLOR};">Ir a PymeLaboral</a> &bull;
                <a href="#" style="color:#9ca3af;">Desuscribirme</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function ctaButton(text: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto;">
    <tr>
      <td style="background-color:${BRAND_COLOR};border-radius:8px;padding:12px 28px;">
        <a href="${href}" style="color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;display:inline-block;">${text}</a>
      </td>
    </tr>
  </table>`;
}

interface AlertaEmail {
  title: string;
  description: string;
  level: string;
}

export function emailAlertaUrgente(
  empresa: string,
  alertas: AlertaEmail[]
): { subject: string; html: string } {
  const alertasHtml = alertas
    .map(
      (a) => `
    <tr>
      <td style="padding:12px;background-color:#fef2f2;border-left:4px solid #ef4444;border-radius:4px;margin-bottom:8px;">
        <p style="margin:0 0 4px 0;font-size:14px;font-weight:bold;color:#991b1b;">${a.title}</p>
        <p style="margin:0;font-size:13px;color:#7f1d1d;">${a.description}</p>
      </td>
    </tr>
    <tr><td style="height:8px;"></td></tr>`
    )
    .join("");

  const content = `
    <h2 style="margin:0 0 8px 0;font-size:20px;color:#991b1b;">⚠️ Alertas Urgentes</h2>
    <p style="margin:0 0 16px 0;font-size:14px;color:#6b7280;">Tienes ${alertas.length} alerta${alertas.length > 1 ? "s" : ""} que requiere${alertas.length > 1 ? "n" : ""} atención inmediata en <strong>${empresa}</strong>.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${alertasHtml}
    </table>
    ${ctaButton("Ver pendientes", `${APP_URL}/dashboard`)}
    <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">Resuelve estos pendientes lo antes posible para evitar multas.</p>`;

  return {
    subject: `⚠️ URGENTE: ${alertas.length} alerta${alertas.length > 1 ? "s" : ""} en ${empresa}`,
    html: baseLayout(content),
  };
}

export function emailResumenBisemanal(
  empresa: string,
  stats: { trabajadores: number; pendientes: number },
  alertas: AlertaEmail[]
): { subject: string; html: string } {
  const urgentes = alertas.filter((a) => a.level === "urgente");
  const emoji = urgentes.length > 0 ? "🔴" : alertas.length > 0 ? "🟡" : "🟢";

  const alertasHtml = alertas
    .map(
      (a) => `
    <tr>
      <td style="padding:10px 12px;background-color:${a.level === "urgente" ? "#fef2f2" : "#fffbeb"};border-left:4px solid ${a.level === "urgente" ? "#ef4444" : "#f59e0b"};border-radius:4px;">
        <p style="margin:0;font-size:13px;color:#374151;"><strong>${a.title}</strong></p>
        <p style="margin:2px 0 0 0;font-size:12px;color:#6b7280;">${a.description}</p>
      </td>
    </tr>
    <tr><td style="height:6px;"></td></tr>`
    )
    .join("");

  const content = `
    <h2 style="margin:0 0 8px 0;font-size:20px;color:${BRAND_COLOR};">Resumen de tu empresa</h2>
    <p style="margin:0 0 16px 0;font-size:14px;color:#6b7280;">${empresa}</p>

    <!-- Stats -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
      <tr>
        <td width="50%" style="padding:12px;background-color:#f0f9ff;border-radius:8px;text-align:center;">
          <p style="margin:0;font-size:24px;font-weight:bold;color:${BRAND_COLOR};">${stats.trabajadores}</p>
          <p style="margin:4px 0 0 0;font-size:12px;color:#6b7280;">Trabajadores</p>
        </td>
        <td width="8"></td>
        <td width="50%" style="padding:12px;background-color:${stats.pendientes > 0 ? "#fef2f2" : "#f0fdf4"};border-radius:8px;text-align:center;">
          <p style="margin:0;font-size:24px;font-weight:bold;color:${stats.pendientes > 0 ? "#dc2626" : "#16a34a"};">${stats.pendientes}</p>
          <p style="margin:4px 0 0 0;font-size:12px;color:#6b7280;">Pendientes</p>
        </td>
      </tr>
    </table>

    ${alertas.length > 0 ? `
    <h3 style="margin:0 0 12px 0;font-size:16px;color:#374151;">Alertas activas</h3>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${alertasHtml}
    </table>` : '<p style="font-size:14px;color:#16a34a;">✅ No tienes alertas pendientes. ¡Buen trabajo!</p>'}

    ${ctaButton("Ir a PymeLaboral", `${APP_URL}/dashboard`)}`;

  return {
    subject: `${emoji} PymeLaboral: ${alertas.length} pendiente${alertas.length !== 1 ? "s" : ""} — ${empresa}`,
    html: baseLayout(content),
  };
}

export function emailRecordatorio(
  empresa: string,
  diasSinEntrar: number,
  pendientes: number
): { subject: string; html: string } {
  const content = `
    <h2 style="margin:0 0 8px 0;font-size:20px;color:${BRAND_COLOR};">Te extrañamos 👋</h2>
    <p style="margin:0 0 16px 0;font-size:14px;color:#6b7280;">
      Hace <strong>${diasSinEntrar} días</strong> que no entras a PymeLaboral.
      Tienes <strong>${pendientes} pendiente${pendientes !== 1 ? "s" : ""}</strong> que necesita${pendientes !== 1 ? "n" : ""} tu atención en <strong>${empresa}</strong>.
    </p>
    <p style="margin:0 0 8px 0;font-size:14px;color:#374151;">
      Mantener al día tu gestión laboral te ayuda a evitar multas y cumplir con la normativa vigente.
    </p>
    ${ctaButton("Ver pendientes", `${APP_URL}/dashboard`)}
    <p style="margin:0;font-size:12px;color:#9ca3af;text-align:center;">No dejes que se acumulen los pendientes.</p>`;

  return {
    subject: `📋 ${empresa}: ${pendientes} pendiente${pendientes !== 1 ? "s" : ""} te esperan`,
    html: baseLayout(content),
  };
}
