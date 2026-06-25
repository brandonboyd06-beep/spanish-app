import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { Home } from './screens/Home.tsx'
import { Onboarding } from './screens/Onboarding.tsx'
import { Placement } from './screens/Placement.tsx'
import { Scenario } from './screens/Scenario.tsx'
import { Words } from './screens/Words.tsx'
import { Learn } from './screens/Learn.tsx'
import { Apply } from './screens/Apply.tsx'
import { Review } from './screens/Review.tsx'
import { Listen } from './screens/Listen.tsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: 'onboarding', element: <Onboarding /> },
      { path: 'placement', element: <Placement /> },
      { path: 'scenario/:slug', element: <Scenario /> },
      { path: 'words/:slug', element: <Words /> },
      { path: 'learn/:slug', element: <Learn /> },
      { path: 'apply/:slug', element: <Apply /> },
      { path: 'listen', element: <Listen /> },
      { path: 'review', element: <Review /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
