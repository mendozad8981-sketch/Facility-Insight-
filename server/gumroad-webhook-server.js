const express = require('express');
const nodemailer = require('nodemailer');
const PDFDocument = require('pdfkit');
const { Buffer } = require('buffer');

const app = express();
app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT || 8787;
const GUMROAD_WEBHOOK_SECRET = process.env.GUMROAD_WEBHOOK_SECRET;
const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const FROM_EMAIL = process.env.FROM_EMAIL;

const processedSales = new Set();

function requiredEnv() {
  const missing = [];
  if (!GUMROAD_WEBHOOK_SECRET) missing.push('GUMROAD_WEBHOOK_SECRET');
  if (!SMTP_HOST) missing.push('SMTP_HOST');
  if (!SMTP_USER) missing.push('SMTP_USER');
  if (!SMTP_PASS) missing.push('SMTP_PASS');
  if (!FROM_EMAIL) missing.push('FROM_EMAIL');
  return missing;
}

function buildChecklistData(payload) {
  const custom = payload.custom_fields || {};

  return {
    schoolType: custom.school_type || custom.schoolType || 'General School',
    cleaningFrequency: custom.cleaning_frequency || custom.cleaningFrequency || 'Daily',
    staffingLevel: custom.staffing_level || custom.staffingLevel || 'Standard Team',
    buyerName: payload.full_name || 'Customer',
    email: payload.email,
    saleId: payload.sale_id,
  };
}

function generateChecklistPdfBuffer({ schoolType, cleaningFrequency, staffingLevel, buyerName }) {
  const baseTasks = [
    'Inspect entrances/exits for hazards',
    'Clean high-touch surfaces',
    'Check restrooms for supplies and sanitation',
    'Inspect classroom floors and hallways',
    'Review waste disposal and recycling areas',
    'Check HVAC vents and air circulation points',
    'Inspect exterior grounds for safety issues',
  ];

  const frequencyNotes = {
    Daily: 'Complete this checklist once each school day.',
    'Twice Daily': 'Run this checklist before school and after dismissal.',
    Weekly: 'Complete this full checklist weekly with spot checks daily.',
  };

  const staffingNotes = {
    'Lean Team': 'Prioritize safety-critical items and rotate zones each day.',
    'Standard Team': 'Assign team members by zone and review completion at end of day.',
    'Large Team': 'Add mid-day touch-ups and perform a weekly quality audit.',
  };

  const doc = new PDFDocument({ margin: 40 });
  const chunks = [];

  return new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).text('School Facility Maintenance Checklist');
    doc.moveDown(0.5);
    doc.fontSize(11).text(`Prepared for: ${buyerName}`);
    doc.text(`School Type: ${schoolType}`);
    doc.text(`Cleaning Frequency: ${cleaningFrequency}`);
    doc.text(`Staffing Level: ${staffingLevel}`);
    doc.text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown();

    doc.fontSize(12).text('Checklist');
    doc.moveDown(0.5);

    baseTasks.forEach((task, index) => {
      doc.fontSize(11).text(`${index + 1}. [ ] ${task}`);
    });

    doc.moveDown();
    doc.fontSize(11).text(`Frequency note: ${frequencyNotes[cleaningFrequency] || frequencyNotes.Daily}`);
    doc.text(`Staffing note: ${staffingNotes[staffingLevel] || staffingNotes['Standard Team']}`);

    doc.end();
  });
}

function createTransport() {
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

app.post('/webhook/gumroad', async (req, res) => {
  try {
    const payload = req.body;

    if (!payload || payload.password !== GUMROAD_WEBHOOK_SECRET) {
      return res.status(401).json({ error: 'Unauthorized webhook request.' });
    }

    if (!payload.email || !payload.sale_id) {
      return res.status(400).json({ error: 'Missing required Gumroad fields.' });
    }

    if (processedSales.has(payload.sale_id)) {
      return res.status(200).json({ ok: true, message: 'Already processed.' });
    }

    const checklistData = buildChecklistData(payload);
    const pdfBuffer = await generateChecklistPdfBuffer(checklistData);

    const transporter = createTransport();

    await transporter.sendMail({
      from: FROM_EMAIL,
      to: checklistData.email,
      subject: 'Your School Facility Maintenance Checklist PDF',
      text: `Hi ${checklistData.buyerName},\n\nThanks for your purchase! Your checklist PDF is attached.\n\n- Facility Insight`,
      attachments: [
        {
          filename: 'school-facility-maintenance-checklist.pdf',
          content: pdfBuffer,
        },
      ],
    });

    processedSales.add(payload.sale_id);
    return res.status(200).json({ ok: true, message: 'Checklist email sent.' });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Unexpected error.' });
  }
});

const missing = requiredEnv();
if (missing.length > 0) {
  // eslint-disable-next-line no-console
  console.error(`Missing env vars: ${missing.join(', ')}`);
  process.exit(1);
}

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Gumroad webhook server listening on port ${PORT}`);
});
