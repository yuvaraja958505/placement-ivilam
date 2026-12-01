import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Header } from '../components/common/Header';
import { Sidebar } from '../components/common/Sidebar';

// Auth Pages
import { AdminLogin } from '../pages/auth/AdminLogin';
import { UserLogin } from '../pages/auth/UserLogin';
import { InviteRegister } from '../pages/auth/InviteRegister';

// Dashboard & Module Pages
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { HierarchyMonitor } from '../pages/admin/HierarchyMonitor';
import { StaffManagement } from '../pages/admin/StaffManagement';
import { CollegesPage } from '../pages/shared/CollegesPage';
import { TrainersPage } from '../pages/shared/TrainersPage';
import { StudentsPage } from '../pages/shared/StudentsPage';
import { KYCManagementPage } from '../pages/kyc/KYCManagementPage';
import { PlacementDrivesPage } from '../pages/placements/PlacementDrivesPage';
import { CareerManagementPage } from '../pages/careers/CareerManagementPage';
import { ReportsPage } from '../pages/reports/ReportsPage';
import { ActivityLogsPage } from '../pages/settings/ActivityLogsPage';

// Admin Pages
import { AdminFeedbackPage } from '../pages/admin/AdminFeedbackPage';
import { AdminCounsellingPage } from '../pages/admin/AdminCounsellingPage';
import { ImportExcelPage } from '../pages/admin/ImportExcelPage';

// College Pages
import { CollegeDashboard } from '../pages/college/CollegeDashboard';

// Trainer Pages
import { TrainerDashboard } from '../pages/trainer/TrainerDashboard';

// Student Pages
import { StudentDashboard } from '../pages/student/StudentDashboard';
import { StudentProfilePage } from '../pages/student/StudentProfilePage';
import { StudentFormsPage } from '../pages/student/StudentFormsPage';
import { StudentCounsellingPage } from '../pages/student/StudentCounsellingPage';
import { StudentWalletPage } from '../pages/student/StudentWalletPage';
import { StudentMailPage } from '../pages/student/StudentMailPage';

// Layout Container Wrapper
const DashboardLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Close mobile sidebar automatically on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header
        onToggleMobileMenu={() => setMobileMenuOpen(prev => !prev)}
        isMobileMenuOpen={mobileMenuOpen}
      />
      <div className="flex flex-1 relative min-h-0">
        <Sidebar
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
        <main className="flex-1 overflow-x-hidden min-w-0 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

