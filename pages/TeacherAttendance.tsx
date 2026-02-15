import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { teacherAuth } from '../lib/teacherAuth';
import { Student } from '../types';
import { 
  ChevronLeft, 
  Loader2, 
  Save, 
  Calendar as CalendarIcon, 
  Printer, 
  CheckCircle, 
  XCircle,
  CheckCircle2,
  RefreshCw,
  Clock,
  Layout
} from 'lucide-react';

export default function TeacherAttendance() {
  const { batchId } = useParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [batchName, setBatchName] = useState('');
  const [attendance, setAttendance] = useState<Record<string, 'PRESENT' | 'ABSENT'>>({});
  const [attendDate, setAttendDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!batchId) return;
    fetchRoster();
  }, [batchId, attendDate]);

  const fetchRoster = async () => {
    setLoading(true);
    try {
      const { data: bData } = await supabase.from('batches').select('name').eq('id', batchId).single();
      if (bData) setBatchName(bData.name);
      const { data: maps } = await supabase.from('batch_students').select('student_id').eq('batch_id', batchId);
      if (maps && maps.length > 0) {
        const { data: sList } = await supabase.from('students').select('*').in('id', maps.map(m => m.student_id)).order('full_name');
        if (sList) {
          setStudents(sList);
          const { data: existing } = await supabase.from('attendance').select('*').match({ batch_id: batchId, date: attendDate });
          const initial: Record<string, 'PRESENT' | 'ABSENT'> = {};
          sList.forEach(s => {
            const match = existing?.find(e => e.student_id === s.id);
            initial[s.id] = match ? (match.status as any) : 'PRESENT';
          });
          setAttendance(initial);
        }
      } else setStudents([]);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSave = async () => {
    const session = teacherAuth.getSession();
    if (!session || !batchId) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const records = students.map(s => ({
        institute_id: session.institute_id,
        batch_id: batchId,
        student_id: s.id,
        date: attendDate,
        status: attendance[s.id],
        marked_by: session.teacher_id
      }));
      const { error } = await supabase.from('attendance').upsert(records, { onConflict: 'student_id,batch_id,date' });
      if (error) throw error;
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) { alert("Save Failed: " + err.message); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="w-10 h-10 animate-spin text-indigo-600" /></div>;

  return (
    <div className="min-h-screen bg-slate-50 safe-pb">
      <header className="bg-white border-b h-auto sm:h-24 px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/90 py-4 sm:py-0 safe-pt">
        <div className="flex items-center gap-3 sm:gap-5 mb-4 sm:mb-0">
          <button onClick={() => navigate(`/teacher/batch/${batchId}`)} className="p-2 sm:p-3 hover:bg-slate-100 rounded-2xl transition-all active:scale-90 border border-slate-100">
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-none truncate">Attendance Mark</h1>
            <p className="text-[9px] sm:text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5 truncate">{batchName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button onClick={handleSave} disabled={saving} className="flex-1 sm:flex-none h-12 px-6 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl shadow-indigo-100 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 transition-all">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} <span className="hidden xs:inline">Sync Log</span>
          </button>
        </div>
      </header>

      <main className="p-4 sm:p-8 max-w-5xl mx-auto space-y-8">
        <section className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-10 shadow-sm space-y-8 no-print">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-10">
            <div className="flex items-center gap-5 w-full sm:w-auto">
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl shadow-sm shrink-0"><CalendarIcon className="w-6 h-6 sm:w-8 sm:h-8" /></div>
              <div className="flex-1 sm:flex-none">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-1.5">Target Session</label>
                <input type="date" value={attendDate} onChange={e => setAttendDate(e.target.value)} className="w-full h-12 px-4 sm:h-14 sm:px-8 bg-slate-50 border border-slate-100 rounded-2xl font-black text-slate-800 outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all text-sm sm:text-lg" />
              </div>
            </div>
            {saveSuccess && (
              <div className="w-full sm:w-auto flex items-center justify-center gap-2 text-green-600 bg-green-50 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest animate-in slide-in-from-top-4">
                <CheckCircle2 className="w-4 h-4" /> Cloud Verified
              </div>
            )}
          </div>
        </section>

        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden relative">
          <div className="px-8 sm:px-12 py-6 sm:py-8 border-b bg-slate-50/50 flex justify-between items-center no-print">
             <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2"><Layout className="w-4 h-4 text-indigo-400" /> Active Roster</h3>
             <button onClick={fetchRoster} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors active:scale-90"><RefreshCw className="w-4 h-4" /></button>
          </div>
          
          <div className="sm:hidden divide-y divide-slate-50">
            {students.map(s => (
              <div key={s.id} className="p-6 flex flex-col gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 text-lg">{s.full_name.charAt(0)}</div>
                  <p className="font-black text-slate-900 text-lg leading-tight">{s.full_name}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setAttendance(p => ({...p, [s.id]: 'PRESENT'}))} className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 font-black text-[10px] uppercase tracking-widest transition-all ${attendance[s.id] === 'PRESENT' ? 'bg-green-600 text-white shadow-xl shadow-green-100 scale-[1.02]' : 'bg-slate-50 text-slate-300'}`}>
                    <CheckCircle className="w-5 h-5" /> <span>Present</span>
                  </button>
                  <button onClick={() => setAttendance(p => ({...p, [s.id]: 'ABSENT'}))} className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 font-black text-[10px] uppercase tracking-widest transition-all ${attendance[s.id] === 'ABSENT' ? 'bg-red-600 text-white shadow-xl shadow-red-100 scale-[1.02]' : 'bg-slate-50 text-slate-300'}`}>
                    <XCircle className="w-5 h-5" /> <span>Absent</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <table className="hidden sm:table w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest">
              <tr><th className="px-12 py-5">Full Name</th><th className="px-12 py-5 text-right">Verification</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {students.map(s => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-12 py-7 font-black text-slate-800 text-lg">{s.full_name}</td>
                  <td className="px-12 py-7 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => setAttendance(prev => ({ ...prev, [s.id]: 'PRESENT' }))} className={`h-11 px-5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${attendance[s.id] === 'PRESENT' ? 'bg-green-600 text-white shadow-lg shadow-green-100' : 'bg-slate-50 text-slate-300 hover:text-green-600 border border-transparent hover:border-green-100'}`}>Present</button>
                      <button onClick={() => setAttendance(prev => ({ ...prev, [s.id]: 'ABSENT' }))} className={`h-11 px-5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${attendance[s.id] === 'ABSENT' ? 'bg-red-600 text-white shadow-lg shadow-red-100' : 'bg-slate-50 text-slate-300 hover:text-red-600 border border-transparent hover:border-red-100'}`}>Absent</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {/* Floating Action Button for Mobile */}
      <div className="fixed bottom-6 right-6 sm:hidden no-print z-40">
        <button onClick={handleSave} disabled={saving} className="w-16 h-16 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center active:scale-95 transition-all disabled:opacity-50">
          {saving ? <Loader2 className="w-8 h-8 animate-spin" /> : <Save className="w-8 h-8" />}
        </button>
      </div>

      <footer className="p-12 text-center bg-white border-t no-print mt-auto">
        <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.5em]">Monitor Pro • Attendance Matrix</p>
      </footer>
    </div>
  );
}