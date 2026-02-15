
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Batch, Student } from '../types';
import { 
  ChevronLeft, 
  ChevronRight,
  Users, 
  ClipboardCheck, 
  FileText, 
  Calendar, 
  Clock,
  ArrowRight,
  Loader2,
  X,
  TrendingUp,
  Award,
  BookOpen,
  Filter,
  MessageSquare,
  Search // Added missing Search icon import
} from 'lucide-react';

export default function TeacherBatchDetail() {
  const { id: batchId } = useParams();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentHistory, setStudentHistory] = useState<{ attendance: any[], exams: any[] }>({ attendance: [], exams: [] });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!batchId) return;
    fetchData();
  }, [batchId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: bData } = await supabase.from('batches').select('*').eq('id', batchId).single();
      if (bData) setBatch(bData);
      const { data: maps } = await supabase.from('batch_students').select('student_id').eq('batch_id', batchId);
      if (maps && maps.length > 0) {
        const { data: sList } = await supabase.from('students').select('*').in('id', maps.map(m => m.student_id));
        if (sList) setStudents(sList);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openStudentDetail = async (student: Student) => {
    setSelectedStudent(student);
    setHistoryLoading(true);
    try {
      const { data: att } = await supabase.from('attendance').select('*').match({ student_id: student.id, batch_id: batchId }).order('date', { ascending: false }).limit(10);
      const { data: exams } = await supabase.from('exams').select('*, exam_results(*)').eq('batch_id', batchId).order('exam_date', { ascending: false });
      const studentMarks = exams?.map(e => ({ ...e, result: e.exam_results?.find((m: any) => m.student_id === student.id) })) || [];
      setStudentHistory({ attendance: att || [], exams: studentMarks.filter(e => e.result) });
    } catch (err) { console.error(err); }
    finally { setHistoryLoading(false); }
  };

  const filteredStudents = students.filter(s => 
    s.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.parent_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="w-10 h-10 animate-spin text-indigo-600" /></div>;
  if (!batch) return <div className="p-10 text-center">Batch not found.</div>;

  return (
    <div className="min-h-screen bg-slate-50 safe-pb">
      <header className="bg-white border-b h-auto min-h-[96px] sm:h-24 px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/90 py-4 sm:py-0 safe-pt">
        <div className="flex items-center gap-3 sm:gap-5 mb-4 sm:mb-0">
          <button onClick={() => navigate('/teacher')} className="p-2 sm:p-3 hover:bg-slate-100 rounded-2xl transition-all active:scale-90 border border-slate-100">
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-none truncate">{batch.name}</h1>
            <p className="text-[9px] sm:text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5 truncate">Academic Operations</p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          <button onClick={() => navigate(`/teacher/batch/${batchId}/topics`)} className="shrink-0 h-11 px-4 sm:px-5 bg-indigo-50 text-indigo-700 rounded-xl font-black uppercase text-[10px] tracking-widest flex items-center gap-2 hover:bg-indigo-100 transition-all active:scale-95 border border-indigo-100">
            <MessageSquare className="w-4 h-4" /> <span className="hidden xs:inline">Updates</span>
          </button>
          <button onClick={() => navigate(`/teacher/attendance/${batchId}`)} className="shrink-0 h-11 px-4 sm:px-5 bg-indigo-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-100 flex items-center gap-2 hover:bg-indigo-700 transition-all active:scale-95">
            <ClipboardCheck className="w-4 h-4" /> <span className="hidden xs:inline">Attendance</span>
          </button>
          <button onClick={() => navigate(`/teacher/exams/${batchId}`)} className="shrink-0 h-11 px-4 sm:px-5 bg-white text-slate-800 border-2 border-slate-100 rounded-xl font-black uppercase text-[10px] tracking-widest flex items-center gap-2 hover:bg-slate-50 transition-all active:scale-95">
            <FileText className="w-4 h-4" /> <span className="hidden xs:inline">Exams</span>
          </button>
        </div>
      </header>

      <main className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8 sm:space-y-10">
        <section className="bg-white rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-12 border border-slate-100 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-16 bg-slate-50 rounded-bl-full -mr-16 -mt-16 opacity-50 group-hover:opacity-100 transition-opacity"></div>
          <div className="flex flex-col md:flex-row items-start justify-between gap-8 sm:gap-12 relative z-10">
            <div className="space-y-6 sm:space-y-8 flex-1 w-full">
              <div>
                <p className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em] mb-4">Class Schedule</p>
                <div className="flex flex-wrap gap-2">
                  {batch.days.map(d => (
                    <span key={d} className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl font-black text-[10px] border border-indigo-100 uppercase tracking-widest">{d}</span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-8 sm:gap-12">
                <div>
                  <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-2">Daily Slot</p>
                  <p className="text-sm sm:text-lg font-black text-slate-800 flex items-center gap-2 leading-none"><Clock className="w-5 h-5 text-indigo-400" /> {batch.start_time}</p>
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-2">Student Count</p>
                  <p className="text-sm sm:text-lg font-black text-slate-800 flex items-center gap-2 leading-none"><Users className="w-5 h-5 text-indigo-400" /> {students.length} Total</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-2">
             <h3 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight">Active Roster</h3>
             <div className="relative w-full sm:w-64">
               <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
               <input placeholder="Filter student..." className="w-full h-11 pl-11 pr-4 bg-white border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-indigo-500/10 font-bold text-xs transition-all" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
             </div>
          </div>

          <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
            {/* Desktop View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  <tr><th className="px-12 py-5">Full Name</th><th className="px-8 py-5">Parent Contact</th><th className="px-8 py-5 text-right">Verification</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudents.map(s => (
                    <tr key={s.id} onClick={() => openStudentDetail(s)} className="hover:bg-indigo-50/30 transition-all cursor-pointer group">
                      <td className="px-12 py-7">
                        <div className="flex items-center gap-5">
                          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">{s.full_name.charAt(0)}</div>
                          <div><p className="text-lg font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{s.full_name}</p><p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">REG: {s.id.slice(0,8)}</p></div>
                        </div>
                      </td>
                      <td className="px-8 py-7 font-bold text-slate-600 text-sm">{s.parent_name} • {s.parent_phone}</td>
                      <td className="px-12 py-7 text-right"><button className="p-3 bg-slate-50 text-slate-300 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all"><ChevronRight className="w-5 h-5" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View */}
            <div className="sm:hidden divide-y divide-slate-50">
              {filteredStudents.map(s => (
                <div key={s.id} onClick={() => openStudentDetail(s)} className="p-6 flex items-center justify-between active:bg-slate-50">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 text-lg">{s.full_name.charAt(0)}</div>
                    <div><p className="font-black text-slate-900 leading-none">{s.full_name}</p><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">{s.parent_name}</p></div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300" />
                </div>
              ))}
              {filteredStudents.length === 0 && <div className="py-20 text-center text-slate-300 font-bold uppercase text-xs tracking-widest">No Matches Found</div>}
            </div>
          </div>
        </section>
      </main>

      {selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-white rounded-t-[2.5rem] sm:rounded-[3rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] sm:max-h-[90vh]">
            <div className="p-6 sm:p-10 border-b flex justify-between items-center bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-indigo-600 text-white rounded-[1.25rem] sm:rounded-[1.5rem] flex items-center justify-center text-xl sm:text-2xl font-black shadow-xl shadow-indigo-100">{selectedStudent.full_name.charAt(0)}</div>
                <div className="min-w-0">
                  <h3 className="text-xl sm:text-3xl font-black text-slate-900 leading-none truncate">{selectedStudent.full_name}</h3>
                  <p className="text-[9px] sm:text-xs font-black text-slate-400 uppercase tracking-widest mt-2 truncate">Guardian: <span className="text-indigo-600">{selectedStudent.parent_name}</span></p>
                </div>
              </div>
              <button onClick={() => setSelectedStudent(null)} className="p-3 bg-white rounded-full hover:bg-red-50 hover:text-red-500 transition-all border border-slate-100 shadow-sm"><X className="w-5 h-5 sm:w-6 sm:h-6" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-8 sm:space-y-10 custom-scrollbar">
              {historyLoading ? (
                <div className="py-24 flex flex-col items-center gap-4">
                  <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
                  <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Syncing Records...</p>
                </div>
              ) : (
                <>
                  <section>
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2"><TrendingUp className="w-4 h-4 text-indigo-600" /> Attendance Ledger</h4>
                      <span className="text-[9px] text-slate-400 font-black uppercase">Recent Activity</span>
                    </div>
                    <div className="grid grid-cols-2 xs:grid-cols-3 sm:flex sm:flex-wrap gap-3">
                      {studentHistory.attendance.length > 0 ? studentHistory.attendance.map(a => (
                        <div key={a.id} className="text-center p-3 sm:p-4 rounded-2xl border border-slate-100 bg-slate-50 flex-1 min-w-[90px] group hover:bg-white transition-colors">
                          <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase mb-2 leading-none">{new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                          <span className={`inline-block px-3 py-1.5 rounded-xl text-[8px] sm:text-[9px] font-black uppercase tracking-widest shadow-sm ${a.status === 'P' || a.status === 'PRESENT' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                            {a.status === 'P' || a.status === 'PRESENT' ? 'Pres' : 'Abs'}
                          </span>
                        </div>
                      )) : <p className="col-span-full text-center py-10 text-slate-300 italic text-sm">No activity recorded.</p>}
                    </div>
                  </section>

                  <section>
                    <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" /> Academic Index</h4>
                    <div className="space-y-4">
                      {studentHistory.exams.length > 0 ? studentHistory.exams.map(e => (
                        <div key={e.id} className="p-5 sm:p-6 rounded-[1.5rem] border border-slate-100 bg-white flex items-center justify-between shadow-sm hover:shadow-md transition-all">
                          <div><p className="font-black text-slate-800 text-base sm:text-lg leading-tight">{e.title}</p><p className="text-[8px] sm:text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1.5 flex items-center gap-1.5"><Calendar className="w-3 h-3" /> {new Date(e.exam_date).toLocaleDateString()}</p></div>
                          <div className="text-right">
                            <p className="text-xl sm:text-2xl font-black text-indigo-600">{e.result?.scored || 0}<span className="text-[10px] text-slate-300 ml-1">/{e.total_marks}</span></p>
                            <span className={`text-[8px] font-black uppercase tracking-[0.2em] mt-1.5 inline-block px-2 py-0.5 rounded-lg ${e.result?.status === 'PASS' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'}`}>{e.result?.status}</span>
                          </div>
                        </div>
                      )) : <p className="text-center py-10 text-slate-300 italic text-sm">No exam data available.</p>}
                    </div>
                  </section>
                </>
              )}
            </div>
            
            <div className="p-6 sm:p-8 border-t bg-slate-50/50 flex justify-end shrink-0">
               <button onClick={() => setSelectedStudent(null)} className="w-full sm:w-auto h-12 px-8 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all hover:bg-black active:scale-95">Dismiss Portal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
