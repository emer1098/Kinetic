import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import prettier from 'eslint-config-prettier/flat'

const eslintConfig = defineConfig([
  ...nextVitals,
  prettier,
  {
    rules: {
      // Las etiquetas `// TEXTO` son parte deliberada de la estética "terminal/código"
      // de la interfaz, no comentarios accidentales.
      'react/jsx-no-comment-textnodes': 'off',
      // Los módulos cargan datos y protegen la hidratación dentro de efectos de forma
      // intencional (fetch inicial, selección por defecto); la regla es demasiado estricta aquí.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
])

export default eslintConfig
