
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { teacherAuth } from '../lib/teacherAuth';
import { 
  ChevronLeft, 
  Loader2, 
  Save, 
  Calendar as CalendarIcon, 
  BookOpen, 
  MessageSquare, 
  ClipboardList,
  CheckCircle2,
  Plus,
  Clock,
  ArrowRight
} from 'lucide-react';

export default function TeacherClassTopics() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  
  const [batchName, setBatchName] = useState('');
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    topic_title: '',
    topic_description: '',
    homework: '',
    class_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    console.log("TOPICS_PAGE_LOADED", batchId);
    if (!batchId) return;
    fetchInitialData();
  }, [batchId]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Batch Name
      const { data: bData } = await supabase.from('batches').select('name').eq('id', batchId).single();
      if (bData) setBatchName(bData.name);

      // 2. Fetch Topics
      await fetchTopics();
    } catch (err) {
      console.error("DATA_FETCH_ERROR", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTopics = async () => {
    const { data, error } = await supabase
      .from('class_topics')
      .select('*')
      .eq('batch_id', batchId)
      .order('class_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error("TOPICS_FETCH_ERROR", error);
    } else {
      console.log("TOPICS_FETCHED", data?.length);
      setTopics(data || []);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const session = teacherAuth.getSession();
    
    if (!session || !batchId) {
      alert("Session expired. Please re-login.");
      return;
    }

    if (!formData.topic_title.trim()) {
      alert("Please enter a topic title.");
      return;
    }

    setSaving(true);
    const payload = {
      institute_id: session.institute_id,
      batch_id: batchId,
      teacher_id: session.teacher_id,
      topic_title: formData.topic_title.trim(),
      topic_description: formData.topic_description.trim(),
      homework: formData.homework.trim(),
      class_date: formData.class_date
    };

    console.log("TOPICS_INSERT_PAYLOAD", payload);

    try {
      const { error } = await supabase.from('class_topics').insert([payload]);
      if (error) throw error;

      setSaveSuccess(true);
      setFormData({
        topic_title: '',
        topic_description: '',
        homework: '',
        class_date: new Date().toISOString().split('T')[0]
      });
      
      await fetchTopics();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error("TOPICS_SAVE_ERROR", err);
      alert("Failed to save update: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b h-24 px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-5">
          <button onClick={() => navigate(`/teacher/batch/${batchId}`)} className="p-3 hover:bg-slate-100 rounded-2xl transition-all active:scale-90">
            <ChevronLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 leading-none">Class Updates</h1>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1.5">{batchName}</p>
          </div>
        </div>
        {saveSuccess && (
          <div className="flex items-center gap-2 text-green-600 bg-green-50 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase animate-in slide-in-from-top-4">
            <CheckCircle2 className="w-4 h-4" /> Update Published
          </div>
        )}
      </header>

      <main className="p-8 max-w-5xl mx-auto space-y-12">
        {/* Add Section */}
        <section className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-10 py-8 border-b bg-slate-50/50 flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl text-white">
              <Plus className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-widest">Publish New Class Update</h2>
          </div>
          
          <form onSubmit={handleSave} className="p-10 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6 md:col-span-2">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Today's Main Topic</label>
                  <input 
                    required
                    placeholder="e.g. Introduction to Calculus - Derivatives"
                    className="w-full h-14 px-6 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                    value={formData.topic_title}
                    onChange={e => setFormData({...formData, topic_title: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Class Date</label>
                <div className="relative">
                  <CalendarIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    type="date"
                    className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all"
                    value={formData.class_date}
                    onChange={e => setFormData({...formData, class_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Topic Detail (Optional)</label>
                <textarea 
                  placeholder="Summarize what was covered in class today..."
                  className="w-full min-h-[100px] p-6 bg-slate-50 border border-slate-100 rounded-2xl font-medium text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none"
                  value={formData.topic_description}
                  onChange={e => setFormData({...formData, topic_description: e.target.value})}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                  <ClipboardList className="w-3 h-3" /> Assigned Homework (Optional)
                </label>
                <textarea 
                  placeholder="List exercises or readings for students..."
                  className="w-full min-h-[100px] p-6 bg-indigo-50/30 border border-indigo-100 rounded-2xl font-medium text-slate-800 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none"
                  value={formData.homework}
                  onChange={e => setFormData({...formData, homework: e.target.value})}
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button 
                type="submit"
                disabled={saving}
                className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-indigo-100 flex items-center gap-3 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                Publish Update
              </button>
            </div>
          </form>
        </section>

        {/* List Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-2xl font-black text-slate-800">Recent Updates</h2>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{topics.length} entries recorded</span>
          </div>

          <div className="space-y-6">
            {topics.map(topic => (
              <div key={topic.id} className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 p-12 bg-slate-50/50 rounded-bl-[100px] -mr-12 -mt-12 group-hover:bg-indigo-50 transition-all">
                  <CalendarIcon className="w-6 h-6 text-slate-200 group-hover:text-indigo-200" />
                </div>
                
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
                  <div className="space-y-4 flex-1">
                    <div className="flex items-center gap-4">
                      <div className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest">
                        {new Date(topic.class_date).toLocaleDateString(undefined, { dateStyle: 'full' })}
                      </div>
                      {topic.homework && (
                        <span className="px-4 py-1.5 bg-amber-50 text-amber-600 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                          <ClipboardList className="w-3 h-3" /> Homework Included
                        </span>
                      )}
                    </div>

                    <h3 className="text-2xl font-black text-slate-800 leading-tight group-hover:text-indigo-600 transition-colors">
                      {topic.topic_title}
                    </h3>

                    {topic.topic_description && (
                      <div className="flex items-start gap-3">
                        <BookOpen className="w-5 h-5 text-slate-300 shrink-0 mt-1" />
                        <p className="text-slate-500 font-medium leading-relaxed italic">{topic.topic_description}</p>
                      </div>
                    )}

                    {topic.homework && (
                      <div className="mt-6 p-8 bg-slate-50 rounded-[2rem] border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex-1">
                          <p className="text-[9px] font-black text-amber-600 uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                             Task Assignment
                          </p>
                          <p className="text-slate-700 font-bold leading-relaxed">{topic.homework}</p>
                        </div>
                        <button 
                          onClick={() => navigate(`/teacher/batch/${batchId}/topic/${topic.id}/homework`)}
                          className="px-6 py-3.5 bg-white border border-slate-100 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3 hover:bg-indigo-600 hover:text-white transition-all shadow-sm active:scale-95 group/btn shrink-0"
                        >
                          Check Status <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {topics.length === 0 && (
              <div className="py-32 text-center bg-white border-2 border-dashed border-slate-100 rounded-[3rem] shadow-inner">
                <MessageSquare className="w-20 h-20 text-slate-100 mx-auto mb-6" />
                <h3 className="text-2xl font-black text-slate-700 mb-2">No Updates Found</h3>
                <p className="text-slate-400 max-w-xs mx-auto leading-relaxed">Start recording what you teach in your classes to keep parents and students informed.</p>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="p-12 text-center bg-white border-t">
        <div className="flex items-center justify-center gap-2 text-slate-300 text-[10px] font-black uppercase tracking-[0.3em]">
          <Clock className="w-3 h-3" /> Professional Pedagogy Module v1.0
        </div>
      </footer>
    </div>
  );
}
