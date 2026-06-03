const PDFDocument = require('pdfkit');

function rowsToCsv(headers, rows) {
  const escape = (v) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [headers.map(escape).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(','));
  }
  return lines.join('\n');
}

function streamToPdf({ title, sections }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).text(title, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Generated: ${new Date().toISOString()}`, { align: 'center' });
    doc.moveDown(2);

    for (const section of sections) {
      doc.fontSize(14).text(section.heading, { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10);
      if (section.lines) {
        for (const line of section.lines) {
          doc.text(line);
        }
      }
      if (section.table) {
        const { headers, rows } = section.table;
        doc.text(headers.join(' | '));
        doc.moveDown(0.3);
        for (const row of rows) {
          doc.text(headers.map((h) => String(row[h] ?? '')).join(' | '));
        }
      }
      doc.moveDown();
    }

    doc.end();
  });
}

module.exports = { rowsToCsv, streamToPdf };
