import crypto from 'node:crypto'
import nodemailer from 'nodemailer'

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
} = process.env

const port = Number(SMTP_PORT || 465)

export function isMailConfigured() {
  return Boolean(SMTP_USER && SMTP_PASS)
}

const transporter = isMailConfigured()
  ? nodemailer.createTransport({
      host: SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null

export function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function generateResetToken() {
  return crypto.randomBytes(32).toString('hex')
}

const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

const resetEmailTemplate = ({ toName, resetUrl }) => `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Restablece tu contraseña — KINETIC EDUCONTROL</title>
</head>
<body style="margin:0; padding:0; background:#0a0a0d; font-family:'Segoe UI', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0d; padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%; background:#121216; border:1px solid rgba(255,255,255,0.10); border-radius:16px; overflow:hidden;">
          <tr>
            <td style="padding:24px 32px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width:38px; height:38px; background:#ffffff; color:#000000; font-weight:900; font-size:20px; text-align:center; border-radius:8px; vertical-align:middle;">K</td>
                  <td style="padding-left:12px; color:#f8fafc; font-weight:800; font-size:15px; letter-spacing:0.08em;">KINETIC EDUCONTROL</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px 0;">
              <p style="margin:0 0 4px; color:#22c55e; font-size:11px; letter-spacing:0.12em; font-weight:700;">// RECUPERACIÓN DE CONTRASEÑA</p>
              <h1 style="margin:0; color:#f8fafc; font-size:24px; font-weight:800; letter-spacing:-0.01em;">Hola, ${escapeHtml(toName)},</h1>
              <p style="margin:14px 0 0; color:#94a3b8; font-size:14px; line-height:1.6;">
                Recibimos una solicitud para restablecer la contraseña de tu cuenta institucional en KINETIC EDUCONTROL.
                Este enlace es de <strong style="color:#f8fafc;">un solo uso</strong> y vence en
                <strong style="color:#f8fafc;">15 minutos</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 32px 0;">
              <a href="${resetUrl}" style="display:inline-block; background:#22c55e; color:#051910; font-weight:800; font-size:14px; padding:14px 28px; border-radius:8px; text-decoration:none; letter-spacing:0.02em;">Restablecer contraseña →</a>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 0;">
              <p style="margin:0; color:#64748b; font-size:11px; line-height:1.6;">
                Si el botón no funciona, copia este enlace en tu navegador:
                <br>
                <span style="color:#94a3b8; word-break:break-all;">${resetUrl}</span>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 26px; border-top:1px solid rgba(255,255,255,0.07); margin-top:22px;">
              <p style="margin:14px 0 0; color:#64748b; font-size:11px; line-height:1.6;">
                Si no solicitaste este cambio, ignora este mensaje: tu contraseña actual seguirá siendo válida.
                Nunca compartas este enlace — KINETIC jamás te lo pedirá por correo o por teléfono.
              </p>
              <p style="margin:10px 0 0; color:#475569; font-size:10px; letter-spacing:0.06em;">KINETIC EDUCONTROL © 2026 — PERIODO ACADÉMICO 2026-II</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

export async function sendPasswordResetEmail({ to, toName, resetUrl }) {
  if (!transporter) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[mailer] SMTP no configurado. Enlace de recuperación para', to, '→', resetUrl)
    }
    return { delivered: false }
  }

  const from = SMTP_FROM || `KINETIC EDUCONTROL <${SMTP_USER}>`

  await transporter.sendMail({
    from,
    to,
    subject: 'Restablece tu contraseña — KINETIC EDUCONTROL',
    html: resetEmailTemplate({ toName: toName || 'usuario', resetUrl }),
  })

  return { delivered: true }
}

const magicLinkEmailTemplate = ({ magicUrl }) => `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tu enlace de acceso — KINETIC EDUCONTROL</title>
</head>
<body style="margin:0; padding:0; background:#0a0a0d; font-family:'Segoe UI', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0d; padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%; background:#121216; border:1px solid rgba(255,255,255,0.10); border-radius:16px; overflow:hidden;">
          <tr>
            <td style="padding:24px 32px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width:38px; height:38px; background:#ffffff; color:#000000; font-weight:900; font-size:20px; text-align:center; border-radius:8px; vertical-align:middle;">K</td>
                  <td style="padding-left:12px; color:#f8fafc; font-weight:800; font-size:15px; letter-spacing:0.08em;">KINETIC EDUCONTROL</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px 0;">
              <p style="margin:0 0 4px; color:#22c55e; font-size:11px; letter-spacing:0.12em; font-weight:700;">// ACCESO SEGURO</p>
              <h1 style="margin:0; color:#f8fafc; font-size:24px; font-weight:800; letter-spacing:-0.01em;">Aquí está tu enlace de acceso</h1>
              <p style="margin:14px 0 0; color:#94a3b8; font-size:14px; line-height:1.6;">
                Pulsa el botón para iniciar sesión en KINETIC EDUCONTROL.
                El enlace es de <strong style="color:#f8fafc;">un solo uso</strong> y vence en
                <strong style="color:#f8fafc;">15 minutos</strong>. Si otra persona lo solicita, recibirá su propio enlace.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 32px 0;">
              <a href="${magicUrl}" style="display:inline-block; background:#22c55e; color:#051910; font-weight:800; font-size:14px; padding:14px 28px; border-radius:8px; text-decoration:none; letter-spacing:0.02em;">Acceder al sistema →</a>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 0;">
              <p style="margin:0; color:#64748b; font-size:11px; line-height:1.6;">
                Si el botón no funciona, copia este enlace en tu navegador:
                <br>
                <span style="color:#94a3b8; word-break:break-all;">${magicUrl}</span>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 26px; border-top:1px solid rgba(255,255,255,0.07); margin-top:22px;">
              <p style="margin:14px 0 0; color:#64748b; font-size:11px; line-height:1.6;">
                Si no solicitaste este enlace, ignora este mensaje: tu cuenta seguirá segura.
                Nunca compartas este enlace — KINETIC jamás te lo pedirá por correo o por teléfono.
              </p>
              <p style="margin:10px 0 0; color:#475569; font-size:10px; letter-spacing:0.06em;">KINETIC EDUCONTROL © 2026 — PERIODO ACADÉMICO 2026-II</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

export async function sendMagicLinkEmail({ to, magicUrl }) {
  if (!transporter) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[mailer] SMTP no configurado. Enlace de acceso para', to, '→', magicUrl)
    }
    return { delivered: false }
  }

  const from = SMTP_FROM || `KINETIC EDUCONTROL <${SMTP_USER}>`

  await transporter.sendMail({
    from,
    to,
    subject: 'Tu enlace de acceso — KINETIC EDUCONTROL',
    html: magicLinkEmailTemplate({ magicUrl }),
  })

  return { delivered: true }
}
