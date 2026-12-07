import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendPasswordResetEmail({ to, displayName, resetLink }) {
  const { error } = await resend.emails.send({
    from: "Afro Stocks <noreply@mail.afro.co.tz>",
    to,
    subject: "Reset your Afro Stocks password",
    html: `
      <p>Hi ${displayName},</p>
      <p>Someone requested a password reset for your Afro Stocks admin account. Click the link below to set a new password:</p>
      <p><a href="${resetLink}">Reset your password</a></p>
      <p>This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
    `,
  });
  if (error) {
    console.error("sendPasswordResetEmail failed:", error);
  }
}
