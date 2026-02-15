
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { teacherAuth } from '../lib/teacherAuth';
import { Student } from '../types';
import { 
  ChevronLeft, 
  Loader2, 
  Save, 
  Printer, 
  Award,
  CheckCircle2,
  Upload,
  Link as LinkIcon,
  X,
  FileText,
  TrendingUp,
  BarChart3,
  Calendar as CalendarIcon
} from 'lucide-react';

export default function TeacherExamDetail() {
  const { id: examId } = useParams();
  const [exam, setExam] = useState<any>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [results, setResults] = useState<Record<string, { scored: number, status: string, answer_sheet_url?: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    console.log("ROUTE_LOADED: Teacher Exam Scoring", examId);
    if (!examId) return;
    fetchData();
  }, [examId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Exam Meta
      const { data: eData } = await supabase.from('exams').select('*').eq('id', examId).single();
      if (eData) {
        setExam(eData);
        
        // 2. Fetch Students for batch
        const { data: maps } = await supabase.from('batch_students').select('student_id').eq('batch_id', eData.batch_id);
        if (maps && maps.length > 0) {
          const { data: sList } = await supabase.from('students').select('*').in('id', maps.map(m => m.student_id)).order('full_name');
          if (sList) {
            setStudents(sList);
            
            // 3. Fetch current marks
            const { data: marksData } = await supabase.from('exam_results').select('*').eq('exam_id', examId);
            const initialResults: any = {};
            sList.forEach(s => {
              const r = marksData?.find(m => m.student_id === s.id);
              initialResults[s.id] = {
                scored: r?.scored || 0,
                status: r?.status || 'FAIL',
                answer_sheet_url: r?.answer_sheet_url
              };
            });
            setResults(initialResults);
          }
        }
      }
    } catch (err) {
      console.error("DATA_SYNC_ERROR:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateResult = async (studentId: string) => {
    const session = teacherAuth.getSession();
    if (!session || !examId) return;

    setSaving(true);
    try {
      const studentResult = results[studentId];
      const maxMarks = exam.total_marks || 100;
      const passPercent = exam.passing_percent || 35;
      const scoredPercent = (studentResult.scored / maxMarks) * 100;
      
      // Compute status based on marks vs passing percent
      const status = studentResult.status === 'AUTO' || !studentResult.status
        ? (scoredPercent >= passPercent ? 'PASS' : 'FAIL')
        : studentResult.status;

      let fileUrl = studentResult.answer_sheet_url;
      if (uploadingFile) {
        const fileExt = uploadingFile.name.split('.').pop();
        const path = `exams/${examId}/${studentId}/sheet.${fileExt}`;
        const { error: upErr } = await supabase.storage.from('exam-files').upload(path, uploadingFile, { upsert: true });
        if (upErr) throw upErr;
        const { data: { publicUrl } } = supabase.storage.from('exam-files').getPublicUrl(path);
        fileUrl = publicUrl;
      }

       const payload = {
        institute_id: session.institute_id,
        batch_id: exam.batch_id,
        exam_id: examId,
        student_id: studentId,
        scored: studentResult.scored,
        status: status,
        answer_sheet_url: fileUrl,
        checked_at: new Date().toISOString()
       };

      console.log("SCORING_UPSERT_PAYLOAD:", payload);

      const { error } = await supabase.from('exam_results').upsert(payload, { onConflict: 'exam_id,student_id' });
      
      if (error) throw error;

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
      setSelectedStudent(null);
      setUploadingFile(null);
      await fetchData();
    } catch (err: any) {
      alert("Synchronization Error: " + (err.message || "Unknown error"));
    } finally {
      setSaving(false);
    }
  };

  // Fix: Explicitly type values to resolve property access errors on unknown type from Object.values
  const calculateStats = () => {
    const values = Object.values(results) as any[];
    if (values.length === 0) return { avg: 0, passCount: 0 };
    // Fix: Cast current result and accumulator to ensure arithmetic compatibility
    const avg = values.reduce((acc: number, curr: any) => acc + (Number(curr.scored) || 0), 0) / values.length;
    const passCount = values.filter((v: any) => v.status === 'PASS').length;
    return { avg: Math.round(avg), passCount };
  };

  const stats = calculateStats();

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;
  if (!exam) return <div className="p-10 text-center">Examination record missing.</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b h-24 px-8 flex items-center justify-between sticky top-0 z-20 no-print shadow-sm">
        <div className="flex items-center gap-5">
          <button onClick={() => navigate(`/teacher/exams/${exam.batch_id}`)} className="p-3 hover:bg-slate-100 rounded-2xl transition-all active:scale-90">
            <ChevronLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 leading-none">{exam.title}</h1>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5 flex items-center gap-2">
               Scoreboard Entry <Award className="w-3 h-3 text-amber-500" />
            </p>
          </div>
        </div>
        <button onClick={() => window.print()} className="px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold text-xs uppercase flex items-center gap-2 hover:bg-slate-200 transition-all shadow-sm active:scale-95">
            <Printer className="w-4 h-4" /> Export Ledger
        </button>
      </header>

      <main className="p-8 max-w-5xl mx-auto space-y-10">
        {/* Exam Stats Banner */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
           <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shadow-sm"><BarChart3 className="w-7 h-7" /></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Average Scored</p><p className="text-2xl font-black text-slate-800">{stats.avg} / {exam.total_marks}</p></div>
           </div>
           <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shadow-sm"><CheckCircle2 className="w-7 h-7" /></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Passing Yield</p><p className="text-2xl font-black text-slate-800">{Math.round((stats.passCount/students.length)*100)}%</p></div>
           </div>
           <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center shadow-sm"><CalendarIcon className="w-7 h-7" /></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Exam Date</p><p className="text-2xl font-black text-slate-800">{new Date(exam.exam_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p></div>
           </div>
        </section>

        {/* Scoring Ledger */}
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden print-card relative">
          <div className="px-12 py-8 border-b bg-slate-50/50 flex items-center justify-between no-print">
             <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Performance Ledger</h3>
             {saveSuccess && <span className="text-[10px] font-black text-green-600 uppercase flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> System Synchronized</span>}
          </div>
          
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 border-b text-[10px] font-black uppercase text-slate-400 tracking-widest">
              <tr>
                <th className="px-12 py-8">Student Identity</th>
                <th className="px-10 py-8">Points Obtained</th>
                <th className="px-10 py-8">Outcome</th>
                <th className="px-12 py-8 text-right no-print">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {students.map(s => (
                <tr key={s.id} className="hover:bg-slate-50/30 transition-all group">
                  <td className="px-12 py-8">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 no-print group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">{s.full_name.charAt(0)}</div>
                      <div>
                        <p className="text-lg font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{s.full_name}</p>
                        {results[s.id]?.answer_sheet_url && (
                          <a href={results[s.id].answer_sheet_url} target="_blank" rel="noreferrer" className="text-[9px] text-blue-600 font-black uppercase flex items-center gap-1.5 hover:underline mt-1 no-print">
                            <LinkIcon className="w-2.5 h-2.5" /> Assessment Document
                          </a>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <div className="flex items-baseline gap-1">
                       <span className="text-3xl font-black text-slate-800">{results[s.id]?.scored || 0}</span>
                       <span className="text-xs text-slate-300 font-black uppercase">/ {exam.total_marks}</span>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <span className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ${results[s.id]?.status === 'PASS' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                      {results[s.id]?.status}
                    </span>
                  </td>
                  <td className="px-12 py-8 text-right no-print">
                    <button 
                      onClick={() => setSelectedStudent(s.id)}
                      className="px-6 py-3 bg-white border border-slate-100 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm active:scale-95"
                    >
                      Update Marks
                    </button>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-12 py-24 text-center text-slate-300 italic">No candidates enrolled in this batch.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Results Entry Sidebar / Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-white rounded-[3rem] w-full max-w-md p-12 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-4">
                 <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><TrendingUp className="w-6 h-6" /></div>
                 <h2 className="text-2xl font-black text-slate-900 leading-none">Record Marks</h2>
              </div>
              <button onClick={() => { setSelectedStudent(null); setUploadingFile(null); }} className="p-3 bg-slate-50 rounded-full hover:bg-red-50 hover:text-red-500 transition-all active:scale-90"><X className="w-6 h-6" /></button>
            </div>
            
            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Points Obtained</label>
                <div className="relative">
                  <input 
                    type="number" 
                    max={exam.total_marks}
                    className="w-full h-16 px-8 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-black text-3xl text-center focus:ring-4 focus:ring-indigo-500/10 transition-all" 
                    value={results[selectedStudent]?.scored || 0}
                    onChange={e => setResults({ ...results, [selectedStudent]: { ...results[selectedStudent], scored: parseInt(e.target.value) || 0 }})}
                  />
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 text-xs font-black text-slate-300 uppercase tracking-widest pointer-events-none">
                     Limit {exam.total_marks}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Academic Status</label>
                <select 
                   className="w-full h-16 px-8 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold text-sm focus:ring-4 focus:ring-indigo-500/10 transition-all appearance-none"
                   value={results[selectedStudent]?.status}
                   onChange={e => setResults({ ...results, [selectedStudent]: { ...results[selectedStudent], status: e.target.value }})}
                >
                  <option value="AUTO">Automated (Threshold: {exam.passing_percent}%)</option>
                  <option value="PASS">Administrative Pass</option>
                  <option value="FAIL">Administrative Fail</option>
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Digital Answer Sheet</label>
                <div className="relative h-16 w-full flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-6 overflow-hidden hover:border-indigo-200 transition-colors">
                  <Upload className="w-5 h-5 mr-3 text-indigo-400" />
                  <span className="text-sm font-bold truncate text-slate-600 flex-1">{uploadingFile ? uploadingFile.name : (results[selectedStudent]?.answer_sheet_url ? "Replace Existing PDF" : "Choose File (PDF/Image)")}</span>
                  <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => setUploadingFile(e.target.files?.[0] || null)} />
                  <div className="px-3 py-1 bg-white border rounded-lg text-[9px] font-black uppercase text-slate-400">Browse</div>
                </div>
              </div>

              <div className="pt-6 flex flex-col gap-4">
                <button 
                  onClick={() => handleUpdateResult(selectedStudent)}
                  disabled={saving}
                  className="w-full h-16 bg-indigo-600 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 transition-all hover:bg-indigo-700 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                  Commit Scoring
                </button>
                <button 
                  onClick={() => { setSelectedStudent(null); setUploadingFile(null); }}
                  className="w-full py-2 text-slate-300 font-black uppercase tracking-[0.3em] text-[10px] hover:text-slate-600 transition-colors"
                >
                  Back to List
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="p-12 text-center bg-white border-t no-print">
         <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.5em]">Class Monitor • Professional Grading Suite</p>
      </footer>
    </div>
  );
}
