import React, { useState, useEffect, useMemo } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Batch, Teacher, Student } from '../types';
import { 
  Users, Layers, GraduationCap, Plus, Search, 
  X, Loader2, UserPlus, ChevronLeft, Calendar, Trash2, ArrowRight,
  Download, GraduationCap as TeacherIcon, Clock, Briefcase, ChevronRight,
  Mail, Phone, BookOpen, ExternalLink, Filter, MoreVertical, Printer, 
  CheckCircle2, AlertCircle, FileText, BarChart3, TrendingUp, Lock,
  User, Link as LinkIcon, ClipboardList, XCircle, HelpCircle, Menu
} from 'lucide-react';

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const OwnerDashboard: React.FC = () => {
  const [profile, setProfile] = useState<any>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        supabase.from('profiles').select('*').eq('user_id', data.user.id).single().then(({ data: prof }) => {
          setProfile(prof);
        });
      }
    });
  }, []);

  const handleLogout = async () => {
    localStorage.clear();
    await supabase.auth.signOut();
    navigate("/");
  };

  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden relative">
      {/* Sidebar - Mobile Responsive */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-300 transform 
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static md:inset-0
      `}>
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Layers className="w-6 h-6 text-blue-400" /> Monitor Pro
            </h2>
            <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-[0.2em] font-black">Management OS</p>
          </div>
          <button onClick={closeSidebar} className="md:hidden p-2 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <NavItem to="/owner/batches" icon={Layers} label="Batches" onClick={closeSidebar} />
          <NavItem to="/owner/teachers" icon={GraduationCap} label="Faculty" onClick={closeSidebar} />
          <NavItem to="/owner/students" icon={Users} label="Students" onClick={closeSidebar} />
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="w-full py-3 bg-slate-800 hover:bg-red-900/40 hover:text-red-400 rounded-xl text-xs uppercase tracking-widest transition-all font-black border border-slate-700">
            Sign Out
          </button>
        </div>
      </div>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden w-full">
        {/* Top Header for Mobile */}
        <div className="md:hidden h-16 bg-white border-b flex items-center justify-between px-4 shrink-0 safe-pt">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600">
            <Menu className="w-6 h-6" />
          </button>
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">Monitor Pro</h2>
          <div className="w-10"></div>
        </div>

        <div className="flex-1 overflow-y-auto relative custom-scrollbar">
          <Routes>
            <Route path="batches" element={<BatchModule instituteId={profile?.institute_id} />} />
            <Route path="batch/:id" element={<BatchDetailView />} />
            <Route path="teachers" element={<TeacherModule instituteId={profile?.institute_id} />} />
            <Route path="teacher/:id" element={<TeacherDetailView />} />
            <Route path="students" element={<StudentModule instituteId={profile?.institute_id} />} />
            <Route path="student/:id" element={<StudentDetailView />} />
            <Route path="*" element={<Navigate to="batches" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

const NavItem: React.FC<{ to: string; icon: any; label: string; onClick?: () => void }> = ({ to, icon: Icon, label, onClick }) => {
  const active = window.location.hash.includes(to);
  return (
    <Link 
      to={to}
      onClick={onClick}
      className={`w-full text-left px-5 py-3.5 rounded-2xl flex items-center gap-4 transition-all duration-300 ${
        active ? 'bg-blue-600 text-white shadow-xl shadow-blue-900/40 scale-[1.02]' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
      }`}
    >
      <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`} />
      <span className="font-bold text-sm tracking-wide">{label}</span>
    </Link>
  );
};

