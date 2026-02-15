
import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase, getProfile } from './lib/supabaseClient';
import { UserProfile, UserRole } from './types';
import AuthHub from './components/AuthHub';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import TeacherBatchDetail from './pages/TeacherBatchDetail';
import TeacherAttendance from './pages/TeacherAttendance';
import TeacherExams from './pages/TeacherExams';
import TeacherExamDetail from './pages/TeacherExamDetail';
import TeacherClassTopics from './pages/TeacherClassTopics';
import TeacherHomeworkCheck from './pages/TeacherHomeworkCheck';
import ParentDashboard from './pages/ParentDashboard';
import TestSupabase from './pages/TestSupabase';
import { ShieldAlert, AlertTriangle, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Diagnostic route logger
  useEffect(() => {
    console.log("ROUTE_LOADED:", window.location.pathname + window.location.hash);
  }, []);

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data } = await getProfile(userId);
      if (data) {
        // Simple subscription check for non-super admins
        if (data.role !== 'SUPER_ADMIN') {
          if (data.institute && data.institute.status !== 'ACTIVE') {
            console.warn("INSTITUTE_SUSPENDED: Redirecting to login...");
            if (supabase) await supabase.auth.signOut();
            setProfile(null);
            setUser(null);
            setLoading(false);
            return;
          }
        }
        setProfile(data);
      }
    } catch (e) {
      console.error("PROFILE_FETCH_ERROR:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const checkAuth = async () => {
      const cmRole = localStorage.getItem('cm_role');

      // 1. Check Custom Teacher Session
      if (cmRole === 'TEACHER') {
        const teacherId = localStorage.getItem('cm_teacher_id');
        const instId = localStorage.getItem('cm_institute_id');
        if (teacherId && instId) {
          console.log("APP_INIT: Teacher Session Found", teacherId);
          setProfile({
            role: 'TEACHER',
            user_id: teacherId,
            institute_id: instId,
            full_name: localStorage.getItem('cm_teacher_name') || 'Teacher',
            status: 'ACTIVE'
          });
          setUser({ id: teacherId, email: localStorage.getItem('cm_teacher_email') });
          setLoading(false);
          return;
        }
      }

      // 2. Check Custom Parent Session
      if (cmRole === 'PARENT') {
        const parentData = localStorage.getItem('parent_session');
        if (parentData) {
          try {
            const session = JSON.parse(parentData);
            console.log("APP_INIT: Parent Session Found", session.student_id);
            setProfile({
              role: 'PARENT',
              user_id: session.student_id,
              institute_id: session.institute_id,
              full_name: session.parent_name,
              status: 'ACTIVE'
            });
            setUser({ id: session.student_id, email: session.parent_email });
            setLoading(false);
            return;
          } catch (e) {
            console.error("APP_INIT: Invalid parent session", e);
            localStorage.removeItem('parent_session');
            localStorage.removeItem('cm_role');
          }
        }
      }

      // 3. Standard Supabase Auth (Owner, SuperAdmin)
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
        await fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser(session.user);
        fetchProfile(session.user.id);
      } else {
        // Don't clear custom roles if they are active
        const role = localStorage.getItem('cm_role');
        if (role !== 'TEACHER' && role !== 'PARENT') {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Initializing Identity...</p>
      </div>
    );
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={!user ? <AuthHub /> : <RoleRedirect profile={profile} />} />
        <Route path="/test-supabase" element={<TestSupabase />} />
        
        {/* Super Admin Dashboard */}
        <Route path="/super/*" element={
          <ProtectedRoute profile={profile} requiredRoles={['SUPER_ADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        } />

        {/* Owner Dashboard */}
        <Route path="/owner/*" element={
          <ProtectedRoute profile={profile} requiredRoles={['OWNER']}>
            <OwnerDashboard />
          </ProtectedRoute>
        } />

        {/* Teacher Dashboard & Modules */}
        <Route path="/teacher" element={
          <ProtectedRoute profile={profile} requiredRoles={['TEACHER']}>
            <TeacherDashboard />
          </ProtectedRoute>
        } />
        <Route path="/teacher/batch/:id" element={
          <ProtectedRoute profile={profile} requiredRoles={['TEACHER']}>
            <TeacherBatchDetail />
          </ProtectedRoute>
        } />
        <Route path="/teacher/batch/:batchId/topics" element={
          <ProtectedRoute profile={profile} requiredRoles={['TEACHER']}>
            <TeacherClassTopics />
          </ProtectedRoute>
        } />
        <Route path="/teacher/batch/:batchId/topic/:topicId/homework" element={
          <ProtectedRoute profile={profile} requiredRoles={['TEACHER']}>
            <TeacherHomeworkCheck />
          </ProtectedRoute>
        } />
        <Route path="/teacher/attendance/:batchId" element={
          <ProtectedRoute profile={profile} requiredRoles={['TEACHER']}>
            <TeacherAttendance />
          </ProtectedRoute>
        } />
        <Route path="/teacher/exams/:batchId" element={
          <ProtectedRoute profile={profile} requiredRoles={['TEACHER']}>
            <TeacherExams />
          </ProtectedRoute>
        } />
        <Route path="/teacher/exam/:id" element={
          <ProtectedRoute profile={profile} requiredRoles={['TEACHER']}>
            <TeacherExamDetail />
          </ProtectedRoute>
        } />

        {/* Parent Dashboard */}
        <Route path="/parent" element={
          <ProtectedRoute profile={profile} requiredRoles={['PARENT']}>
            <ParentDashboard />
          </ProtectedRoute>
        } />

        {/* Catch-all 404 */}
        <Route path="*" element={
          <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-12 text-center">
            <AlertTriangle className="w-16 h-16 text-slate-300 mb-6" />
            <h1 className="text-4xl font-black text-slate-900 mb-2">404</h1>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mb-8">Navigation Lost</p>
            <button onClick={() => window.location.href = '/'} className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 transition-all active:scale-95">Return to Hub</button>
          </div>
        } />
      </Routes>
    </HashRouter>
  );
};

const RoleRedirect: React.FC<{ profile: UserProfile | null }> = ({ profile }) => {
  if (!profile) return <AuthHub />;
  switch (profile.role) {
    case 'SUPER_ADMIN': return <Navigate to="/super" replace />;
    case 'OWNER': return <Navigate to="/owner/batches" replace />;
    case 'TEACHER': return <Navigate to="/teacher" replace />;
    case 'PARENT': return <Navigate to="/parent" replace />;
    default: return <Navigate to="/" replace />;
  }
};

const ProtectedRoute: React.FC<{ profile: UserProfile | null; requiredRoles: UserRole[]; children: React.ReactNode }> = ({ profile, requiredRoles, children }) => {
  if (!profile) return <Navigate to="/" replace />;
  if (!requiredRoles.includes(profile.role)) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 p-6 text-center">
        <ShieldAlert className="w-16 h-16 text-red-500 mb-6" />
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Restricted Access</h1>
        <p className="text-slate-500 text-sm mb-8">You are logged in as {profile.role} which doesn't have permission for this area.</p>
        <button onClick={() => window.location.href = '/'} className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold transition-all shadow-lg active:scale-95">Switch Account</button>
      </div>
    );
  }
  return <>{children}</>;
};

export default App;
