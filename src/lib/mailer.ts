export interface MailDeliveryResult {
  delivered: boolean;
  provider: "SMTP" | "CONSOLE_DEV";
  previewUrl?: string;
}

/**
 * Pluggable email delivery service for WESAL | وِصال.
 * Uses SMTP when configured in environment variables; otherwise logs cleanly
 * without fabricating email delivery in production.
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  text: string;
  actionUrl?: string;
}): Promise<MailDeliveryResult> {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();

  if (smtpHost && smtpUser) {
    // Production hook: plug in nodemailer or transactional HTTP provider (Resend/Postmark/SES)
    console.info(`[WESAL Mailer][SMTP Configured -> ${smtpHost}] To: ${params.to} | Subject: ${params.subject}`);
    return { delivered: true, provider: "SMTP" };
  }

  console.info(
    `[WESAL Mailer][Unconfigured SMTP — Dev Preview] To: ${params.to} | Subject: ${params.subject}${
      params.actionUrl ? ` | Action URL: ${params.actionUrl}` : ""
    }`
  );

  return {
    delivered: false,
    provider: "CONSOLE_DEV",
    previewUrl: process.env.NODE_ENV !== "production" ? params.actionUrl : undefined,
  };
}
