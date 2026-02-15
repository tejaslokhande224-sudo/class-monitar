import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { 
  Bell, 
  Calendar, 
  User, 
  LogOut, 
  Loader2, 
  BookOpen, 
  ClipboardList, 
  CheckCircle2, 
  XCircle, 
  HelpCircle,
  Clock,
  MessageSquare,
  ShieldCheck
} from 'lucide-react';

const ParentDashboard: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [activeStudent, setActiveStudent] = useState<any>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [homework, setHomework] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const sessionStr = localStorage.getItem("parent_session");
      if (!sessionStr) { navigate("/"); return; }
      const session = JSON.parse(sessionStr);
      const { data: kids, error: kidsError } = await supabase.from('students').select('*').eq('parent_email', session.parent_email);
      if (kidsError) throw kidsError;
      if (kids && kids.length > 0) {
        setStudents(kids);
        const currentKid = kids.find(k => k.id === session.student_id) || kids[0];
        setActiveStudent(currentKid);
        await fetchStudentStats(currentKid.id);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchStudentStats = async (studentId: string) => {
    const { data: att } = await supabase.from('attendance').select('*').eq('student_id', studentId).order('date', { ascending: false });
    if (att) setAttendance(att);
    try {
      const { data: batchLinks } = await supabase.from('batch_students').select('batch_id').eq('student_id', studentId);
      const batchIds = batchLinks?.map(bl => bl.batch_id) || [];
      if (batchIds.length > 0) {
        const { data: topics } = await supabase.from('class_topics').select('*, batches(name)').in('batch_id', batchIds).order('class_date', { ascending: false });
        if (topics) {
          const { data: statuses } = await supabase.from('homework_status').select('*').eq('student_id', studentId).in('topic_id', topics.map(t => t.id));
          const merged = topics.map(t => ({ ...t, statusRecord: statuses?.find(s => s.topic_id === t.id) }));
          setHomework(merged);
        }
      } else setHomework([]);
    } catch (err) { console.error(err); }
  };

  const handleLogout = () => {
    localStorage.removeItem("parent_session");
    localStorage.removeItem("cm_role");
    window.location.href = "/";
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 gap-4">
        <Loader2 className="w-10 h-10 text-amber-600 animate-spin" />
        <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Accessing Family Records...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 safe-pt safe-pb">
      <header className="bg-white border-b h-20 sm:h-24 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/90">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="p-3 bg-amber-600 text-white rounded-2xl shadow-xl shadow-amber-100 shrink-0">
            <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 leading-none truncate">Parent Hub</h1>
            <p className="text-[9px] sm:text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5 flex items-center gap-1.5 truncate">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shrink-0"></span> Monitoring Active
            </p>
          </div>
        </div>
        <button onClick={handleLogout} className="p-3 sm:p-4 bg-red-50 text-red-600 rounded-2xl hover:bg-red-600 hover:text-white transition-all shadow-sm active:scale-90 border border-red-100">
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-8 space-y-10">
        {/* Student Selector - Mobile Optimized */}
        <div className="flex flex-wrap gap-3">
          {students.map(s => (
            <button 
              key={s.id}
              onClick={() => { setActiveStudent(s); fetchStudentStats(s.id); }}
              className={`flex-1 sm:flex-none px-6 py-4 rounded-[1.5rem] flex items-center gap-4 transition-all duration-300 border ${
                activeStudent?.id === s.id 
                  ? 'bg-amber-600 text-white shadow-xl shadow-amber-100 scale-105 border-transparent' 
                  : 'bg-white text-slate-500 border-slate-100 hover:border-amber-200'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shadow-sm ${activeStudent?.id === s.id ? 'bg-white/20' : 'bg-amber-50 text-amber-600'}`}>{s.full_name.charAt(0)}</div>
              <div className="text-left min-w-0">
                <p className="font-black leading-tight truncate">{s.full_name}</p>
                <p className={`text-[9px] font-black uppercase tracking-widest mt-1 truncate ${activeStudent?.id === s.id ? 'text-amber-100' : 'text-slate-300'}`}>ID: {s.id.slice(0,6)}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10">
          <div className="lg:col-span-2 space-y-10">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-12 bg-green-50 rounded-bl-full -mr-12 -mt-12 opacity-40 group-hover:opacity-100 transition-all"></div>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4">Attendance Yield</p>
                <div className="flex items-end gap-3 relative z-10">
                  <span className="text-5xl font-black text-slate-800">{attendance.length > 0 ? Math.round((attendance.filter(a => a.status === 'P' || a.status === 'PRESENT').length / attendance.length) * 100) : 0}%</span>
                  <span className="text-green-600 text-[10px] font-black mb-2 uppercase tracking-widest bg-green-50 px-3 py-1 rounded-xl shadow-sm border border-green-100">Verified</span>
                </div>
              </div>
              <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-12 bg-amber-50 rounded-bl-full -mr-12 -mt-12 opacity-40 group-hover:opacity-100 transition-all"></div>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4">Module Updates</p>
                <div className="flex items-end gap-3 relative z-10">
                  <span className="text-5xl font-black text-slate-800">{homework.length}</span>
                  <span className="text-amber-600 text-[10px] font-black mb-2 uppercase tracking-widest bg-amber-50 px-3 py-1 rounded-xl shadow-sm border border-amber-100">Recorded</span>
                </div>
              </div>
            </div>

            {/* Class Updates Section */}
            <section className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3"><BookOpen className="w-6 h-6 text-amber-500" /> Lesson Tracker</h2>
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest hidden xs:block">Timeline View</span>
              </div>
              
              <div className="space-y-6">
                {homework.map(item => {
                  const status = item.statusRecord?.status || 'PENDING';
                  return (
                    <div key={item.id} className="bg-white p-8 sm:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-2xl transition-all duration-300">
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
                        <div className="flex-1 space-y-6">
                          <div className="flex items-center gap-4">
                            <span className="px-4 py-1.5 bg-amber-50 text-amber-600 text-[10px] font-black uppercase rounded-xl tracking-widest border border-amber-100">
                              {new Date(item.class_date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                            </span>
                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">BATCH: <span className="text-slate-800">{item.batches?.name}</span></span>
                          </div>
                          <h3 className="text-2xl font-black text-slate-900 leading-tight group-hover:text-amber-600 transition-colors">{item.topic_title}</h3>
                          {item.topic_description && <p className="text-sm text-slate-500 font-medium leading-relaxed italic bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">{item.topic_description}</p>}
                          <div className="pt-6 border-t border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><ClipboardList className="w-4 h-4 text-amber-500" /> Assessment Task</p>
                            <p className="text-sm font-black text-slate-700 leading-relaxed">{item.homework || "No assigned homework reported."}</p>
                          </div>
                        </div>

                        <div className="flex flex-col items-start lg:items-end gap-4 min-w-[160px] shrink-0">
                           <div className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl transition-all ${
                             status === 'DONE' ? 'bg-green-600 text-white shadow-green-100' : 
                             status === 'NOT_DONE' ? 'bg-red-600 text-white shadow-red-100' : 'bg-amber-500 text-white shadow-amber-100'
                           }`}>
                             {status === 'DONE' && <CheckCircle2 className="w-4 h-4" />}
                             {status === 'NOT_DONE' && <XCircle className="w-4 h-4" />}
                             {status === 'PENDING' && <HelpCircle className="w-4 h-4" />}
                             {status}
                           </div>
                           {status === 'NOT_DONE' && item.statusRecord?.reason && (
                             <div className="p-5 bg-red-50 text-red-700 rounded-[1.5rem] text-[10px] font-black leading-relaxed border border-red-100 max-w-full lg:max-w-[240px] lg:text-right animate-in zoom-in-95">
                               Teacher Note: {item.statusRecord.reason}
                             </div>
                           )}
                           <div className="flex items-center gap-2 text-slate-300 text-[9px] font-black uppercase tracking-widest">
                              <Clock className="w-3 h-3" /> Logged {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                           </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {homework.length === 0 && (
                  <div className="py-32 text-center bg-white border-2 border-dashed border-slate-100 rounded-[3rem] shadow-inner">
                    <MessageSquare className="w-20 h-20 text-slate-100 mx-auto mb-6" />
                    <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tight">Timeline Empty</h3>
                    <p className="text-slate-400 max-w-xs mx-auto text-sm font-medium">Academic updates will appear here once faculty records a session.</p>
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-10">
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3 px-2"><Calendar className="w-6 h-6 text-amber-500" /> Attendance Log</h2>
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm divide-y divide-slate-50 overflow-hidden">
              {attendance.slice(0, 15).map(a => (
                <div key={a.id} className="p-6 sm:p-7 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="min-w-0">
                    <p className="font-black text-slate-800 text-base sm:text-lg leading-none truncate">{new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-2 truncate">Classroom Session</p>
                  </div>
                  <span className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-sm shrink-0 ${
                    a.status === 'P' || a.status === 'PRESENT' ? 'bg-green-600 text-white shadow-green-100' : 'bg-red-600 text-white shadow-red-100'
                  }`}>
                    {a.status === 'P' || a.status === 'PRESENT' ? 'Present' : 'Absent'}
                  </span>
                </div>
              ))}
              {attendance.length === 0 && <div className="p-20 text-center text-slate-300 italic font-medium">No records.</div>}
            </div>
            
            <div className="bg-amber-600 rounded-[2.5rem] p-8 text-white shadow-xl shadow-amber-100 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-12 bg-white/10 rounded-bl-full -mr-12 -mt-12 group-hover:scale-110 transition-transform"></div>
               <Bell className="w-8 h-8 mb-6" />
               <h3 className="text-2xl font-black leading-tight mb-2 uppercase tracking-tight">System Notice</h3>
               <p className="text-amber-50 text-sm font-medium leading-relaxed">Ensure you have notifications enabled to receive real-time alerts regarding academic updates.</p>
            </div>
          </div>
        </div>
      </main>

      <footer className="p-12 text-center mt-auto">
         <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.5em]">Monitor Pro • Institutional OS v2.6.0</p>
      </footer>
    </div>
  );
};

export default ParentDashboard;