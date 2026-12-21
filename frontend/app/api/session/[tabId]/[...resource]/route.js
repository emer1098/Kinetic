import { NextResponse } from 'next/server'

const COOKIE_NAME = 'kinetic-session'
const SESSION_ENDPOINTS = new Set(['auth/login', 'auth/google', 'auth/magic-link/consume'])
const API_RESOURCES = new Set(['auth', 'me', 'academic', 'grades', 'student-attendance', 'students', 'teachers', 'users'])
const CACHE_CONTROL = 'private, no-store'

function json(body, status) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': CACHE_CONTROL } })
}

function sessionCookie(tabId) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/session/' + tabId,
  }
}

async function forward(request, { params }) {
  const { tabId, resource } = await params
  if (!/^[a-f0-9]{32}$/.test(tabId) || !API_RESOURCES.has(resource[0]) || !resource.every((part) => /^[a-zA-Z0-9_-]+$/.test(part))) {
    return json({ error: 'Ruta de Kinetic no disponible.' }, 404)
  }
  const method = request.method
  if (method !== 'GET' && request.headers.get('x-kinetic-request') !== '1') {
    return json({ error: 'La solicitud debe enviarse desde Kinetic.' }, 403)
  }

  const path = resource.join('/')
  const endpoint = path.toLowerCase()
  if (method === 'POST' && endpoint === 'auth/logout') {
    const response = new NextResponse(null, { status: 204, headers: { 'Cache-Control': CACHE_CONTROL } })
    response.cookies.set(COOKIE_NAME, '', { ...sessionCookie(tabId), maxAge: 0 })
    return response
  }

  const openingSession = method === 'POST' && SESSION_ENDPOINTS.has(endpoint)
  const token = request.cookies.get(COOKIE_NAME)?.value
  if (!openingSession && !token) {
    return json({ error: 'Inicia sesión para continuar.' }, 401)
  }

  const apiOrigin = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
  const headers = new Headers()
  if (request.headers.has('content-type')) headers.set('Content-Type', request.headers.get('content-type'))
  if (!openingSession) headers.set('Authorization', 'Bearer ' + token)

  try {
    const target = new URL('/api/' + path, apiOrigin)
    target.search = request.nextUrl.search
    const upstream = await fetch(target, {
      method,
      headers,
      ...(request.body && { body: request.body, duplex: 'half' }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(70_000),
    })

    if (openingSession && upstream.ok) {
      const { token, user } = await upstream.json()
      if (typeof token !== 'string' || !token || !user) {
        return json({ error: 'Kinetic no pudo iniciar la sesión.' }, 502)
      }
      const response = json({ user }, upstream.status)
      response.cookies.set(COOKIE_NAME, token, sessionCookie(tabId))
      return response
    }

    if (upstream.body && !upstream.headers.get('content-type')?.startsWith('application/json')) {
      return json({ code: 'BACKEND_UNAVAILABLE', error: 'El servidor de Kinetic no está disponible.' }, 502)
    }
    const responseHeaders = { 'Cache-Control': CACHE_CONTROL, 'X-Content-Type-Options': 'nosniff' }
    for (const name of ['content-type', 'retry-after']) {
      if (upstream.headers.has(name)) responseHeaders[name] = upstream.headers.get(name)
    }
    const response = new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders })
    if (!openingSession && upstream.status === 401) {
      response.cookies.set(COOKIE_NAME, '', { ...sessionCookie(tabId), maxAge: 0 })
    }
    return response
  } catch {
    return json({ code: 'BACKEND_UNAVAILABLE', error: 'El servidor de Kinetic no está disponible.' }, 502)
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE }
