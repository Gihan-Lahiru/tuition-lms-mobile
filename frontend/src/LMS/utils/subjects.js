export const LMS_GRADE_OPTIONS = [
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'A/L Chemistry',
  'A/L Biology',
];

export function getSubjectAreaForGrade(grade) {
  const lower = String(grade || '').trim().toLowerCase();
  if (lower.includes('chem')) return 'A/L Chemistry';
  if (lower.includes('bio')) return 'A/L Biology';
  if (lower.includes('10') || lower.includes('11')) return 'O/L Science';
  if (['6', '7', '8', '9'].some((g) => lower.includes(g))) return 'Science';
  return 'Science';
}

export function getDefaultFeeForGrade(grade) {
  const lower = String(grade || '').trim().toLowerCase();
  if (lower.includes('chem') || lower.includes('bio') || lower.includes('a/l')) {
    return 2300;
  }
  const num = parseInt(lower.replace(/\D/g, ''), 10);
  if (num >= 10 && num <= 11) return 1500;
  if (num >= 6 && num <= 9) return 1000;
  return 1500;
}

export function formatGradeDisplay(grade) {
  const raw = String(grade || '').trim();
  if (!raw) return 'Science';
  const lower = raw.toLowerCase();
  if (lower.includes('a/l') || lower.includes('chem') || lower.includes('bio')) {
    return raw;
  }
  return lower.startsWith('grade') ? raw : `Grade ${raw}`;
}
