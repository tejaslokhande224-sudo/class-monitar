import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { teacherAuth } from '../lib/teacherAuth';
import { UserRole } from '../types';
import { ShieldCheck, School, GraduationCap, Users, LogIn, AlertCircle } from 'lucide-react';

const AuthHub: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('OWNER');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const roles: { id: UserRole; label: string; icon: any; color: string }[] = [
    { id: 'SUPER_ADMIN', label: 'Admin', icon: ShieldCheck, color: 'indigo' },
    { id: 'OWNER', label: 'Owner', icon: School, color: 'blue' },
    { id: 'TEACHER', label: 'Faculty', icon: GraduationCap, color: 'green' },
    { id: 'PARENT', label: 'Parent', icon: Users, color: 'amber' },
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setError("Database connection is not configured.");
      return;
    }
    setLoading(true);
    setError(null);

    const emailInput = email.trim().toLowerCase();
    const passwordInput = password.trim();

    if (selectedRole === 'TEACHER') {
      try {
        const session = await teacherAuth.login(emailInput, passwordInput);
        if (session) {
          navigate("/teacher");
          window.location.reload(); 
          return;
        } else {
          setError("Invalid email or password for teacher.");
        }
      } catch (err: any) {
        setError(err.message || "An error occurred during login.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (selectedRole === 'PARENT') {
      try {
        const { data: student, error: fetchError } = await supabase
          .from('students')
          .select('id, institute_id, full_name, parent_name, parent_phone, parent_email, parent_password, status')
          .eq('parent_email', emailInput)
          .maybeSingle();

        if (fetchError || !student) {
          setError("Parent record not found.");
          setLoading(false);
          return;
        }

        if (student.status !== 'ACTIVE') {
          setError("Parent account is currently inactive.");
          setLoading(false);
          return;
        }

        if ((student.parent_password || '').trim() !== passwordInput) {
          setError("Invalid login credentials.");
          setLoading(false);
          return;
        }

        const session = {
          role: "PARENT",
          student_id: student.id,
          institute_id: student.institute_id,
          student_name: student.full_name,
          parent_name: student.parent_name,
          parent_phone: student.parent_phone,
          parent_email: student.parent_email,
          logged_in_at: new Date().toISOString()
        };

        localStorage.setItem("parent_session", JSON.stringify(session));
        localStorage.setItem("cm_role", "PARENT");
        navigate("/parent");
        window.location.reload();
        return;
      } catch (err: any) {
        setError(err.message || "An error occurred during parent login.");
      } finally {
        setLoading(false);
      }
      return;
    }

    const { error: authError } = await supabase.auth.signInWithPassword({ 
      email: emailInput, 
      password: passwordInput 
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 safe-pt safe-pb">
      <div className="max-w-[480px] w-full bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        <div className="bg-indigo-600 px-6 py-10 text-white text-center">
          <h1 className="text-3xl font-black tracking-tight">Monitor Pro</h1>
          <p className="mt-2 text-indigo-100 font-medium text-sm">Institutional Hub v2.6.0</p>
        </div>

        <div className="px-6 py-8 sm:px-10">
          <div className="flex flex-wrap gap-2 mb-8 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
            {roles.map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => setSelectedRole(role.id)}
                className={`flex-1 min-w-[60px] flex flex-col items-center justify-center py-3 px-1 rounded-xl transition-all duration-300 ${
                  selectedRole === role.id
                    ? 'bg-white shadow-lg shadow-indigo-100 text-indigo-600 border border-indigo-50'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <role.icon className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-black uppercase tracking-wider">{role.label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Identity Access</label>
              <input
                type="email"
                required
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 px-5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-600/10 focus:border-indigo-600 outline-none transition-all disabled:opacity-50 font-medium"
                placeholder={selectedRole === 'PARENT' ? "Parent Email" : "Staff Email"}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Secure Passkey</label>
              <input
                type="password"
                required
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 px-5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-600/10 focus:border-indigo-600 outline-none transition-all disabled:opacity-50 font-medium"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="p-4 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100 flex items-start gap-3 animate-in fade-in duration-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-3 bg-indigo-600 text-white font-black h-14 rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 active:scale-[0.98] uppercase text-xs tracking-[0.1em]"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  <span>Authenticate as {selectedRole.replace('_', ' ')}</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="px-10 py-6 bg-slate-50 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
            Institutional Grade Security Enabled
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthHub;