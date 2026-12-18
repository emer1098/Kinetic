export const buildStudentCode = (userId) => {
  const year = new Date().getFullYear()
  const suffix = String(userId).slice(-6).toUpperCase()
  return `EST-${year}-${suffix}`
}
