import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LanguageProvider } from './i18n/LanguageProvider'
import type { Lang } from './i18n'
import { MainLayout } from './layouts/MainLayout'

const Home = lazy(() => import('./pages/Home'))
const Detect = lazy(() => import('./pages/Detect'))
const Breeds = lazy(() => import('./pages/Breeds'))
const BreedDetail = lazy(() => import('./pages/BreedDetail'))
const Model = lazy(() => import('./pages/Model'))
const About = lazy(() => import('./pages/About'))
const AboutMe = lazy(() => import('./pages/AboutMe'))
const NotFound = lazy(() => import('./pages/NotFound'))

function Shell({ lang }: { lang: Lang }) {
  return <LanguageProvider lang={lang}><MainLayout /></LanguageProvider>
}

const pages = (
  <>
    <Route index element={<Home />} />
    <Route path="detect" element={<Detect />} />
    <Route path="breeds" element={<Breeds />} />
    <Route path="breeds/:slug" element={<BreedDetail />} />
    <Route path="model" element={<Model />} />
    <Route path="about" element={<About />} />
    <Route path="me" element={<AboutMe />} />
    <Route path="*" element={<NotFound />} />
  </>
)

/** English lives at /, Persian at /fa/ (a separate URL per language is what search engines need). */
export default function App() {
  return (
    <Routes>
      <Route element={<Shell lang="en" />}>{pages}</Route>
      <Route path="/fa" element={<Shell lang="fa" />}>{pages}</Route>
    </Routes>
  )
}
