import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return typeof email === 'string' && email.length >= 5 && email.length <= 120 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'medicare-premium-clinic' });
  });

  app.post('/api/notifications/appointment', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const bookingRef = typeof body?.bookingRef === 'string' ? body.bookingRef.trim() : '';
    const patientName = typeof body?.patientName === 'string' ? body.patientName.trim() : '';
    const patientEmail = typeof body?.patientEmail === 'string' ? body.patientEmail.trim() : '';
    const departmentName = typeof body?.departmentName === 'string' ? body.departmentName.trim() : '';
    const doctorName = typeof body?.doctorName === 'string' ? body.doctorName.trim() : '';
    const preferredDate = typeof body?.preferredDate === 'string' ? body.preferredDate.trim() : '';
    const preferredTime = typeof body?.preferredTime === 'string' ? body.preferredTime.trim() : '';

    if (
      !/^MC-[A-Z0-9]{6,10}$/.test(bookingRef) ||
      patientName.length < 2 ||
      patientName.length > 100 ||
      !isValidEmail(patientEmail) ||
      departmentName.length < 2 ||
      doctorName.length < 2 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ||
      preferredTime.length < 3
    ) {
      return res.status(400).json({ delivered: false, error: 'Invalid appointment notification payload.' });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.CLINIC_NOTIFICATION_FROM || 'MediCare Premium Clinic <appointments@medicareclinicny.com>';
    const clinicEmail = process.env.CLINIC_NOTIFICATION_TO;

    if (!resendApiKey) {
      return res.json({
        delivered: false,
        configured: false,
        message: 'Appointment saved to database. Email relay is not configured on this environment.',
      });
    }

    try {
      const recipients = [patientEmail];
      if (clinicEmail && isValidEmail(clinicEmail)) {
        recipients.push(clinicEmail);
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: recipients,
          subject: `Appointment Request Received (${escapeHtml(bookingRef)}) – MediCare Premium Clinic`,
          html: `
            <div style="font-family: sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto;">
              <h2 style="color: #1677FF;">MediCare Premium Clinic</h2>
              <p>Dear ${escapeHtml(patientName)},</p>
              <p>We have received your appointment request. Our care coordination team will confirm your slot shortly.</p>
              <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
                <tr><td style="padding: 6px 0; color: #475569;">Reference</td><td style="padding: 6px 0; font-weight: 600;">${escapeHtml(bookingRef)}</td></tr>
                <tr><td style="padding: 6px 0; color: #475569;">Department</td><td style="padding: 6px 0;">${escapeHtml(departmentName)}</td></tr>
                <tr><td style="padding: 6px 0; color: #475569;">Specialist</td><td style="padding: 6px 0;">${escapeHtml(doctorName)}</td></tr>
                <tr><td style="padding: 6px 0; color: #475569;">Preferred Date</td><td style="padding: 6px 0;">${escapeHtml(preferredDate)} at ${escapeHtml(preferredTime)}</td></tr>
              </table>
              <p style="font-size: 12px; color: #64748b;">450 Park Avenue South, Suite 1200, New York, NY 10016</p>
            </div>
          `,
        }),
      });

      if (!response.ok) {
        return res.status(502).json({ delivered: false, configured: true, error: 'Upstream email provider rejected request.' });
      }

      return res.json({ delivered: true, configured: true });
    } catch {
      return res.status(502).json({ delivered: false, configured: true, error: 'Unable to reach email provider.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediCare Premium Clinic server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