// Protected Route Guard
const RequireAuth = ({ allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-xs text-slate-500 font-semibold">Authenticating user session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  return <DashboardLayout />;
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public & Auth Routes */}
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/login" element={<UserLogin />} />
      <Route path="/register/:role/:token" element={<InviteRegister />} />

      {/* Admin Scoped Routes */}
      <Route element={<RequireAuth allowedRoles={['admin']} />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/hierarchy" element={<HierarchyMonitor />} />
        <Route path="/admin/staff" element={<StaffManagement />} />
        <Route path="/admin/colleges" element={<CollegesPage />} />
        <Route path="/admin/trainers" element={<TrainersPage />} />
        <Route path="/admin/students" element={<StudentsPage />} />
        <Route path="/admin/import-excel" element={<ImportExcelPage />} />
        <Route path="/admin/placements" element={<PlacementDrivesPage />} />
        <Route path="/admin/careers" element={<CareerManagementPage />} />
        <Route path="/admin/kyc" element={<KYCManagementPage />} />
        <Route path="/admin/feedbacks" element={<AdminFeedbackPage />} />
        <Route path="/admin/counselling" element={<AdminCounsellingPage />} />
        <Route path="/admin/forms/feedback" element={<AdminFeedbackPage />} />
        <Route path="/admin/forms/counselling" element={<AdminCounsellingPage />} />
        <Route path="/admin/reports" element={<ReportsPage />} />
        <Route path="/admin/activity-logs" element={<ActivityLogsPage />} />
      </Route>

      {/* Staff Scoped Routes */}
      <Route element={<RequireAuth allowedRoles={['staff']} />}>
        <Route path="/staff/dashboard" element={<AdminDashboard />} />
        <Route path="/staff/colleges" element={<CollegesPage />} />
        <Route path="/staff/trainers" element={<TrainersPage />} />
        <Route path="/staff/students" element={<StudentsPage />} />
        <Route path="/staff/placements" element={<PlacementDrivesPage />} />
        <Route path="/staff/kyc" element={<KYCManagementPage />} />
        <Route path="/staff/feedbacks" element={<AdminFeedbackPage />} />
        <Route path="/staff/counselling" element={<AdminCounsellingPage />} />
        <Route path="/staff/forms/counselling" element={<AdminCounsellingPage />} />
        <Route path="/staff/reports" element={<ReportsPage />} />
      </Route>

      {/* College Scoped Routes */}
      <Route element={<RequireAuth allowedRoles={['college']} />}>
        <Route path="/college/dashboard" element={<CollegeDashboard />} />
        <Route path="/college/trainers" element={<TrainersPage />} />
        <Route path="/college/students" element={<StudentsPage />} />
        <Route path="/college/placements" element={<PlacementDrivesPage />} />
        <Route path="/college/kyc" element={<KYCManagementPage />} />
        <Route path="/college/feedbacks" element={<AdminFeedbackPage />} />
        <Route path="/college/counselling" element={<AdminCounsellingPage />} />
        <Route path="/college/forms/counselling" element={<AdminCounsellingPage />} />
        <Route path="/college/reports" element={<ReportsPage />} />
      </Route>

      {/* Trainer Scoped Routes */}
      <Route element={<RequireAuth allowedRoles={['trainer']} />}>
        <Route path="/trainer/dashboard" element={<TrainerDashboard />} />
        <Route path="/trainer/profile" element={<StudentProfilePage activeSubTab="profile" />} />
        <Route path="/trainer/students" element={<StudentsPage />} />
        <Route path="/trainer/student-registration" element={<StudentsPage />} />
        <Route path="/trainer/feedbacks" element={<AdminFeedbackPage />} />
        <Route path="/trainer/counselling" element={<AdminCounsellingPage />} />
        <Route path="/trainer/forms/counselling" element={<AdminCounsellingPage />} />
        <Route path="/trainer/placements" element={<PlacementDrivesPage />} />
        <Route path="/trainer/careers" element={<CareerManagementPage />} />
        <Route path="/trainer/kyc" element={<StudentProfilePage activeSubTab="kyc" />} />
        <Route path="/trainer/password" element={<StudentProfilePage activeSubTab="password" />} />
      </Route>

      {/* Student Scoped Routes */}
      <Route element={<RequireAuth allowedRoles={['student']} />}>
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/profile" element={<StudentProfilePage activeSubTab="profile" />} />
        <Route path="/student/placements" element={<PlacementDrivesPage />} />
        <Route path="/student/careers" element={<CareerManagementPage />} />
        <Route path="/student/forms" element={<StudentFormsPage activeFormTab="feedback" />} />
        <Route path="/student/forms/feedback" element={<StudentFormsPage activeFormTab="feedback" />} />
        <Route path="/student/forms/counselling" element={<StudentCounsellingPage />} />
        <Route path="/student/forms/registration" element={<StudentFormsPage activeFormTab="registration" />} />
        <Route path="/student/colleges" element={<CollegesPage />} />
        <Route path="/student/kyc" element={<StudentProfilePage activeSubTab="kyc" />} />
        <Route path="/student/password" element={<StudentProfilePage activeSubTab="password" />} />
        <Route path="/student/wallet" element={<StudentWalletPage />} />
        <Route path="/student/mail" element={<StudentMailPage />} />
      </Route>

      {/* Default Catch-all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};