const BatchModule: React.FC<{ instituteId: string }> = ({ instituteId }) => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [batchName, setBatchName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [showDayError, setShowDayError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (instituteId) fetchBatches();
  }, [instituteId]);

  const fetchBatches = async () => {
    const { data } = await supabase.from('batches').select('*').eq('institute_id', instituteId);
    if (data) setBatches(data);
  };

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instituteId) return;
    if (selectedDays.length === 0) {
      setShowDayError(true);
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from('batches').insert([{
        institute_id: instituteId,
        name: batchName,
        days: selectedDays,
        start_time: startTime,
        end_time: endTime
      }]);
      if (error) throw error;
      setShowAdd(false);
      setBatchName('');
      setSelectedDays([]);
      setStartTime('');
      setEndTime('');
      setShowDayError(false);
      fetchBatches();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleDaySelection = (day: string) => {
    setShowDayError(false);
    setSelectedDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900 leading-tight">Batch Management</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">Schedules and classroom assignments</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="w-full sm:w-auto h-12 bg-blue-600 text-white px-6 rounded-xl flex items-center justify-center gap-2 font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95">
          <Plus className="w-5 h-5" /> New Batch
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {batches.map(batch => (
          <div 
            key={batch.id} 
            onClick={() => navigate(`/owner/batch/${batch.id}`)}
            className="bg-white border border-slate-100 rounded-[2rem] p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer group relative overflow-hidden"
          >
            <div className="flex justify-between items-start mb-6">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                 <Layers className="w-6 h-6" />
              </div>
              <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 transition-all translate-x-2 group-hover:translate-x-0" />
            </div>
            <h3 className="font-black text-xl text-slate-900 group-hover:text-blue-600 transition-colors mb-2">{batch.name}</h3>
            <div className="flex flex-wrap gap-1.5 mb-6">
              {batch.days.map(d => (
                <span key={d} className="px-2 py-0.5 bg-slate-50 text-slate-400 text-[10px] font-black uppercase rounded-lg border border-slate-100">{d}</span>
              ))}
            </div>
            <div className="pt-4 border-t border-slate-50 flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-widest">
              <Clock className="w-4 h-4" /> {batch.start_time} - {batch.end_time}
            </div>
          </div>
        ))}
        {batches.length === 0 && (
          <div className="col-span-full py-32 text-center border-2 border-dashed border-slate-200 rounded-[3rem] text-slate-300 font-black uppercase tracking-[0.2em]">
            No Batches Registered
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] w-full max-w-lg p-8 sm:p-12 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-2xl font-black text-slate-900 leading-none">Create Batch</h2>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-2">Classroom Configuration</p>
              </div>
              <button onClick={() => setShowAdd(false)} className="p-3 bg-slate-50 rounded-full hover:bg-slate-100 transition-all"><X /></button>
            </div>
            
            <form onSubmit={handleAddBatch} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Identity</label>
                <input 
                  required 
                  placeholder="e.g. Science Batch A" 
                  className="w-full h-14 px-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all font-bold" 
                  value={batchName} 
                  onChange={e => setBatchName(e.target.value)} 
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Operating Schedule</label>
                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map(day => {
                    const isSelected = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDaySelection(day)}
                        className={`flex-1 min-w-[60px] py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                          isSelected 
                            ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100' 
                            : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                {showDayError && selectedDays.length === 0 && (
                  <p className="text-[10px] text-red-500 font-bold mt-2 ml-1">At least one operational day is required.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Start</label>
                  <input type="time" required className="w-full h-14 px-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" value={startTime} onChange={e => setStartTime(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">End</label>
                  <input type="time" required className="w-full h-14 px-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" value={endTime} onChange={e => setEndTime(e.target.value)} />
                </div>
              </div>

              <div className="pt-6 flex flex-col gap-3">
                <button type="submit" disabled={submitting} className="w-full h-14 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-100 transition-all active:scale-95 disabled:opacity-50">
                  {submitting ? 'Synchronizing...' : 'Initialize Batch'}
                </button>
                <button type="button" onClick={() => setShowAdd(false)} className="w-full py-2 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-colors">Dismiss</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const BatchDetailView: React.FC = () => {
  const { id: batchId } = useParams();
  const navigate = useNavigate();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [assignedTeachers, setAssignedTeachers] = useState<any[]>([]);
  const [assignedStudents, setAssignedStudents] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [studentTableSearch, setStudentTableSearch] = useState('');
  const [teacherTableSearch, setTeacherTableSearch] = useState('');

  useEffect(() => {
    if (batchId) fetchBatchData();
  }, [batchId]);

  const fetchBatchData = async () => {
    setLoading(true);
    try {
      const { data: batchData } = await supabase.from('batches').select('*').eq('id', batchId).single();
      if (batchData) {
        setBatch(batchData);
        
        const { data: teacherMaps } = await supabase.from('batch_teachers').select('teacher_id').eq('batch_id', batchId);
        if (teacherMaps && teacherMaps.length > 0) {
          const teacherIds = teacherMaps.map(m => m.teacher_id);
          const { data: teachers } = await supabase.from('teachers').select('*').in('id', teacherIds);
          if (teachers) setAssignedTeachers(teachers);
        } else setAssignedTeachers([]);

        const { data: studentMaps } = await supabase.from('batch_students').select('student_id').eq('batch_id', batchId);
        if (studentMaps && studentMaps.length > 0) {
          const studentIds = studentMaps.map(m => m.student_id);
          const { data: students } = await supabase.from('students').select('*').in('id', studentIds);
          if (students) setAssignedStudents(students);
        } else setAssignedStudents([]);

        const { data: topicsData } = await supabase
          .from('class_topics')
          .select('*')
          .eq('batch_id', batchId)
          .order('class_date', { ascending: false });
        
        if (topicsData) {
          const topicIds = topicsData.map(t => t.id);
          const { data: statusData } = await supabase
            .from('homework_status')
            .select('topic_id, status')
            .in('topic_id', topicIds);
          
          const enrichedTopics = topicsData.map(t => {
            const relevantStatuses = statusData?.filter(s => s.topic_id === t.id) || [];
            return {
              ...t,
              stats: {
                done: relevantStatuses.filter(s => s.status === 'DONE').length,
                not_done: relevantStatuses.filter(s => s.status === 'NOT_DONE').length,
                pending: relevantStatuses.filter(s => s.status === 'PENDING').length
              }
            };
          });
          setTopics(enrichedTopics);
        }

        const { data: allTs } = await supabase.from('teachers').select('*').eq('institute_id', batchData.institute_id);
        const { data: allSs } = await supabase.from('students').select('*').eq('institute_id', batchData.institute_id);
        if (allTs) setAllTeachers(allTs);
        if (allSs) setAllStudents(allSs);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleAssignTeacher = async (teacherId: string) => {
    const { error } = await supabase.from('batch_teachers').insert([{ batch_id: batchId, teacher_id: teacherId }]);
    if (error) {
      if (error.code === '23505') alert("Teacher already assigned.");
      else alert(error.message);
    } else {
      await fetchBatchData();
      setShowTeacherModal(false);
    }
  };

  const handleAssignStudent = async (studentId: string) => {
    const { error } = await supabase.from('batch_students').insert([{ batch_id: batchId, student_id: studentId }]);
    if (error) {
      if (error.code === '23505') alert("Student already enrolled.");
      else alert(error.message);
    } else {
      await fetchBatchData();
      setShowStudentModal(false);
    }
  };

  const handleRemoveTeacher = async (teacherId: string) => {
    if (!confirm("Are you sure?")) return;
    await supabase.from('batch_teachers').delete().match({ batch_id: batchId, teacher_id: teacherId });
    fetchBatchData();
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!confirm("Are you sure?")) return;
    await supabase.from('batch_students').delete().match({ batch_id: batchId, student_id: studentId });
    fetchBatchData();
  };

  const downloadCSV = () => {
    const sHeaders = ["Full Name", "Parent Name", "Phone"];
    const sRows = assignedStudents.map(s => [s.full_name, s.parent_name, s.parent_phone]);
    const sContent = [sHeaders, ...sRows].map(e => e.join(",")).join("\n");
    const sBlob = new Blob([sContent], { type: 'text/csv' });
    const sUrl = URL.createObjectURL(sBlob);
    const sLink = document.createElement("a");
    sLink.href = sUrl;
    sLink.download = `students_${batch?.name}.csv`;
    sLink.click();
  };

  const filteredStudents = useMemo(() => {
    return assignedStudents.filter(s => s.full_name.toLowerCase().includes(studentTableSearch.toLowerCase()));
  }, [assignedStudents, studentTableSearch]);

  const filteredTeachers = useMemo(() => {
    return assignedTeachers.filter(t => t.full_name.toLowerCase().includes(teacherTableSearch.toLowerCase()));
  }, [assignedTeachers, teacherTableSearch]);

  if (loading || !batch) return <div className="p-20 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto text-blue-600" /></div>;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 relative safe-pb">
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b z-20 px-4 sm:px-10 py-6 sm:py-8 safe-pt">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <button onClick={() => navigate('/owner/batches')} className="text-slate-400 font-black text-[10px] uppercase mb-2 flex items-center gap-1 hover:text-blue-600 transition-colors">
              <ChevronLeft className="w-4 h-4" /> Back to list
            </button>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-none">{batch.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button onClick={downloadCSV} className="flex-1 sm:flex-none h-11 px-4 border border-slate-200 bg-white text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-50 transition-all">
              <Download className="w-4 h-4" /> Export
            </button>
            <button onClick={() => setShowTeacherModal(true)} className="flex-1 sm:flex-none h-11 px-4 border border-indigo-100 bg-indigo-50 text-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-indigo-100 transition-all">
              <TeacherIcon className="w-4 h-4" /> Add Teacher
            </button>
            <button onClick={() => setShowStudentModal(true)} className="w-full sm:flex-none h-12 px-6 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95">
              <UserPlus className="w-4 h-4" /> Add Student
            </button>
          </div>
        </div>
      </header>

      <main className="p-4 sm:p-10 space-y-12 max-w-[1600px] mx-auto">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Students List */}
          <section className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
            <div className="px-6 sm:px-10 py-6 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
                <Users className="w-5 h-5 text-blue-600" /> Students ({assignedStudents.length})
              </h3>
              <div className="relative w-full sm:w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                <input value={studentTableSearch} onChange={e => setStudentTableSearch(e.target.value)} placeholder="Filter roster..." className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-100 transition-all" />
              </div>
            </div>
            
            {/* Desktop View Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 tracking-widest">
                  <tr><th className="px-10 py-5">Student Identity</th><th className="px-10 py-5">Parent Contact</th><th className="px-10 py-5 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudents.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-10 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-black">{s.full_name.charAt(0)}</div>
                          <span className="font-black text-slate-800 cursor-pointer hover:text-blue-600 transition-colors" onClick={() => navigate(`/owner/student/${s.id}`)}>{s.full_name}</span>
                        </div>
                      </td>
                      <td className="px-10 py-6 text-xs font-bold text-slate-500">{s.parent_name} • {s.parent_phone}</td>
                      <td className="px-10 py-6 text-right">
                        <button onClick={() => handleRemoveStudent(s.id)} className="p-2.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View List */}
            <div className="sm:hidden divide-y divide-slate-50">
              {filteredStudents.map(s => (
                <div key={s.id} className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-black text-lg">{s.full_name.charAt(0)}</div>
                    <div onClick={() => navigate(`/owner/student/${s.id}`)}>
                      <p className="font-black text-slate-900 leading-none">{s.full_name}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{s.parent_name}</p>
                    </div>
                  </div>
                  <button onClick={() => handleRemoveStudent(s.id)} className="p-3 text-slate-300 active:text-red-600"><Trash2 className="w-5 h-5" /></button>
                </div>
              ))}
            </div>
          </section>

          {/* Teachers List */}
          <section className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
            <div className="px-6 sm:px-10 py-6 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
                <TeacherIcon className="w-5 h-5 text-indigo-600" /> Faculty ({assignedTeachers.length})
              </h3>
              <div className="relative w-full sm:w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                <input value={teacherTableSearch} onChange={e => setTeacherTableSearch(e.target.value)} placeholder="Filter staff..." className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-100 transition-all" />
              </div>
            </div>

            {/* Desktop View Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 tracking-widest">
                  <tr><th className="px-10 py-5">Faculty Member</th><th className="px-10 py-5">Domain</th><th className="px-10 py-5 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredTeachers.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-10 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-black">{t.full_name.charAt(0)}</div>
                          <span className="font-black text-slate-800 cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => navigate(`/owner/teacher/${t.id}`)}>{t.full_name}</span>
                        </div>
                      </td>
                      <td className="px-10 py-6"><span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase rounded-lg tracking-widest">{t.subject || 'Faculty'}</span></td>
                      <td className="px-10 py-6 text-right">
                        <button onClick={() => handleRemoveTeacher(t.id)} className="p-2.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View List */}
            <div className="sm:hidden divide-y divide-slate-50">
              {filteredTeachers.map(t => (
                <div key={t.id} className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-lg">{t.full_name.charAt(0)}</div>
                    <div onClick={() => navigate(`/owner/teacher/${t.id}`)}>
                      <p className="font-black text-slate-900 leading-none">{t.full_name}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{t.subject || 'Faculty'}</p>
                    </div>
                  </div>
                  <button onClick={() => handleRemoveTeacher(t.id)} className="p-3 text-slate-300 active:text-red-600"><Trash2 className="w-5 h-5" /></button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Class Updates & Homework section - Mobile optimized */}
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-3">
              <ClipboardList className="w-6 h-6 text-indigo-600" /> Academic Updates
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {topics.map(topic => (
              <div key={topic.id} className="bg-white p-6 sm:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group overflow-hidden">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
                  <div>
                    <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase rounded-xl tracking-widest">
                      {new Date(topic.class_date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </span>
                    <h4 className="text-xl font-black text-slate-900 mt-4 leading-tight">{topic.topic_title}</h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5 sm:flex-col items-start sm:items-end">
                    <span className="flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-600 text-[9px] font-black rounded-lg uppercase">Done: {topic.stats.done}</span>
                    <span className="flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 text-[9px] font-black rounded-lg uppercase">Fail: {topic.stats.not_done}</span>
                    <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 text-[9px] font-black rounded-lg uppercase">Pending: {topic.stats.pending}</span>
                  </div>
                </div>
                {topic.topic_description && (
                  <p className="text-sm text-slate-500 font-medium mb-6 leading-relaxed line-clamp-3 italic">
                    {topic.topic_description}
                  </p>
                )}
                <div className="pt-6 border-t border-slate-50">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <HelpCircle className="w-3.5 h-3.5" /> Assignment Log
                  </p>
                  <p className="text-sm font-bold text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    {topic.homework || "No specific tasks assigned."}
                  </p>
                </div>
              </div>
            ))}
            {topics.length === 0 && (
              <div className="col-span-full py-24 text-center border-2 border-dashed border-slate-200 rounded-[3rem] text-slate-300 font-black uppercase tracking-[0.2em] italic">
                No published updates
              </div>
            )}
          </div>
        </section>
      </main>

      {(showTeacherModal || showStudentModal) && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-[2.5rem] sm:rounded-[3rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 sm:px-10 py-6 sm:py-8 border-b flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">
                  {showTeacherModal ? 'Assign Faculty' : 'Enroll Student'}
                </h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Database Repository</p>
              </div>
              <button onClick={() => { setShowTeacherModal(false); setShowStudentModal(false); setSearchTerm(''); }} className="p-3 bg-white border border-slate-100 rounded-full shadow-sm hover:bg-red-50 hover:text-red-500 transition-all active:scale-90"><X /></button>
            </div>
            
            <div className="p-6 sm:p-10 pb-4">
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input placeholder="Search directory..." className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all font-bold text-sm" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 sm:px-10 pb-10 space-y-3 custom-scrollbar">
              {(showTeacherModal ? allTeachers : allStudents).filter(item => (item.full_name || '').toLowerCase().includes(searchTerm.toLowerCase())).map(item => (
                <div key={item.id} className="p-5 flex justify-between items-center rounded-[1.5rem] hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${showTeacherModal ? 'bg-indigo-50 text-indigo-600' : 'bg-blue-50 text-blue-600'}`}>{item.full_name.charAt(0)}</div>
                    <span className="font-bold text-slate-800">{item.full_name}</span>
                  </div>
                  <button onClick={() => showTeacherModal ? handleAssignTeacher(item.id) : handleAssignStudent(item.id)} className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shadow-lg transition-all active:scale-95 ${showTeacherModal ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-100'}`}>Assign</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const TeacherModule: React.FC<{ instituteId: string }> = ({ instituteId }) => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ 
    fullName: '', 
    email: '', 
    password: '', 
    subject: '' 
  });

  useEffect(() => { if (instituteId) fetchTeachers(); }, [instituteId]);

  const fetchTeachers = async () => {
    const { data } = await supabase.from('teachers').select('*').eq('institute_id', instituteId).order('created_at', { ascending: false });
    if (data) setTeachers(data);
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { error } = await supabase.from('teachers').insert([{
        institute_id: instituteId,
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        login_password: formData.password,
        subject: formData.subject.trim(),
        status: 'ACTIVE'
      }]);
      if (error) throw error;
      setShowAdd(false);
      setFormData({ fullName: '', email: '', password: '', subject: '' });
      fetchTeachers();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900 leading-tight">Faculty Directory</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">Institutional academic staff</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="w-full sm:w-auto h-12 bg-indigo-600 text-white px-6 rounded-xl flex items-center justify-center gap-2 font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">
          <Plus className="w-5 h-5" /> New Teacher
        </button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {teachers.map(t => (
          <div key={t.id} onClick={() => navigate(`/owner/teacher/${t.id}`)} className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer group relative overflow-hidden">
            <div className="flex justify-between items-start mb-6">
              <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-xl shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all">
                {t.full_name?.charAt(0) || 'T'}
              </div>
              <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-500 transition-all translate-x-1 group-hover:translate-x-0" />
            </div>
            <h3 className="font-black text-xl text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">{t.full_name}</h3>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-2">
               <BookOpen className="w-3.5 h-3.5" /> {t.subject || 'Academic Faculty'}
            </p>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-[2.5rem] sm:rounded-[3rem] w-full max-w-xl p-8 sm:p-12 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-2xl font-black text-slate-900 leading-none">Register Faculty</h2>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-2">New staff profile creation</p>
              </div>
              <button onClick={() => setShowAdd(false)} className="p-3 bg-slate-50 rounded-full hover:bg-red-50 hover:text-red-500 transition-all"><X /></button>
            </div>
            
            <form onSubmit={handleAddTeacher} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Legal Name</label>
                <div className="relative">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    required 
                    className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-600/10 focus:border-indigo-600 transition-all font-bold text-slate-800"
                    placeholder="e.g. Alan Turing"
                    value={formData.fullName} 
                    onChange={e => setFormData({...formData, fullName: e.target.value})} 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email (Access)</label>
                  <div className="relative">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input 
                      required 
                      type="email"
                      className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-slate-800"
                      placeholder="staff@monitor.com"
                      value={formData.email} 
                      onChange={e => setFormData({...formData, email: e.target.value})} 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Secure Key</label>
                  <div className="relative">
                    <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input 
                      required 
                      type="password"
                      className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-slate-800"
                      placeholder="••••••••"
                      value={formData.password} 
                      onChange={e => setFormData({...formData, password: e.target.value})} 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Academic Domain</label>
                <div className="relative">
                  <BookOpen className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-slate-800"
                    placeholder="e.g. Theoretical Physics"
                    value={formData.subject} 
                    onChange={e => setFormData({...formData, subject: e.target.value})} 
                  />
                </div>
              </div>

              <div className="pt-6 flex flex-col gap-3">
                <button 
                  type="submit" 
                  disabled={submitting} 
                  className="w-full h-14 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Finalize Registration"}
                </button>
                <button type="button" onClick={() => setShowAdd(false)} className="w-full py-2 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-colors">Dismiss</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const StudentModule: React.FC<{ instituteId: string }> = ({ instituteId }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ 
    fullName: '', 
    parentName: '', 
    parentPhone: '',
    parentEmail: '',
    parentPassword: ''
  });

  useEffect(() => { if (instituteId) fetchStudents(); }, [instituteId]);

  const fetchStudents = async () => {
    const { data } = await supabase.from('students').select('*').eq('institute_id', instituteId).order('created_at', { ascending: false });
    if (data) setStudents(data);
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.parentPassword.length < 4) {
      alert("Password must be at least 4 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from('students').insert([{
        institute_id: instituteId,
        full_name: formData.fullName.trim(),
        parent_name: formData.parentName.trim(),
        parent_phone: formData.parentPhone.trim(),
        parent_email: formData.parentEmail.trim().toLowerCase(),
        parent_password: formData.parentPassword,
        status: 'ACTIVE'
      }]);
      if (error) throw error;
      setShowAdd(false);
      setFormData({ fullName: '', parentName: '', parentPhone: '', parentEmail: '', parentPassword: '' });
      fetchStudents();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900 leading-tight">Student Repository</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">Academic profiles and family records</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="w-full sm:w-auto h-12 bg-blue-600 text-white px-6 rounded-xl flex items-center justify-center gap-2 font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95">
          <Plus className="w-5 h-5" /> New Student
        </button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {students.map(s => (
          <div key={s.id} onClick={() => navigate(`/owner/student/${s.id}`)} className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer group relative overflow-hidden">
            <div className="flex justify-between items-start mb-6">
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-black text-xl shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                {s.full_name.charAt(0)}
              </div>
              <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 transition-all translate-x-1 group-hover:translate-x-0" />
            </div>
            <h3 className="font-black text-xl text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">{s.full_name}</h3>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-2">
               <User className="w-3.5 h-3.5" /> Parent: {s.parent_name}
            </p>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-[2.5rem] sm:rounded-[3rem] w-full max-w-xl p-8 sm:p-12 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-2xl font-black text-slate-900 leading-none">Enrollment</h2>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-2">New academic record creation</p>
              </div>
              <button onClick={() => setShowAdd(false)} className="p-3 bg-slate-50 rounded-full hover:bg-red-50 hover:text-red-500 transition-all"><X /></button>
            </div>
            
            <form onSubmit={handleAddStudent} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Student Full Name</label>
                <div className="relative">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input required className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all font-bold text-slate-800" placeholder="e.g. John Doe" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Parent Name</label>
                  <div className="relative">
                    <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input required className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-slate-800" placeholder="e.g. Robert Doe" value={formData.parentName} onChange={e => setFormData({...formData, parentName: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Contact Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input required className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-slate-800" placeholder="+1 (555) 000-0000" value={formData.parentPhone} onChange={e => setFormData({...formData, parentPhone: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Parent Email (Login)</label>
                  <div className="relative">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input 
                      required 
                      type="email"
                      className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-slate-800" 
                      placeholder="parent@domain.com" 
                      value={formData.parentEmail} 
                      onChange={e => setFormData({...formData, parentEmail: e.target.value})} 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Family Password</label>
                  <div className="relative">
                    <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                    <input 
                      required 
                      type="password"
                      className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-200 rounded-2xl outline-none transition-all font-bold text-slate-800" 
                      placeholder="••••••••" 
                      value={formData.parentPassword} 
                      onChange={e => setFormData({...formData, parentPassword: e.target.value})} 
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex flex-col gap-3">
                <button type="submit" disabled={submitting} className="w-full h-14 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-100 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3">
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Finalize Enrollment"}
                </button>
                <button type="button" onClick={() => setShowAdd(false)} className="w-full py-2 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-colors text-center">Dismiss</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const TeacherDetailView: React.FC = () => {
  const { id: teacherId } = useParams();
  const navigate = useNavigate();
  const [teacher, setTeacher] = useState<any | null>(null);
  const [assignedBatches, setAssignedBatches] = useState<Batch[]>([]);
  const [allBatches, setAllBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => { if (teacherId) fetchTeacherDetails(); }, [teacherId]);

  const fetchTeacherDetails = async () => {
    setLoading(true);
    try {
      const { data: teacherData } = await supabase.from('teachers').select('*').eq('id', teacherId).single();
      if (teacherData) {
        setTeacher(teacherData);
        const { data: maps } = await supabase.from('batch_teachers').select('batch_id').eq('teacher_id', teacherId);
        if (maps && maps.length > 0) {
          const { data: batches } = await supabase.from('batches').select('*').in('id', maps.map(m => m.batch_id));
          if (batches) setAssignedBatches(batches);
        } else setAssignedBatches([]);
        const { data: instBatches } = await supabase.from('batches').select('*').eq('institute_id', teacherData.institute_id);
        if (instBatches) setAllBatches(instBatches);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleAssignBatch = async (batchId: string) => {
    const { error } = await supabase.from('batch_teachers').insert([{ batch_id: batchId, teacher_id: teacherId }]);
    if (error) alert("Already assigned or error occurred.");
    else { fetchTeacherDetails(); setShowAssignModal(false); }
  };

  if (loading || !teacher) return <div className="p-20 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto text-indigo-600" /></div>;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 relative safe-pb">
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b z-20 px-4 sm:px-10 py-6 sm:py-8 safe-pt">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <button onClick={() => navigate('/owner/teachers')} className="text-slate-400 font-black text-[10px] uppercase mb-2 flex items-center gap-1 hover:text-indigo-600 transition-colors">
              <ChevronLeft className="w-4 h-4" /> Faculty Directory
            </button>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-none">{teacher.full_name}</h1>
          </div>
          <button onClick={() => setShowAssignModal(true)} className="w-full sm:w-auto h-12 px-6 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">
            <Layers className="w-4 h-4" /> Link Class Batch
          </button>
        </div>
      </header>
      
      <main className="p-4 sm:p-10 max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10">
        <section className="bg-white rounded-[2.5rem] border border-slate-100 p-10 h-fit space-y-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
            <Briefcase className="w-5 h-5 text-indigo-600" /> Personnel Profile
          </h3>
          <div className="space-y-6">
            <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1.5">Direct Email</label><p className="font-black text-slate-800 break-all">{teacher.email || 'N/A'}</p></div>
            <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1.5">Assigned Domain</label><p className="font-black text-slate-800">{teacher.subject || 'Faculty'}</p></div>
            <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1.5">Employment Status</label><p className="text-green-600 font-black flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> {teacher.status}</p></div>
          </div>
        </section>

        <section className="lg:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
          <div className="px-8 sm:px-10 py-8 border-b bg-slate-50/50 flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight leading-none">Mapped Batches ({assignedBatches.length})</h3>
          </div>
          
          {/* Responsive Batch Display */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest">
                <tr><th className="px-10 py-5">Identified Batch</th><th className="px-10 py-5">Schedule</th><th className="px-10 py-5 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {assignedBatches.map(b => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-10 py-6 font-black text-slate-800">{b.name}</td>
                    <td className="px-10 py-6">
                      <div className="flex flex-wrap gap-1">
                        {b.days.map(d => <span key={d} className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[8px] font-black uppercase rounded">{d}</span>)}
                      </div>
                    </td>
                    <td className="px-10 py-6 text-right">
                      <button onClick={() => supabase.from('batch_teachers').delete().match({ batch_id: b.id, teacher_id: teacherId }).then(() => fetchTeacherDetails())} className="p-3 text-slate-200 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sm:hidden divide-y divide-slate-50">
            {assignedBatches.map(b => (
              <div key={b.id} className="p-6 flex flex-col gap-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-black text-slate-900 text-lg leading-tight">{b.name}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {b.days.map(d => <span key={d} className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[8px] font-black uppercase rounded">{d}</span>)}
                    </div>
                  </div>
                  <button onClick={() => supabase.from('batch_teachers').delete().match({ batch_id: b.id, teacher_id: teacherId }).then(() => fetchTeacherDetails())} className="p-2 text-slate-300 active:text-red-600">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
            {assignedBatches.length === 0 && <div className="p-12 text-center text-slate-300 italic">No batches linked.</div>}
          </div>
        </section>
      </main>

      {showAssignModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-[2.5rem] sm:rounded-[3rem] w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 sm:px-10 py-6 sm:py-8 border-b flex justify-between items-center bg-slate-50/50">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight">Assign Classroom</h3>
              <button onClick={() => setShowAssignModal(false)} className="p-3 bg-white border border-slate-100 rounded-full hover:bg-red-50 hover:text-red-500 transition-all active:scale-90 shadow-sm"><X /></button>
            </div>
            <div className="p-6 sm:p-10 pb-4">
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input placeholder="Find existing batch..." className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-sm" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 sm:px-10 pb-10 space-y-3 custom-scrollbar">
              {allBatches.filter(b => b.name.toLowerCase().includes(searchTerm.toLowerCase())).map(b => (
                <div key={b.id} className="p-5 flex justify-between items-center rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group">
                  <div>
                    <p className="font-black text-slate-800 text-lg">{b.name}</p>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{b.days.join(', ')}</p>
                  </div>
                  <button onClick={() => handleAssignBatch(b.id)} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">Assign</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StudentDetailView: React.FC = () => {
  const { id: studentId } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'ATTENDANCE' | 'EXAMS' | 'HOMEWORK'>('ATTENDANCE');
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [homeworkData, setHomeworkData] = useState<any[]>([]);
  const [assignedBatches, setAssignedBatches] = useState<Batch[]>([]);
  const [allBatches, setAllBatches] = useState<Batch[]>([]);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => { if (studentId) fetchData(); }, [studentId, dateFrom, dateTo]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: sData } = await supabase.from('students').select('*').eq('id', studentId).single();
      if (!sData) return;
      setStudent(sData);
      const { data: attData } = await supabase.from('attendance').select('*, batches(name)').eq('student_id', studentId).gte('date', dateFrom).lte('date', dateTo).order('date', { ascending: false });
      if (attData) setAttendance(attData);
      const { data: bs } = await supabase.from('batch_students').select('batch_id').eq('student_id', studentId);
      const batchIds = bs?.map(m => m.batch_id) || [];
      if (batchIds.length > 0) {
        const { data: bData } = await supabase.from('batches').select('*').in('id', batchIds);
        if (bData) setAssignedBatches(bData);
        const { data: examList = [] } = await supabase.from('exams').select('id, title, exam_date, total_marks, passing_percent, batch_id, batches(name)').in('batch_id', batchIds).order('exam_date', { ascending: false });
        if (examList && examList.length > 0) {
          const examIds = examList.map(e => e.id);
          const { data: resultsData } = await supabase.from('exam_results').select('exam_id, scored, status, answer_sheet_url').eq('student_id', studentId).in('exam_id', examIds);
          const enriched = examList.map(ex => ({ ...ex, result: resultsData?.find(r => r.exam_id === ex.id) }));
          setExams(enriched);
        } else setExams([]);
        const { data: topics } = await supabase.from('class_topics').select('*, batches(name)').in('batch_id', batchIds).order('class_date', { ascending: false });
        if (topics) {
          const { data: statuses } = await supabase.from('homework_status').select('*').eq('student_id', studentId).in('topic_id', topics.map(t => t.id));
          const hwEnriched = topics.map(t => ({ ...t, statusRecord: statuses?.find(s => s.topic_id === t.id) }));
          setHomeworkData(hwEnriched);
        }
      } else {
        setAssignedBatches([]);
        setExams([]);
        setHomeworkData([]);
      }
      const { data: instBatches } = await supabase.from('batches').select('*').eq('institute_id', sData.institute_id);
      if (instBatches) setAllBatches(instBatches);
    } catch (err) { console.error("FETCH_ERROR:", err); }
    finally { setLoading(false); }
  };

  const attSummary = useMemo(() => {
    const total = attendance.length;
    const present = attendance.filter(a => a.status === 'PRESENT' || a.status === 'P').length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent: total - present, rate };
  }, [attendance]);

  const handlePrint = () => window.print();

  const handleAssignBatch = async (batchId: string) => {
    const { error } = await supabase.from('batch_students').insert([{ batch_id: batchId, student_id: studentId }]);
    if (error) alert("Already enrolled in this batch.");
    else { fetchData(); setShowAssignModal(false); }
  };

  const setFilterRange = (days: number) => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - days);
    setDateTo(to.toISOString().split('T')[0]);
    setDateFrom(from.toISOString().split('T')[0]);
  };

  if (loading || !student) return <div className="p-20 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto text-blue-600" /></div>;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 relative safe-pb">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { background: white !important; }
          .print-card { border: 1px solid #e2e8f0 !important; box-shadow: none !important; }
        }
      `}</style>

      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b z-20 px-4 sm:px-10 py-6 sm:py-8 no-print safe-pt">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <button onClick={() => navigate('/owner/students')} className="text-slate-400 font-black text-[10px] uppercase mb-2 flex items-center gap-1 hover:text-blue-600 transition-colors">
              <ChevronLeft className="w-4 h-4" /> Student Repository
            </button>
            <div className="flex items-center gap-4">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-none">{student.full_name}</h1>
              <span className="hidden sm:inline-block px-3 py-1 bg-blue-50 text-blue-600 text-[9px] font-black uppercase rounded-lg tracking-widest border border-blue-100">ID: {student.id.slice(0, 8)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button onClick={handlePrint} className="flex-1 sm:flex-none h-12 px-5 border border-slate-200 bg-white text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-50 transition-all shadow-sm">
              <Printer className="w-4 h-4" /> Print Report
            </button>
            <button onClick={() => setShowAssignModal(true)} className="flex-1 sm:flex-none h-12 px-6 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95">
              <Plus className="w-4 h-4" /> Assign Batch
            </button>
          </div>
        </div>
      </header>

      <main className="p-4 sm:p-10 space-y-10 max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
          <div className="lg:col-span-1 bg-white p-8 sm:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-8 h-fit no-print">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-3"><Briefcase className="w-5 h-5 text-blue-600" /> Roster Info</h3>
            <div className="space-y-6">
              <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1.5">Primary Parent</label><p className="font-black text-slate-800 text-lg leading-tight">{student.parent_name}</p></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1.5">Contact Line</label><p className="font-black text-slate-800 flex items-center gap-2"><Phone className="w-4 h-4 text-slate-300" /> {student.parent_phone}</p></div>
              <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1.5">Active Enrollments</label>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {assignedBatches.map(b => (
                    <span key={b.id} className="px-3 py-1 bg-slate-50 text-slate-500 text-[9px] font-black uppercase rounded-lg border border-slate-100">{b.name}</span>
                  ))}
                  {assignedBatches.length === 0 && <span className="text-xs italic text-slate-400 font-medium">Not enrolled in any active batch</span>}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-10">
            {/* Custom Responsive Tab Bar */}
            <div className="flex p-1.5 bg-slate-100 rounded-2xl w-full sm:w-fit no-print overflow-x-auto custom-scrollbar whitespace-nowrap">
              <button onClick={() => setActiveTab('ATTENDANCE')} className={`flex-1 sm:flex-none px-6 sm:px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 ${activeTab === 'ATTENDANCE' ? 'bg-white text-blue-600 shadow-xl shadow-blue-900/5' : 'text-slate-400 hover:text-slate-600'}`}>Attendance</button>
              <button onClick={() => setActiveTab('EXAMS')} className={`flex-1 sm:flex-none px-6 sm:px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 ${activeTab === 'EXAMS' ? 'bg-white text-blue-600 shadow-xl shadow-blue-900/5' : 'text-slate-400 hover:text-slate-600'}`}>Academic Index</button>
              <button onClick={() => setActiveTab('HOMEWORK')} className={`flex-1 sm:flex-none px-6 sm:px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 ${activeTab === 'HOMEWORK' ? 'bg-white text-blue-600 shadow-xl shadow-blue-900/5' : 'text-slate-400 hover:text-slate-600'}`}>Task Log</button>
            </div>

            {activeTab === 'ATTENDANCE' && (
              <section className="space-y-8 animate-in fade-in duration-500 slide-in-from-bottom-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 no-print">
                  <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:border-blue-200 transition-all">
                    <div className="w-16 h-16 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform"><TrendingUp className="w-8 h-8" /></div>
                    <div><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Efficiency</p><p className="text-2xl font-black text-slate-800">{attSummary.rate}%</p></div>
                  </div>
                  <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:border-blue-200 transition-all">
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-black text-2xl shadow-sm group-hover:scale-110 transition-transform">{attSummary.present}</div>
                    <div><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Days Logged</p><p className="text-2xl font-black text-slate-800">Present</p></div>
                  </div>
                  <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:border-red-200 transition-all">
                    <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center font-black text-2xl shadow-sm group-hover:scale-110 transition-transform">{attSummary.absent}</div>
                    <div><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Days Logged</p><p className="text-2xl font-black text-slate-800">Absent</p></div>
                  </div>
                </div>

                <div className="bg-white p-6 sm:p-8 rounded-[2rem] border border-slate-100 flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-6 no-print shadow-sm">
                  <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <button onClick={() => setFilterRange(7)} className="flex-1 sm:flex-none px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 transition-colors border border-slate-100">7 Days</button>
                    <button onClick={() => setFilterRange(30)} className="flex-1 sm:flex-none px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 transition-colors border border-slate-100">30 Days</button>
                    <button onClick={() => setFilterRange(90)} className="flex-1 sm:flex-none px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 transition-colors border border-slate-100">Quarter</button>
                  </div>
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="flex flex-col gap-1.5 flex-1 sm:flex-none">
                      <label className="text-[9px] font-black uppercase text-slate-400 ml-1">From</label>
                      <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-xs font-black outline-none focus:ring-2 focus:ring-blue-100 w-full" />
                    </div>
                    <div className="flex flex-col gap-1.5 flex-1 sm:flex-none">
                      <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Until</label>
                      <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-xs font-black outline-none focus:ring-2 focus:ring-blue-100 w-full" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm print-card">
                   {/* Mobile View Attendance List */}
                  <div className="sm:hidden divide-y divide-slate-50">
                    {attendance.map(a => (
                      <div key={a.id} className="p-6 flex items-center justify-between">
                        <div>
                          <p className="font-black text-slate-800 text-sm leading-none">{new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                          <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{a.batches?.name || 'Session'}</p>
                        </div>
                        <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${a.status === 'PRESENT' || a.status === 'P' ? 'bg-green-600 text-white shadow-lg shadow-green-100' : 'bg-red-600 text-white shadow-lg shadow-red-100'}`}>
                          {a.status === 'PRESENT' || a.status === 'P' ? 'Present' : 'Absent'}
                        </span>
                      </div>
                    ))}
                    {attendance.length === 0 && <div className="p-12 text-center text-slate-300 italic">No records.</div>}
                  </div>

                  <table className="hidden sm:table w-full text-left">
                    <thead className="bg-slate-50 text-[10px] uppercase font-black text-slate-400 tracking-widest">
                      <tr><th className="px-10 py-5">Academic Date</th><th className="px-10 py-5">Assigned Batch</th><th className="px-10 py-5 text-right">Verification</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {attendance.map(a => (
                        <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-10 py-6 font-black text-slate-700">{new Date(a.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</td>
                          <td className="px-10 py-6 font-bold text-slate-400 uppercase text-[10px] tracking-widest">{a.batches?.name || 'Class Session'}</td>
                          <td className="px-10 py-6 text-right">
                            <span className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ${a.status === 'PRESENT' || a.status === 'P' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                              {a.status === 'PRESENT' || a.status === 'P' ? 'Present' : 'Absent'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === 'EXAMS' && (
              <section className="space-y-8 animate-in fade-in duration-500 slide-in-from-bottom-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 no-print">
                  <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:border-indigo-200 transition-all">
                    <div className="w-16 h-16 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform"><BarChart3 className="w-8 h-8" /></div>
                    <div>
                      <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Performance</p>
                      <p className="text-2xl font-black text-slate-800">
                        {exams.filter(e => e.result).length > 0 ? 
                          Math.round(exams.filter(e => e.result).reduce((acc: number, curr: any) => acc + (curr.result.scored / curr.total_marks), 0) / exams.filter(e => e.result).length * 100) : 0}%
                        <span className="text-[10px] text-slate-300 ml-2 uppercase">Mean</span>
                      </p>
                    </div>
                  </div>
                  <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:border-amber-200 transition-all">
                    <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform"><FileText className="w-8 h-8" /></div>
                    <div><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Assessments</p><p className="text-2xl font-black text-slate-800">{exams.filter(e => e.result).length} <span className="text-[10px] text-slate-300 uppercase">Tracked</span></p></div>
                  </div>
                </div>

                <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
                  <div className="px-8 sm:px-10 py-6 sm:py-8 border-b bg-slate-50/50">
                    <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Academic History Ledger</h3>
                  </div>
                  <div className="divide-y divide-slate-50">
                    {exams.map(ex => {
                      const hasResult = !!ex.result;
                      const scorePercent = hasResult ? (ex.result.scored / ex.total_marks) * 100 : 0;
                      const passingPercent = ex.passing_percent || 35;
                      let status = ex.result?.status;
                      if (status === 'AUTO' || !status) status = scorePercent >= passingPercent ? 'PASS' : 'FAIL';

                      return (
                        <div key={ex.id} className="p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:bg-slate-50 transition-colors group">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-center gap-3">
                              <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[8px] font-black uppercase rounded-lg tracking-widest">{ex.batches?.name}</span>
                              <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-1.5"><Calendar className="w-3 h-3" /> {new Date(ex.exam_date).toLocaleDateString()}</span>
                            </div>
                            <h4 className="text-xl font-black text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">{ex.title}</h4>
                            {ex.result?.answer_sheet_url && (
                              <a href={ex.result.answer_sheet_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-indigo-600 text-[10px] font-black uppercase tracking-widest hover:underline">
                                <LinkIcon className="w-3.5 h-3.5" /> Assessment Document
                              </a>
                            )}
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-10 bg-slate-50 sm:bg-transparent p-6 sm:p-0 rounded-[2rem] border border-slate-100 sm:border-0">
                            <div className="text-left sm:text-right">
                              <p className="text-[9px] font-black uppercase text-slate-400 mb-2 tracking-widest">Points Yield</p>
                              {hasResult ? (
                                <div className="space-y-1">
                                  <p className="text-3xl font-black text-slate-900 leading-none">{ex.result.scored} <span className="text-slate-300 text-sm">/ {ex.total_marks}</span></p>
                                  <span className={`inline-block px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-sm ${status === 'PASS' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>{status}</span>
                                </div>
                              ) : <p className="text-sm font-bold text-slate-300 italic">Unrecorded</p>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {exams.length === 0 && <div className="p-20 text-center text-slate-300 italic">No examination records.</div>}
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'HOMEWORK' && (
              <section className="space-y-8 animate-in fade-in duration-500 slide-in-from-bottom-2">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Homework Audit</h3>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{homeworkData.length} Lessons</span>
                </div>
                
                <div className="space-y-6">
                  {homeworkData.map(item => {
                    const status = item.statusRecord?.status || 'PENDING';
                    return (
                      <div key={item.id} className="bg-white p-8 sm:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-8 group hover:shadow-xl transition-all">
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center gap-4">
                             <span className="px-4 py-1.5 bg-slate-50 text-slate-400 text-[9px] font-black uppercase rounded-xl tracking-widest border border-slate-100">{new Date(item.class_date).toLocaleDateString()}</span>
                             <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">{item.batches?.name}</span>
                          </div>
                          <h4 className="text-2xl font-black text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">{item.topic_title}</h4>
                          <div className="bg-slate-50 p-6 rounded-[1.5rem] border border-slate-100">
                             <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2"><ClipboardList className="w-3.5 h-3.5" /> Assigned Task</p>
                             <p className="text-sm font-bold text-slate-700 leading-relaxed italic">{item.homework || "None specifically assigned."}</p>
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-start sm:items-end gap-4 min-w-[160px]">
                           <span className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl transition-all ${
                             status === 'DONE' ? 'bg-green-600 text-white shadow-green-100' : 
                             status === 'NOT_DONE' ? 'bg-red-600 text-white shadow-red-100' : 'bg-amber-500 text-white shadow-amber-100'
                           }`}>
                             {status === 'DONE' && <CheckCircle2 className="w-4 h-4" />}
                             {status === 'NOT_DONE' && <XCircle className="w-4 h-4" />}
                             {status === 'PENDING' && <HelpCircle className="w-4 h-4" />}
                             {status}
                           </span>
                           {status === 'NOT_DONE' && item.statusRecord?.reason && (
                             <div className="p-4 bg-red-50 text-red-700 rounded-2xl text-[10px] font-bold max-w-[240px] text-left sm:text-right border border-red-100 animate-in zoom-in-95 duration-200">
                               Note: {item.statusRecord.reason}
                             </div>
                           )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      {showAssignModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-white rounded-t-[2.5rem] sm:rounded-[3rem] w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 sm:px-10 py-6 sm:py-8 border-b flex justify-between items-center bg-slate-50/50 shrink-0">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight">Roster Enrollment</h3>
              <button onClick={() => setShowAssignModal(false)} className="p-3 bg-white border border-slate-100 rounded-full hover:bg-red-50 hover:text-red-500 transition-all active:scale-90 shadow-sm"><X /></button>
            </div>
            <div className="p-6 sm:p-10 pb-4 shrink-0">
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input placeholder="Search batch directory..." className="w-full h-14 pl-14 pr-6 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-600 transition-all font-bold text-sm" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 sm:px-10 pb-10 space-y-3 custom-scrollbar">
              {allBatches.filter(b => b.name.toLowerCase().includes(searchTerm.toLowerCase())).map(b => (
                <div key={b.id} className="p-5 flex justify-between items-center rounded-[1.5rem] hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group">
                  <div>
                    <p className="font-black text-slate-800 text-lg leading-none">{b.name}</p>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-2">{b.days.join(', ')} • {b.start_time}</p>
                  </div>
                  {assignedBatches.some(ab => ab.id === b.id) ? (
                    <span className="px-4 py-2 bg-green-50 text-green-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-green-100">Active</span>
                  ) : (
                    <button onClick={() => handleAssignBatch(b.id)} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95">Enroll</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;