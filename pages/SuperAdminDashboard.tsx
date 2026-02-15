
import React, { useState, useEffect } from 'react';
import { supabase, getProfile } from '../lib/supabaseClient';
import { Institute, UserProfile } from '../types';
import { 
  Building2, 
  ShieldAlert, 
  Plus, 
  Loader2, 
  ToggleLeft, 
  ToggleRight, 
  Clock,
  UserPlus,
  Mail,
  Lock,
  User,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

const SuperAdminDashboard: React.FC = () => {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Form State
  const [instituteName, setInstituteName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');

  useEffect(() => {
    fetchInstitutes();
    fetchCurrentUserProfile();
  }, []);

  const fetchCurrentUserProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await getProfile(user.id);
      if (data) setCurrentUserProfile(data);
    }
  };

  const fetchInstitutes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('institutes')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setInstitutes(data);
    if (error) console.error('Error fetching institutes:', error);
    setLoading(false);
  };

  const handleCreateInstituteWithOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!currentUserProfile) {
      setAuthError("Verifying authorization... please wait.");
      return;
    }

    // Strict Security Rule: Only SUPER_ADMIN allowed
    if (currentUserProfile.role !== 'SUPER_ADMIN') {
      setAuthError(`Unauthorized: This action requires Super Admin privileges.`);
      return;
    }

    if (!instituteName.trim() || !ownerEmail.trim() || !ownerPassword.trim() || !ownerName.trim()) {
      alert("Please fill all fields");
      return;
    }

    setCreating(true);
    try {
      const { data: instData, error: instError } = await supabase
        .from('institutes')
        .insert([{ 
          name: instituteName.trim(), 
          status: 'ACTIVE' 
        }])
        .select()
        .single();

      if (instError) throw instError;
      const instituteId = instData.id;

      const { data: authData, error: signupError } = await supabase.auth.signUp({
        email: ownerEmail,
        password: ownerPassword,
        options: {
          data: {
            full_name: ownerName,
          }
        }
      });

      if (signupError) {
        await supabase.from('institutes').delete().eq('id', instituteId);
        throw signupError;
      }

      if (!authData.user) throw new Error("Failed to create auth user");

      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
          user_id: authData.user.id,
          role: 'OWNER',
          institute_id: instituteId,
          full_name: ownerName,
          status: 'ACTIVE'
        }]);

      if (profileError) throw profileError;

      setInstituteName('');
      setOwnerName('');
      setOwnerEmail('');
      setOwnerPassword('');
      alert('Institute and Owner account deployed successfully.');
      await fetchInstitutes();
    } catch (err: any) {
      setAuthError(err.message || 'Deployment operation failed');
    } finally {
      setCreating(false);
    }
  };

  const toggleStatus = async (inst: Institute) => {
    const newStatus = inst.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const { error } = await supabase
      .from('institutes')
      .update({ status: newStatus })
      .eq('id', inst.id);
    
    if (!error) {
      setInstitutes(institutes.map(i => i.id === inst.id ? { ...i, status: newStatus as any } : i));
    } else {
      alert('Failed to update status');
    }
  };

  return (
    <div className="flex h-screen bg-slate-50">
      <div className="w-72 bg-slate-900 text-white flex flex-col shadow-2xl">
        <div className="p-8 border-b border-slate-800">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold">Super Portal</h2>
          </div>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">System Management</p>
        </div>
        <nav className="flex-1 p-6 space-y-2">
          <button className="w-full text-left px-4 py-3 bg-indigo-600/10 text-indigo-400 border border-indigo-600/20 rounded-xl flex items-center gap-3 transition-all">
            <Building2 className="w-5 h-5" />
            <span className="font-semibold">Institutes</span>
          </button>
        </nav>
        <div className="p-6 border-t border-slate-800">
          <button 
            onClick={() => supabase.auth.signOut()} 
            className="w-full py-3 bg-slate-800 hover:bg-red-900/40 hover:text-red-400 rounded-xl text-sm font-bold transition-all border border-slate-700"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-10">
          <div>
            <h1 className="text-2xl font-black text-slate-800">Platform Control</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs uppercase">
              {currentUserProfile?.role.charAt(0) || 'SA'}
            </div>
            <span className="text-sm font-bold text-slate-700 uppercase tracking-wider">{currentUserProfile?.role || 'Super Admin'}</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-10 space-y-10">
          <section className="bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-10 py-8 bg-indigo-600 text-white">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <UserPlus className="w-6 h-6" /> Register New Institute
              </h2>
            </div>

            <form onSubmit={handleCreateInstituteWithOwner} className="p-10">
              {authError && (
                <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p className="text-sm font-bold">{authError}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Organization Info</h3>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required 
                      value={instituteName} 
                      onChange={e => setInstituteName(e.target.value)} 
                      className="w-full h-14 pl-12 pr-6 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none"
                      placeholder="Institute Name"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Owner Account</h3>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required 
                      value={ownerName} 
                      onChange={e => setOwnerName(e.target.value)} 
                      className="w-full h-14 pl-12 pr-6 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none"
                      placeholder="Full Name"
                    />
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required 
                      type="email"
                      value={ownerEmail} 
                      onChange={e => setOwnerEmail(e.target.value)} 
                      className="w-full h-14 pl-12 pr-6 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none"
                      placeholder="Email Address"
                    />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required 
                      type="password"
                      value={ownerPassword} 
                      onChange={e => setOwnerPassword(e.target.value)} 
                      className="w-full h-14 pl-12 pr-6 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none"
                      placeholder="Security Password"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-10 border-t border-slate-100 flex justify-end">
                <button 
                  type="submit" 
                  disabled={creating} 
                  className="h-14 px-12 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center gap-3"
                >
                  {creating ? <Loader2 className="w-6 h-6 animate-spin" /> : <><CheckCircle2 className="w-6 h-6" /> Deploy Institute</>}
                </button>
              </div>
            </form>
          </section>

          <section className="bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">Deployed Institutes</h3>
              <button onClick={fetchInstitutes} className="text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-xl transition-all">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b text-[10px] uppercase font-black text-slate-400 tracking-widest">
                  <tr>
                    <th className="px-10 py-5">Entity</th>
                    <th className="px-10 py-5">Created</th>
                    <th className="px-10 py-5">Status</th>
                    <th className="px-10 py-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {institutes.map(inst => (
                    <tr key={inst.id} className="hover:bg-slate-50/80">
                      <td className="px-10 py-6 font-bold text-slate-800">{inst.name}</td>
                      <td className="px-10 py-6 text-sm text-slate-500">
                        {new Date(inst.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-10 py-6">
                        <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase ${
                          inst.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {inst.status}
                        </span>
                      </td>
                      <td className="px-10 py-6 text-right">
                        <button 
                          onClick={() => toggleStatus(inst)}
                          className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${
                            inst.status === 'ACTIVE' ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
                          }`}
                        >
                          {inst.status === 'ACTIVE' ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
