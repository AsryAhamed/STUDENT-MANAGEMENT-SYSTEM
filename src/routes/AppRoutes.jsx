import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '../hooks/useAuth';
import ProtectedRoute from '../components/ProtectedRoute';
import Layout from '../components/Layout';

// Pages
import Login from '../pages/Login';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageStudents from '../pages/admin/ManageStudents';
import ManageTeachers from '../pages/admin/ManageTeachers';
import ManageClasses from '../pages/admin/ManageClasses';
import FeeManagement from '../pages/admin/FeeManagement';

// Teacher Pages
import TeacherDashboard from '../pages/teacher/TeacherDashboard';
import MarkAttendance from '../pages/teacher/MarkAttendance';
import EnterMarks from '../pages/teacher/EnterMarks';
import UploadDocuments from '../pages/teacher/UploadDocuments';

// Student Pages
import StudentDashboard from '../pages/student/StudentDashboard';
import ViewAttendance from '../pages/student/ViewAttendance';
import ViewResults from '../pages/student/ViewResults';
import ViewFees from '../pages/student/ViewFees';
import Documents from '../pages/student/Documents';

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <AdminDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <ManageStudents />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/teachers"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <ManageTeachers />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/classes"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <ManageClasses />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/fees"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Layout>
                  <FeeManagement />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Teacher Routes */}
          <Route
            path="/teacher"
            element={
              <ProtectedRoute allowedRoles={['TEACHER']}>
                <Layout>
                  <TeacherDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/attendance"
            element={
              <ProtectedRoute allowedRoles={['TEACHER']}>
                <Layout>
                  <MarkAttendance />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/marks"
            element={
              <ProtectedRoute allowedRoles={['TEACHER']}>
                <Layout>
                  <EnterMarks />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/documents"
            element={
              <ProtectedRoute allowedRoles={['TEACHER']}>
                <Layout>
                  <UploadDocuments />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Student Routes */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout>
                  <StudentDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/attendance"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout>
                  <ViewAttendance />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/results"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout>
                  <ViewResults />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/fees"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout>
                  <ViewFees />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/documents"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout>
                  <Documents />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Redirect root to login */}
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default AppRoutes;