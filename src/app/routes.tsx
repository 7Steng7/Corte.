import { Navigate, type RouteObject } from 'react-router'
import { LoginPage } from '@/features/auth/LoginPage'
import { MetricsPage } from '@/features/metrics/MetricsPage'
import { OverviewPage } from '@/features/overview/OverviewPage'
import { QuestionsPage } from '@/features/questions/QuestionsPage'
import { PublicReportPage } from '@/features/reports/PublicReportPage'
import { ReportPage } from '@/features/reports/ReportPage'
import { MorePage } from '@/features/settings/MorePage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { SourcesPage } from '@/features/sources/SourcesPage'
import { AppLayout } from './AppLayout'
import { ErrorPage } from './ErrorPage'
import { RequireAuth } from './RequireAuth'

const screens: RouteObject[] = [
  { path: '/', element: <OverviewPage /> },
  { path: '/reporte/:period?', element: <ReportPage /> },
  { path: '/metricas/:metricId?', element: <MetricsPage /> },
  { path: '/fuentes', element: <SourcesPage /> },
  { path: '/preguntas', element: <QuestionsPage /> },
  { path: '/ajustes', element: <SettingsPage /> },
  { path: '/mas', element: <MorePage /> },
  { path: '*', element: <Navigate to="/" replace /> },
]

export const routes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/r/:token', element: <PublicReportPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            // Inside the layout, so the menu still works when one screen breaks.
            children: [{ errorElement: <ErrorPage />, children: screens }],
          },
        ],
      },
    ],
  },
]
