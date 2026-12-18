import { redirect } from 'next/navigation'
import { DEFAULT_PATH } from '@/lib/routes.js'

export default function Page() {
  redirect(DEFAULT_PATH)
}
