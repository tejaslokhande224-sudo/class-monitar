import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { teacherAuth, TeacherSession } from '../lib/teacherAuth';
import { Batch } from '../types';
import { 
  LogOut, 
  Calendar, 
  RefreshCw, 
  Shield, 
  ChevronRight,
  AlertCircle,
  Layers,
  SearchX,
  BookOpen,
  User,
  Clock
} from 'lucide-react';

export default function TeacherDashboard() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [session, setSession] = useState<TeacherSession | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    console.log("ROUTE_LOADED: Teacher Dashboard");
    const currentSession = teacherAuth.getSession();
    if (!currentSession) {
      setSession(null);
      setLoading(false);
      return;
    }
    setSession(currentSession);
    fetchBatches(currentSession.teacher_id);
  }, []);

  const fetchBatches = async (teacherId: string) => {
    setLoading(true);
    try {
      const { data: maps, error: mapErr } = await supabase
        .from('batch_teachers')
        .select('batch_id')
        .eq('teacher_id', teacherId);

      if (mapErr) throw mapErr;

      if (maps && maps.length > 0) {
        const batchIds = maps.map(m => m.batch_id);
        const { data: batchList, error: batchErr } = await supabase
          .from('batches')
          .select('*')
          .in('id', batchIds)
          .order('name');
        if (batchErr) throw batchErr;
        setBatches(batchList || []);
      } else setBatches([]);
    } catch (err) {
      console.error("BATCH_FETCH_CRITICAL_ERROR:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    teacherAuth.logout();
    navigate("/");
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <RefreshCw className="w-10 h-10 animate-spin text-indigo-600" />
        <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Syncing Classroom Data...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-10 sm:p-12 rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-md w-full">
          <AlertCircle className="w-16 h-16 text-amber-500 mx-auto mb-6" />
          <h2 className="text-2xl font-black text-slate-900 mb-2 leading-none uppercase tracking-tight">Access Restricted</h2>
          <p className="text-slate-400 font-medium mb-8 leading-relaxed text-sm">Authentication verified failed. Please reconnect via the main identity hub.</p>
          <button onClick={() => navigate('/')} className="w-full h-14 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">Go to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col safe-pt safe-pb">
      <header className="bg-white border-b h-20 sm:h-24 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/90">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-xl shadow-indigo-100 shrink-0">
            <Shield className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 leading-none truncate">Faculty Hub</h1>
            <p className="text-[9px] sm:text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shrink-0"></span> <span className="truncate">{session.full_name}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="text-right hidden md:block">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Academic Unit</p>
            <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{session.subject || 'Staff'}</p>
          </div>
          <button onClick={handleLogout} className="p-3 sm:p-4 bg-red-50 text-red-600 rounded-2xl hover:bg-red-600 hover:text-white transition-all shadow-sm active:scale-90 border border-red-100">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="p-4 sm:p-8 max-w-7xl mx-auto w-full flex-1 space-y-8 sm:space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black text-slate-900 leading-none uppercase tracking-tight">Batch Directory</h2>
            <p className="text-slate-400 font-bold text-sm mt-3 uppercase tracking-widest flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" /> Active Classroom Assignments
            </p>
          </div>
          <div className="md:hidden pt-4 border-t border-slate-100 flex items-center justify-between bg-white/50 p-4 rounded-2xl">
            <div><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Domain</p><p className="text-xs font-black text-slate-800">{session.subject || 'Faculty'}</p></div>
            <div className="w-px h-8 bg-slate-200"></div>
            <div><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Count</p><p className="text-xs font-black text-slate-800">{batches.length} Batches</p></div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {batches.map(batch => (
            <div 
              key={batch.id} 
              onClick={() => navigate(`/teacher/batch/${batch.id}`)}
              className="bg-white rounded-[2.5rem] p-8 sm:p-10 border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 cursor-pointer group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-12 bg-indigo-50/50 rounded-bl-[100px] -mr-12 -mt-12 group-hover:bg-indigo-600 transition-all duration-500">
                 <ChevronRight className="w-6 h-6 text-indigo-200 group-hover:text-white transition-colors" />
              </div>
              
              <div className="flex justify-between items-start mb-8">
                <div className="p-4 bg-indigo-50 text-indigo-600 rounded-[1.5rem] group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                  <Layers className="w-7 h-7" />
                </div>
              </div>

              <h3 className="text-2xl font-black text-slate-900 mb-3 group-hover:text-indigo-600 transition-colors leading-tight">{batch.name}</h3>
              
              <div className="flex flex-wrap gap-1.5 mb-8">
                {batch.days.map(d => (
                  <span key={d} className="px-3 py-1 bg-slate-50 text-slate-400 text-[9px] font-black uppercase rounded-lg border border-slate-100 group-hover:border-indigo-100 group-hover:bg-white transition-colors tracking-widest">{d}</span>
                ))}
              </div>

              <div className="pt-6 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <Clock className="w-4 h-4 text-indigo-300" /> {batch.start_time} - {batch.end_time}
                </div>
                <div className="flex items-center gap-2 text-indigo-600 text-[10px] font-black uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0">
                  Enter Portal <BookOpen className="w-4 h-4" />
                </div>
              </div>
            </div>
          ))}

          {batches.length === 0 && (
            <div className="col-span-full py-32 text-center bg-white border-2 border-dashed border-slate-100 rounded-[3rem] shadow-inner px-8">
              <SearchX className="w-20 h-20 text-slate-100 mx-auto mb-6" />
              <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tight">No Assignments Found</h3>
              <p className="text-slate-400 max-w-sm mx-auto leading-relaxed font-medium text-sm">
                Your profile is not yet linked to any active batch rosters. Please contact the institute owner to activate your classes.
              </p>
            </div>
          )}
        </div>
      </main>

      <footer className="p-8 sm:p-12 text-center border-t bg-white mt-auto">
        <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.5em]">Monitor Pro • Professional Faculty Suite</p>
      </footer>
    </div>
  );
}