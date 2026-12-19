import { lazy, Suspense } from 'react'
import { Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { ROUTES } from '@/shared/config/constants'
import { RequireAuth } from '@/app/router/RequireAuth'
import { RequireTeacher } from '@/app/router/RequireTeacher'
import { RequireSuperAdmin } from '@/app/router/RequireSuperAdmin'
import { RequirePlatformAdmin } from '@/app/router/RequirePlatformAdmin'
import { RequireStudent } from '@/app/router/RequireStudent'
import { HomeRoute } from '@/app/router/HomeRoute'
import { AppLayout } from '@/app/layout/AppLayout'
import { LoginPage } from '@/pages/LoginPage/LoginPage'
import { PlatformAdminPage } from '@/pages/PlatformAdminPage/PlatformAdminPage'
import { GroupsPage } from '@/pages/GroupsPage/GroupsPage'
import { GroupDetailPage } from '@/pages/GroupDetailPage/GroupDetailPage'
import { StudentProfilePage } from '@/pages/StudentProfilePage/StudentProfilePage'
import { CoinMarketPage } from '@/pages/CoinMarketPage/CoinMarketPage'
import { OrdersPage } from '@/pages/OrdersPage/OrdersPage'
import { InsuranceClaimsPage } from '@/pages/InsuranceClaimsPage/InsuranceClaimsPage'
import { LeaderboardPage } from '@/pages/LeaderboardPage/LeaderboardPage'
import { SettingsPage } from '@/pages/SettingsPage/SettingsPage'
import { TeachersDashboardPage } from '@/pages/TeachersDashboardPage/TeachersDashboardPage'
import { TeachersManagementPage } from '@/pages/TeachersManagementPage/TeachersManagementPage'
import { TestsPage } from '@/pages/TestsPage/TestsPage'
import { TestDetailPage } from '@/pages/TestDetailPage/TestDetailPage'
import { TakeTestPage } from '@/pages/TakeTestPage/TakeTestPage'
import { LessonQuizPage } from '@/pages/LessonQuizPage/LessonQuizPage'
import { HomeworkRoute } from './HomeworkRoute'
import { GamesPage } from '@/pages/GamesPage/GamesPage'
import { GamePage } from '@/pages/GamePage/GamePage'
import { NotFoundPage } from '@/pages/NotFoundPage/NotFoundPage'

// The 3D town pulls in three.js — load it only when someone opens it.
// Chess is big too (pieces, animations, chess engine): its own chunk, loaded on first visit.
const ChessPage = lazy(() => import('@/pages/ChessPage/ChessPage').then((m) => ({ default: m.ChessPage })))

export function AppRouter() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<HomeRoute />} />
          <Route
            path="platforma"
            element={
              <RequirePlatformAdmin>
                <PlatformAdminPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="guruhlar"
            element={
              <RequireTeacher>
                <GroupsPage />
              </RequireTeacher>
            }
          />
          <Route
            path="guruhlar/:groupId"
            element={
              <RequireTeacher>
                <GroupDetailPage />
              </RequireTeacher>
            }
          />
          <Route path="oquvchi/:studentId" element={<StudentProfilePage />} />
          <Route path="coin-market" element={<CoinMarketPage />} />
          <Route path="buyurtmalar" element={<OrdersPage />} />
          <Route
            path="sugurta"
            element={
              <RequireSuperAdmin>
                <InsuranceClaimsPage />
              </RequireSuperAdmin>
            }
          />
          <Route path="reyting" element={<LeaderboardPage />} />
          <Route
            path="sozlamalar"
            element={
              <RequireTeacher>
                <SettingsPage />
              </RequireTeacher>
            }
          />
          <Route
            path="teachers-dashboard"
            element={
              <RequireTeacher>
                <TeachersDashboardPage />
              </RequireTeacher>
            }
          />
          <Route
            path="ustozlar"
            element={
              <RequireSuperAdmin>
                <TeachersManagementPage />
              </RequireSuperAdmin>
            }
          />
          <Route path="testlar" element={<TestsPage />} />
          <Route
            path="dars-savol-javob"
            element={
              <RequireStudent>
                <LessonQuizPage />
              </RequireStudent>
            }
          />
          <Route
            path="uy-vazifalari"
            element={
              <HomeworkRoute />
            }
          />
          <Route path="oyinlar" element={<GamesPage />} />
          <Route path="shaxmat" element={<Suspense fallback={null}><ChessPage /></Suspense>} />
          {/* Shaharcha is switched off for now (TOWN_ENABLED): the old link lands on games. */}
          <Route path="oyinlar/shaharcha" element={<Navigate to={ROUTES.GAMES} replace />} />
          <Route path="oyinlar/:gameId" element={<GamePage />} />
          <Route
            path="testlar/:testId"
            element={
              <RequireTeacher>
                <TestDetailPage />
              </RequireTeacher>
            }
          />
          <Route
            path="testlar/:testId/yechish"
            element={
              <RequireStudent>
                <TakeTestPage />
              </RequireStudent>
            }
          />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AnimatePresence>
  )
}
