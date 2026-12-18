import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Evita que Turbopack infiera un workspace root ajeno cuando hay lockfiles
  // en carpetas superiores (p. ej. PROJECT_PERSONAL).
  turbopack: {
    root: projectRoot,
  },
}

export default nextConfig
