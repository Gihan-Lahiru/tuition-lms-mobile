export interface GradeThreshold {
  letter: string;
  minPercentage: number;
}

export const DEFAULT_GRADE_SCALE: GradeThreshold[] = [
  { letter: 'A', minPercentage: 75 },
  { letter: 'B', minPercentage: 65 },
  { letter: 'C', minPercentage: 50 },
  { letter: 'S', minPercentage: 35 },
  { letter: 'F', minPercentage: 0 },
];

/**
 * Normalizes grade and A/L subject strings consistently across the Science,
 * A/L Chemistry, and A/L Biology curriculum.
 * Examples:
 *  - "Grade 10", "10", "Grade 10 Science" -> "10"
 *  - "A/L Chemistry", "Grade 12 Chemistry", "al-chemistry" -> "al-chemistry"
 *  - "A/L Biology", "Grade 12 Biology", "al-biology" -> "al-biology"
 */
export function normalizeGrade(raw?: string | null): string {
  if (!raw) return '';
  const lower = String(raw).trim().toLowerCase();
  if (!lower || lower === 'all') return lower === 'all' ? 'all' : '';

  if (lower.includes('chem')) return 'al-chemistry';
  if (lower.includes('bio')) return 'al-biology';
  if (lower.includes('a/l') || lower === 'al') return 'al';

  const cleaned = lower.replace(/^grade[\s\-_]*/i, '').trim();
  const digits = cleaned.match(/\d+/);
  if (digits) return String(parseInt(digits[0], 10));
  return cleaned;
}

export function getFeeForGrade(grade?: string | null): number {
  const norm = normalizeGrade(grade);
  if (norm === 'al-chemistry' || norm === 'al-biology' || norm === 'al' || norm === '12' || norm === '13') {
    return 2300;
  }
  const num = parseInt(norm, 10);
  if (num >= 10 && num <= 11) return 1500;
  if (num >= 6 && num <= 9) return 1000;
  return 1500;
}

export function getSubjectForGrade(grade?: string | null): string {
  const norm = normalizeGrade(grade);
  if (norm === 'al-chemistry') return 'A/L Chemistry';
  if (norm === 'al-biology') return 'A/L Biology';
  if (norm === '10' || norm === '11') return 'O/L Science';
  if (['6', '7', '8', '9'].includes(norm)) return 'Science';
  return 'Science';
}

export function calculatePercentage(marks: number, maxMarks: number): number {
  if (!Number.isFinite(marks) || !Number.isFinite(maxMarks) || maxMarks <= 0) {
    return 0;
  }
  const clamped = Math.max(0, Math.min(marks, maxMarks));
  return Number(((clamped / maxMarks) * 100).toFixed(2));
}

export function computeGradeLetter(
  percentage: number,
  scale: GradeThreshold[] = DEFAULT_GRADE_SCALE,
): string {
  const sorted = [...scale].sort((a, b) => b.minPercentage - a.minPercentage);
  for (const band of sorted) {
    if (percentage >= band.minPercentage) {
      return band.letter;
    }
  }
  return 'F';
}

export function computeAttendanceStats(
  records: Array<{ status: string }>,
  options: { countExcusedInDenominator?: boolean } = {},
) {
  const countExcused = options.countExcusedInDenominator ?? true;
  let presentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;
  let absentCount = 0;

  for (const rec of records) {
    switch (rec.status) {
      case 'present':
        presentCount += 1;
        break;
      case 'late':
        lateCount += 1;
        break;
      case 'excused':
        excusedCount += 1;
        break;
      case 'absent':
      default:
        absentCount += 1;
        break;
    }
  }

  const totalSessions = records.length;
  const denominator = countExcused
    ? totalSessions
    : Math.max(0, totalSessions - excusedCount);
  const numerator = presentCount + lateCount;
  const percentage =
    denominator > 0 ? Number(((numerator / denominator) * 100).toFixed(1)) : 0;

  return {
    presentCount,
    lateCount,
    excusedCount,
    absentCount,
    totalSessions,
    numerator,
    denominator,
    percentage,
    formulaDescription: countExcused
      ? '(present + late) / totalSessions'
      : '(present + late) / (totalSessions - excused)',
  };
}
