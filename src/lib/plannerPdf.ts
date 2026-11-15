export interface PlannerDayEntry {
  day: string;
  studyFocus: string;
  softCare: string;
}

export interface SoftPlannerConfig {
  weekLabel: string;
  themeName: string;
  priorities: [string, string, string];
  affirmation: string;
  days: PlannerDayEntry[];
}

export const DEFAULT_PLANNER_DAYS: PlannerDayEntry[] = [
  { day: 'Monday', studyFocus: 'Lectures & deep-focus notes', softCare: 'Matcha / coffee & 15m sunlight walk' },
  { day: 'Tuesday', studyFocus: 'Problem sets & summary sheets', softCare: 'Digital sunset 1h before sleep' },
  { day: 'Wednesday', studyFocus: 'Lab / project milestone', softCare: 'Calm breath orb + skincare ritual' },
  { day: 'Thursday', studyFocus: 'Active recall & past papers', softCare: 'Journal 3 gratitude moments' },
  { day: 'Friday', studyFocus: 'Weekly review & wrap-up', softCare: 'Friday calm reset & family time' },
  { day: 'Saturday', studyFocus: 'Creative desk & Pearlie orders', softCare: 'Cozy reading hour' },
  { day: 'Sunday', studyFocus: 'Light prep for new week', softCare: 'Rest without guilt 🤍' },
];

function escapePdfText(input: string): string {
  const ascii = input
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .trim();
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a self-contained A4 PDF 1.4 document bytes buffer for the
 * customizable "Soft Life & Study Planner" inspired by @__little.calmcorner.
 */
export function buildSoftPlannerPdfBytes(config: SoftPlannerConfig): Uint8Array {
  const lines: { text: string; size: number; y: number; x?: number }[] = [
    { text: 'LITTLE CALM CORNER x PEARLIE HANDCRAFTED', size: 10, y: 790, x: 54 },
    { text: 'Soft Life & Study Planner - Weekly Sanctuary Sheet', size: 20, y: 762, x: 54 },
    {
      text: `Week: ${escapePdfText(config.weekLabel || 'Current Week')} | Theme: ${escapePdfText(config.themeName || 'Lavender Nacre')}`,
      size: 11,
      y: 740,
      x: 54,
    },
    { text: '--------------------------------------------------------------------------', size: 10, y: 722, x: 54 },
    { text: 'SOUL REMINDER:', size: 10, y: 702, x: 54 },
    { text: `"${escapePdfText(config.affirmation || 'Take life one calm step at a time.')}"`, size: 12, y: 684, x: 54 },
    { text: 'TOP 3 WEEKLY PRIORITIES:', size: 11, y: 652, x: 54 },
  ];

  config.priorities.forEach((p, idx) => {
    lines.push({
      text: `[ ] ${idx + 1}. ${escapePdfText(p || `Priority ${idx + 1}`)}`,
      size: 11,
      y: 632 - idx * 20,
      x: 64,
    });
  });

  lines.push({ text: 'WEEKLY STUDY & SOFT-CARE CADENCE:', size: 11, y: 556, x: 54 });

  config.days.slice(0, 7).forEach((entry, idx) => {
    const baseY = 532 - idx * 58;
    lines.push({ text: `${escapePdfText(entry.day).toUpperCase()}`, size: 11, y: baseY, x: 54 });
    lines.push({
      text: `Study Block: [ ] ${escapePdfText(entry.studyFocus)}`,
      size: 10,
      y: baseY - 16,
      x: 68,
    });
    lines.push({
      text: `Soft Care:   [ ] ${escapePdfText(entry.softCare)}`,
      size: 10,
      y: baseY - 32,
      x: 68,
    });
  });

  lines.push({
    text: 'Inspired by @__little.calmcorner & @_pearlie.dreamy - Read it. Dream it. Do it!',
    size: 9,
    y: 54,
    x: 54,
  });

  const streamCommands = [
    'BT',
    ...lines.map((l) => `/F1 ${l.size} Tf 1 0 0 1 ${l.x ?? 54} ${l.y} Tm (${escapePdfText(l.text)}) Tj`),
    'ET',
  ].join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${streamCommands.length} >>\nstream\n${streamCommands}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}
