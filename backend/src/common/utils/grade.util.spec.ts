import {
  calculatePercentage,
  computeAttendanceStats,
  computeGradeLetter,
  getFeeForGrade,
  getSubjectForGrade,
  normalizeGrade,
} from './grade.util';

describe('Grade & Attendance Deterministic Utilities', () => {
  test('normalizes grade and A/L subject strings uniformly', () => {
    expect(normalizeGrade('Grade 10')).toBe('10');
    expect(normalizeGrade('grade-06')).toBe('6');
    expect(normalizeGrade('11')).toBe('11');
    expect(normalizeGrade('A/L Chemistry')).toBe('al-chemistry');
    expect(normalizeGrade('Grade 12 Chemistry')).toBe('al-chemistry');
    expect(normalizeGrade('A/L Biology')).toBe('al-biology');
    expect(normalizeGrade('')).toBe('');
  });

  test('maps tuition subject area and monthly fees by grade', () => {
    expect(getSubjectForGrade('Grade 8')).toBe('Science');
    expect(getSubjectForGrade('Grade 10')).toBe('O/L Science');
    expect(getSubjectForGrade('A/L Chemistry')).toBe('A/L Chemistry');
    expect(getSubjectForGrade('A/L Biology')).toBe('A/L Biology');
    expect(getFeeForGrade('Grade 8')).toBe(1000);
    expect(getFeeForGrade('Grade 10')).toBe(1500);
    expect(getFeeForGrade('A/L Chemistry')).toBe(2300);
    expect(getFeeForGrade('A/L Biology')).toBe(2300);
  });

  test('computes deterministic percentages clamped between 0 and maxMarks', () => {
    expect(calculatePercentage(45, 50)).toBe(90);
    expect(calculatePercentage(-5, 100)).toBe(0);
    expect(calculatePercentage(120, 100)).toBe(100);
    expect(calculatePercentage(10, 0)).toBe(0);
  });

  test('maps percentage to Sri Lankan tuition grade bands', () => {
    expect(computeGradeLetter(75)).toBe('A');
    expect(computeGradeLetter(65)).toBe('B');
    expect(computeGradeLetter(50)).toBe('C');
    expect(computeGradeLetter(35)).toBe('S');
    expect(computeGradeLetter(34.9)).toBe('F');
  });

  test('computes attendance percentage with explicit denominator rules', () => {
    const records = [
      { status: 'present' },
      { status: 'late' },
      { status: 'excused' },
      { status: 'absent' },
    ];
    const standard = computeAttendanceStats(records, {
      countExcusedInDenominator: true,
    });
    expect(standard.numerator).toBe(2);
    expect(standard.denominator).toBe(4);
    expect(standard.percentage).toBe(50);

    const excludingExcused = computeAttendanceStats(records, {
      countExcusedInDenominator: false,
    });
    expect(excludingExcused.numerator).toBe(2);
    expect(excludingExcused.denominator).toBe(3);
    expect(excludingExcused.percentage).toBe(66.7);
  });
});

