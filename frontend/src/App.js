import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AppSidebar from './components/AppSidebar';
import StudentLayout from './components/StudentLayout';
import ProtectedRoute, { getRoleHomePath } from './components/ProtectedRoute';
import Login from './pages/Login';
import MentorDashboard from './pages/MentorDashboard';
import MentorProfile from './pages/MentorProfile';
import MenteeList from './pages/MenteeList';
import StudentDossier from './pages/StudentDossier';
import AdminMappings from './pages/AdminMappings';
import AdminDashboard from './pages/AdminDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfile from './pages/student/StudentProfile';
import StudentAcademicProgress from './pages/student/StudentAcademicProgress';
import StudentAchievements from './pages/student/StudentAchievements';
import StudentCareerGoals from './pages/student/StudentCareerGoals';
import StudentDevelopmentPlan from './pages/student/StudentDevelopmentPlan';
import StudentMentor from './pages/student/StudentMentor';
import './App.css';

const HomeRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

const AppLayout = ({ children }) => {
  const { user } = useAuth();
  if (!user) return children;

  return (
    <>
      <Navbar />
      <AppSidebar />
      <main className="app-main-shell">
        <div className="app-main-container">{children}</div>
      </main>
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<HomeRedirect />} />

          {/* Mentor Routes */}
          <Route
            path="/mentor/dashboard"
            element={
              <ProtectedRoute allowedRoles={['mentor']}>
                <AppLayout>
                  <MentorDashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/mentor/profile"
            element={
              <ProtectedRoute allowedRoles={['mentor']}>
                <AppLayout>
                  <MentorProfile />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          {/* Shared Mentor & Admin Dossier Routes */}
          <Route
            path="/mentor/mentees"
            element={
              <ProtectedRoute allowedRoles={['mentor', 'admin']}>
                <AppLayout>
                  <MenteeList />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/mentor/mentees/:studentId"
            element={
              <ProtectedRoute allowedRoles={['mentor', 'admin']}>
                <AppLayout>
                  <StudentDossier />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AppLayout>
                  <AdminDashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/mappings"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AppLayout>
                  <AdminMappings />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          {/* Student Portal Routes (Strictly Read-Only) */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout>
                  <StudentDashboard />
                </StudentLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout>
                  <StudentProfile />
                </StudentLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/academic-progress"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout>
                  <StudentAcademicProgress />
                </StudentLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/achievements"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout>
                  <StudentAchievements />
                </StudentLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/career-goals"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout>
                  <StudentCareerGoals />
                </StudentLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/development-plan"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout>
                  <StudentDevelopmentPlan />
                </StudentLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/mentor"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout>
                  <StudentMentor />
                </StudentLayout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
