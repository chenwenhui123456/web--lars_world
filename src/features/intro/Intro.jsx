import { lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import HybridIntro from './hybrid/HybridIntro'

const Legacy = lazy(() => import('./IntroLegacy'))

export default function Intro() {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  if (params.get('intro') === 'legacy' || (import.meta.env.DEV && params.has('introFrame'))) {
    return <Suspense fallback={null}><Legacy /></Suspense>
  }
  return <HybridIntro />
}
