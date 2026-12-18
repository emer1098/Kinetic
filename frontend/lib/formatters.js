/**
 * formatters.js — KINETIC Academic Formatting Utilities
 * Standardized presentation rules for names, grades, and academic codes.
 */

/**
 * Format names to "Apellido, Nombre" in Title Case without modifying DB records.
 * Handles inputs with or without commas, multiple surnames, and academic prefixes.
 * Examples:
 *   "chacmana alarcon roger" -> "Chacmana Alarcon, Roger"
 *   "Chacmana Alarcon,, Emersom" -> "Chacmana Alarcon, Emersom"
 *   "Chacmana Alarcon, Emerson" -> "Chacmana Alarcon, Emerson"
 *   "Ing. Emerson Alvarado" -> "Alvarado, Emerson"
 */
export function formatPersonName(rawName) {
  if (!rawName || typeof rawName !== 'string') return '–'
  let clean = rawName
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/,+/g, ',')
    .replace(/\s*,\s*/g, ', ')

  // Extract academic prefix if any
  let prefix = ''
  const prefixMatch = clean.match(/^(ing\.|mg\.|dr\.|dra\.|lic\.)\s*/i)
  if (prefixMatch) {
    prefix = prefixMatch[1]
    clean = clean.slice(prefixMatch[0].length).trim()
  }

  const toTitle = (w) => {
    if (!w) return ''
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
  }

  // If the string already has a comma: "Apellidos, Nombres"
  if (clean.includes(',')) {
    const segments = clean.split(',').map((s) => s.trim()).filter(Boolean)
    const ape = (segments[0] || '').split(' ').filter(Boolean).map(toTitle).join(' ')
    const nom = (segments[1] || '').split(' ').filter(Boolean).map(toTitle).join(' ')
    if (!nom) return ape
    return `${ape}, ${nom}`
  }

  const parts = clean.split(' ').filter(Boolean).map(toTitle)

  if (parts.length === 0) return '–'
  if (parts.length === 1) {
    return prefix ? `${parts[0]} (${toTitle(prefix)})` : parts[0]
  }
  if (parts.length === 2) {
    return `${parts[1]}, ${parts[0]}`
  }
  if (parts.length === 3) {
    return `${parts[0]} ${parts[1]}, ${parts[2]}`
  }

  // 4 or more parts: Apellido Paterno + Materno, Nombres...
  const apellidos = `${parts[0]} ${parts[1]}`
  const nombres = parts.slice(2).join(' ')
  return `${apellidos}, ${nombres}`
}

/**
 * Scale vigesimal (0–20) grade formatter
 * Threshold: 10.5
 */
export function formatGrade(num) {
  if (num === null || num === undefined || num === '' || isNaN(num)) return '–'
  const val = Number(num)
  return val.toFixed(1)
}

export function isGradePassing(num) {
  if (num === null || num === undefined || isNaN(num)) return null
  return Number(num) >= 10.5
}
