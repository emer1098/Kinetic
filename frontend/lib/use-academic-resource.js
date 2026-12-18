'use client'

import { useCallback, useEffect, useState } from 'react'

export function useAcademicResource(key, load) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const retry = useCallback(() => setVersion((value) => value + 1), [])

  useEffect(() => {
    if (!key) return
    let active = true
    load(key).then(
      (data) => { if (active) setResult({ key, version, data }) },
      (error) => { if (active) setResult({ key, version, error: error.message }) }
    )
    return () => { active = false }
  }, [key, load, version])

  const current = key && result?.key === key && result.version === version ? result : null
  return { data: current?.data, error: current?.error, loading: Boolean(key && !current), retry }
}
