import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { LoginRoute } from './features/auth/LoginRoute'
import { RequireAuth } from './features/auth/RequireAuth'
import { CreditsPage } from './features/exercises/CreditsPage'
import { ExercisesPage } from './features/exercises/ExercisesPage'
import { HistoryDetailPage } from './features/history/HistoryDetailPage'
import { HistoryPage } from './features/history/HistoryPage'
import { ProfilePage } from './features/profile/ProfilePage'
import { WorkoutPage } from './features/session/WorkoutPage'
import { EditTemplatePage, NewTemplatePage } from './features/templates/TemplateEditorPage'
import { WorkoutsPage } from './features/workouts/WorkoutsPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginRoute /> },
  {
    // A "layout route" with no path: it guards everything nested inside it.
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <WorkoutsPage /> },
          { path: 'workout', element: <WorkoutPage /> },
          { path: 'exercises', element: <ExercisesPage /> },
          { path: 'credits', element: <CreditsPage /> },
          { path: 'templates/new', element: <NewTemplatePage /> },
          { path: 'templates/:id', element: <EditTemplatePage /> },
          { path: 'history', element: <HistoryPage /> },
          { path: 'history/:id', element: <HistoryDetailPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
    ],
  },
  // Unknown URLs go home (and from there to /login if logged out).
  { path: '*', element: <Navigate to="/" replace /> },
])
