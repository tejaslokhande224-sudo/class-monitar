
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { teacherAuth } from '../lib/teacherAuth';
import { 
  ChevronLeft, 
  Loader2, 
  Plus, 
  Calendar as CalendarIcon, 
  FileText,
  ChevronRight,
  X,
  CheckCircle2,
  Trash2,
  AlertCircle
} from 'lucide-react';

export default function TeacherExams() {
  const { batchId } = useParams();
  const [exams, setExams] = useState<any[]>([]);
  const [batchName, setBatchName] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    exam_date: new Date().toISOString().split('T')[0],
    total_marks: 100,
    passing_percent: 35
  });

  useEffect(() => {
    console.log("ROUTE_LOADED: Teacher Exams List", batchId);
    if (!batchId) return;
    fetchExams();
  }, [batchId]);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const { data: bData } = await supabase.from('batches').select('name').eq('id', batchId).single();
      if (bData) setBatchName(bData.name);

      const { data: eList, error } = await supabase
        .from('exams')
        .select('*')
        .eq('batch_id', batchId)
        .order('exam_date', { ascending: false });
      
      if (error) throw error;
      setExams(eList || []);
    } catch (err) {
      console.error("EXAM_FETCH_ERROR:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const session = teacherAuth.getSession();
    
    if (!session || !batchId) {
      alert("Authentication failed. Please re-login.");
      return;
    }

    setSubmitting(true);
    
    const payload = {
      institute_id: session.institute_id,
      batch_id: batchId,
      teacher_id: session.teacher_id,
      title: formData.title.trim(),
      exam_date: formData.exam_date,
      total_marks: formData.total_marks,
      passing_percent: formData.passing_percent,
      status: 'ACTIVE'
    };

    console.log("EXAM_DEPLOY_PAYLOAD:", payload);

    try {
      const { data, error } = await supabase
        .from('exams')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;
      
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      setShowModal(false);
      
      setFormData({ 
        title: '', 
        exam_date: new Date().toISOString().split('T')[0], 
        total_marks: 100, 
        passing_percent: 35 
      });
      
      await fetchExams(); 
    } catch (err: any) {
      console.error("EXAM_INSERT_CRITICAL:", err);
      alert("Failed to create exam: " + (err.message || "Unknown error"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExam = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Remove this exam and all student results permanently?")) return;
    
    try {
      const { error } = await supabase.from('exams').delete().eq('id', id);
      if (error) throw error;
      await fetchExams();
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b h-24 px-8 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-5">
          <button onClick={() => navigate(`/teacher/batch/${batchId}`)} className="p-3 hover:bg-slate-100 rounded-2xl transition-all active:scale-90">
            <ChevronLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 leading-none">Assessment Suite</h1>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5">{batchName}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {saveSuccess && (
             <div className="flex items-center gap-2 text-green-600 bg-green-50 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase">
               <CheckCircle2 className="w-4 h-4" /> Exam Deployed
             </div>
          )}
          <button 
            onClick={() => setShowModal(true)}
            className="px-8 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.15em] flex items-center gap-3 shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" /> New Assessment
          </button>
        </div>
      </header>

      <main className="p-8 max-w-5xl mx-auto space-y-8">
        <div className="grid grid-cols-1 gap-6">
          {exams.map(ex => (
            <div 
              key={ex.id} 
              onClick={() => navigate(`/teacher/exam/${ex.id}`)}
              className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all cursor-pointer group flex items-center justify-between"
            >
              <div className="flex items-center gap-8">
                <div className="p-5 bg-indigo-50 text-indigo-600 rounded-[1.5rem] group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                  <FileText className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 leading-tight mb-2 group-hover:text-indigo-600 transition-colors">{ex.title}</h3>
                  <div className="flex items-center gap-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">
                    <span className="flex items-center gap-2"><CalendarIcon className="w-4 h-4 text-indigo-400" /> {new Date(ex.exam_date).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                    <span className="flex items-center gap-2">Max Marks: <span className="text-slate-900">{ex.total_marks}</span></span>
                    <span className="flex items-center gap-2">Cut-off: <span className="text-slate-900">{ex.passing_percent}%</span></span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                 <button 
                  onClick={(e) => handleDeleteExam(ex.id, e)} 
                  className="p-3 text-slate-200 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                 >
                   <Trash2 className="w-5 h-5" />
                 </button>
                 <ChevronRight className="w-6 h-6 text-slate-200 group-hover:text-indigo-600 transition-all group-hover:translate-x-1" />
              </div>
            </div>
          ))}

          {exams.length === 0 && (
            <div className="py-32 text-center bg-white border-2 border-dashed border-slate-100 rounded-[3rem] shadow-inner">
              <FileText className="w-20 h-20 text-slate-100 mx-auto mb-6" />
              <h3 className="text-2xl font-black text-slate-700 mb-2">Academic Vault Empty</h3>
              <p className="text-slate-400 max-w-xs mx-auto leading-relaxed">Create your first examination record to start logging marks for this batch.</p>
            </div>
          )}
        </div>
      </main>

      {/* Deployment Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-white rounded-[3rem] w-full max-w-xl p-12 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-3xl font-black text-slate-900 leading-none">Deploy Exam</h2>
              <button onClick={() => setShowModal(false)} className="p-3 bg-slate-50 rounded-full hover:bg-slate-100 transition-all active:scale-90"><X className="w-6 h-6" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assessment Title</label>
                <input 
                  required 
                  placeholder="e.g. Q1 Monthly Examination" 
                  className="w-full h-16 px-8 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold text-lg focus:ring-4 focus:ring-indigo-500/10 transition-all" 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                />
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Test Date</label>
                  <input 
                    type="date" 
                    required 
                    className="w-full h-16 px-6 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold focus:ring-4 focus:ring-indigo-500/10 transition-all" 
                    value={formData.exam_date} 
                    onChange={e => setFormData({...formData, exam_date: e.target.value})} 
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Total Marks</label>
                  <input 
                    type="number" 
                    required 
                    className="w-full h-16 px-8 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-black text-xl text-center focus:ring-4 focus:ring-indigo-500/10 transition-all" 
                    value={formData.total_marks} 
                    onChange={e => setFormData({...formData, total_marks: parseInt(e.target.value) || 0})} 
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Passing Threshold (%)</label>
                <div className="flex items-center gap-6">
                  <input 
                    type="range" 
                    min="1" max="100" 
                    className="flex-1 h-3 bg-slate-100 rounded-full appearance-none cursor-pointer accent-indigo-600" 
                    value={formData.passing_percent} 
                    onChange={e => setFormData({...formData, passing_percent: parseInt(e.target.value)})} 
                  />
                  <span className="w-16 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-black text-sm">{formData.passing_percent}%</span>
                </div>
              </div>
              
              <div className="pt-6 flex flex-col gap-4">
                <button 
                  type="submit" 
                  disabled={submitting} 
                  className="w-full h-16 bg-indigo-600 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 transition-all hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : "Initiate Deployment"}
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="w-full py-2 text-slate-300 font-black uppercase tracking-[0.3em] text-[10px] hover:text-slate-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
