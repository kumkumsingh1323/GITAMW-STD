const matchesTarget = (target, profileValue) => {
  const normalizedTarget = String(target ?? '').trim().toLowerCase();
  if (!normalizedTarget || normalizedTarget === 'all' || !profileValue) return true;
  return normalizedTarget === String(profileValue).trim().toLowerCase();
};

export function matchesStudentAudience(item, user) {
  if (item.targetRole && String(item.targetRole).trim().toLowerCase() !== 'student') return false;

  return (
    matchesTarget(item.targetYear, user.year) &&
    matchesTarget(item.targetBranch, user.department) &&
    matchesTarget(item.targetSemester, user.semester) &&
    matchesTarget(item.targetSection, user.section)
  );
}
