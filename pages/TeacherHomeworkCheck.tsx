
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { teacherAuth } from '../lib/teacherAuth';
import { Student } from '../types';
import { 
  ChevronLeft, 
  Loader2, 
  Save, 
  CheckCircle, 
  XCircle, 
  HelpCircle,
  Layout,
  RefreshCw,
  Clock,
  ClipboardList,
  AlertCircle
} from 'lucide-react';

type HomeworkStatusType = 'PENDING' | 'DONE' | 'NOT_DONE';

export default function TeacherHomeworkCheck() {
  const { batchId, topicId } = useParams();
  const navigate = useNavigate();

  const [topic, setTopic] = useState<any>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [hwStates, setHwStates] = useState<Record<string, { status: HomeworkStatusType, reason: string }>>({});
  
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [batchName, setBatchName] = useState('');

  useEffect(() => {
    console.log("HW_PAGE_LOADED", { batchId, topicId });
    if (!batchId || !topicId) return;
    fetchData();
  }, [batchId, topicId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Batch Meta
      const { data: bData } = await supabase.from('batches').select('name').eq('id', batchId).single();
      if (bData) setBatchName(bData.name);

      // 2. Fetch Topic Details
      const { data: tData } = await supabase.from('class_topics').select('*').eq('id', topicId).single();
      if (tData) setTopic(tData);

      // 3. Fetch Students of Batch
      const { data: maps } = await supabase.from('batch_students').select('student_id').eq('batch_id', batchId);
      if (maps && maps.length > 0) {
        const studentIds = maps.map(m => m.student_id);
        const { data: sList } = await supabase.from('students').select('*').in('id', studentIds).order('full_name');
        
        if (sList) {
          setStudents(sList);

          // 4. Fetch existing Homework Statuses
          const { data: existing } = await supabase
            .from('homework_status')
            .select('*')
            .eq('topic_id', topicId);
          
          const initial: Record<string, { status: HomeworkStatusType, reason: string }> = {};
          sList.forEach(s => {
            const match = existing?.find(e => e.student_id === s.id);
            initial[s.id] = {
              status: (match?.status as HomeworkStatusType) || 'PENDING',
              reason: match?.reason || ''
            };
          });
          setHwStates(initial);
        }
      }
    } catch (err) {
      console.error("DATA_SYNC_ERROR", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (studentId: string, status: HomeworkStatusType) => {
    setHwStates(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status }
    }));
  };

  const handleReasonChange = (studentId: string, reason: string) => {
    setHwStates(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], reason }
    }));
  };

  const saveStudentStatus = async (studentId: string) => {
    const session = teacherAuth.getSession();
    if (!session || !topicId || !batchId) {
      alert("Session invalid.");
      return;
    }

    setSavingId(studentId);
    const hwData = hwStates[studentId];
    
    const payload = {
      institute_id: session.institute_id,
      batch_id: batchId,
      topic_id: topicId,
      student_id: studentId,
      teacher_id: session.teacher_id,
      status: hwData.status,
      reason: hwData.reason,
      checked_at: new Date().toISOString()
    };

    console.log("HW_UPSERT_PAYLOAD", payload);

    try {
      const { error } = await supabase
        .from('homework_status')
        .upsert(payload, { onConflict: 'topic_id,student_id' });
      
      if (error) throw error;
      
      // Success toast or feedback can be added here
    } catch (err: any) {
      console.error("HW_SAVE_ERROR", err);
      alert("Save Failed: " + err.message);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;
  if (!topic) return <div className="p-10 text-center">Topic record not found.</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b h-24 px-8 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-5">
          <button onClick={() => navigate(`/teacher/batch/${batchId}/topics`)} className="p-3 hover:bg-slate-100 rounded-2xl transition-all active:scale-90">
            <ChevronLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 leading-none">Homework Audit</h1>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5 flex items-center gap-2">
              <ClipboardList className="w-3 h-3 text-indigo-400" /> {batchName} • {new Date(topic.class_date).toLocaleDateString()}
            </p>
          </div>
        </div>
        <button onClick={fetchData} className="p-4 bg-slate-50 text-slate-400 rounded-2xl hover:bg-slate-100 transition-all active:scale-90">
          <RefreshCw className="w-5 h-5" />
        </button>
      </header>

      <main className="p-8 max-w-5xl mx-auto space-y-10">
        {/* Topic Banner */}
        <section className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 bg-indigo-50/50 rounded-bl-[100px] -mr-12 -mt-12 opacity-50"></div>
          <div className="relative z-10 space-y-4">
             <span className="px-4 py-1.5 bg-indigo-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">Active Assignment</span>
             <h2 className="text-3xl font-black text-slate-900 leading-tight">{topic.topic_title}</h2>
             <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Original Task</p>
               <p className="text-sm font-bold text-slate-700 leading-relaxed italic">{topic.homework || "No specific homework text found."}</p>
             </div>
          </div>
        </section>

        {/* Audit Roster */}
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden relative">
          <div className="px-12 py-8 border-b bg-slate-50/50 flex justify-between items-center">
             <div className="flex items-center gap-3">
                <Layout className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Student Roster audit</h3>
             </div>
          </div>
          
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/50 border-b text-[10px] font-black uppercase text-slate-400 tracking-widest">
              <tr>
                <th className="px-12 py-6">Student Identity</th>
                <th className="px-10 py-6">Verification Status</th>
                <th className="px-12 py-6 text-right">Audit Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {students.map(s => {
                const sState = hwStates[s.id] || { status: 'PENDING', reason: '' };
                const isSaving = savingId === s.id;
                
                return (
                  <tr key={s.id} className="hover:bg-slate-50/30 transition-all group">
                    <td className="px-12 py-8">
                      <div className="flex items-center gap-5">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">{s.full_name.charAt(0)}</div>
                        <div>
                          <p className="text-lg font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{s.full_name}</p>
                          <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1">Reg ID: {s.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleStatusChange(s.id, 'DONE')}
                            className={`p-2 rounded-xl transition-all ${sState.status === 'DONE' ? 'bg-green-600 text-white shadow-lg shadow-green-100' : 'bg-slate-50 text-slate-300 hover:bg-slate-100'}`}
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => handleStatusChange(s.id, 'NOT_DONE')}
                            className={`p-2 rounded-xl transition-all ${sState.status === 'NOT_DONE' ? 'bg-red-600 text-white shadow-lg shadow-red-100' : 'bg-slate-50 text-slate-300 hover:bg-slate-100'}`}
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => handleStatusChange(s.id, 'PENDING')}
                            className={`p-2 rounded-xl transition-all ${sState.status === 'PENDING' ? 'bg-amber-500 text-white shadow-lg shadow-amber-100' : 'bg-slate-50 text-slate-300 hover:bg-slate-100'}`}
                          >
                            <HelpCircle className="w-5 h-5" />
                          </button>
                        </div>
                        
                        {sState.status === 'NOT_DONE' && (
                          <input 
                            placeholder="Reason for incompletion..."
                            className="w-full h-10 px-4 bg-red-50/50 border border-red-100 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-4 focus:ring-red-500/10 transition-all"
                            value={sState.reason}
                            onChange={e => handleReasonChange(s.id, e.target.value)}
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-12 py-8 text-right">
                      <button 
                        onClick={() => saveStudentStatus(s.id)}
                        disabled={isSaving}
                        className="px-6 py-3 bg-white border border-slate-100 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm active:scale-95 disabled:opacity-50 min-w-[120px]"
                      >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : <span className="flex items-center justify-center gap-2"><Save className="w-4 h-4" /> Save Record</span>}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {students.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-12 py-24 text-center text-slate-300 italic">No enrolled candidates found for this batch.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      <footer className="p-12 text-center bg-white border-t">
        <div className="flex items-center justify-center gap-2 text-slate-300 text-[10px] font-black uppercase tracking-[0.3em]">
          <Clock className="w-3 h-3" /> Integrity Audit Logged • {new Date().toLocaleTimeString()}
        </div>
      </footer>
    </div>
  );
}
