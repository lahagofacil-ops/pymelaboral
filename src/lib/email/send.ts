import { Resend } from "resend";

let _resend: Resend | null = null;

function getResend(): Resend {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

interface EmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function enviarEmail({ to, subject, html }: EmailParams): Promise<boolean> {
  try {
    const from = process.env.EMAIL_FROM || "PymeLaboral <onboarding@resend.dev>";

    const { error } = await getResend().emails.send({
      from,
      to,
      subject,
      html,
    });

    if (error) {
      console.error("Error enviando email:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error enviando email:", error);
    return false;
  }
}
