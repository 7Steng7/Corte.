import type { Report } from '@/features/reports/api'
import { formatValue, periodLabel } from '@/shared/lib/format'

const LINES_PER_PAGE = 46

function wrap(text: string, width = 84) {
  const lines = ['']
  for (const word of text.split(/\s+/)) {
    const line = lines.at(-1)!
    if (line && line.length + word.length + 1 > width) lines.push(word)
    else lines[lines.length - 1] = line ? `${line} ${word}` : word
  }
  return lines
}

/** The standard PDF fonts only cover Latin-1, where each character is one byte. */
const latin1 = (text: string) => text.replaceAll('−', '-').replace(/[^\x20-\xff]/g, '?').replace(/[\\()]/g, '\\$&')

/** A plain PDF with the text of the report, as a data URL: the demo has no server to make one. */
export function reportPdf(report: Report, company: string): string {
  const lines = [
    `Reporte de ${periodLabel(report.period).toLowerCase()}`, company, 'Demo con datos de ejemplo', '',
    'RESUMEN EJECUTIVO', ...report.summary.flatMap((p) => [...wrap(p), '']),
    'INDICADORES', ...report.indicators.map((m) => `${m.name}: ${formatValue(m.value, m.format)}${m.target === null ? '' : ` (meta ${formatValue(m.target, m.format)})`}`), '',
    'QUÉ EXPLICA LA VARIACIÓN', ...report.explanations.flatMap((p) => wrap(`- ${p}`)),
  ]
  const pages = Array.from({ length: Math.ceil(lines.length / LINES_PER_PAGE) }, (_, i) => lines.slice(i * LINES_PER_PAGE, (i + 1) * LINES_PER_PAGE))
  // Objects 1 to 3 are the catalog, the page list and the font; then each page and its text.
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    ...pages.flatMap((page, i) => {
      const text = `BT /F1 11 Tf 15 TL 56 780 Td ${page.map((l) => `(${latin1(l)}) Tj T*`).join(' ')} ET`
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
        `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
      ]
    }),
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((body, i) => {
    const offset = pdf.length
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
    return offset
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return `data:application/pdf;base64,${btoa(pdf)}`
}
