import { notFound } from 'next/navigation'

// any unknown address, in any language, gets the site's 404 (src/app/[lang]/not-found.tsx)
export default function Missing() {
  notFound()
}
