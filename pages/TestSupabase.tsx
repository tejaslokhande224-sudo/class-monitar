
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { config } from '../lib/config';
import { ShieldCheck, AlertCircle, Loader2, ArrowLeft, Settings, Globe, Terminal, CheckCircle2 } from 'lucide-react';
// Updated import to react-router for compatibility with modern environments
import { Link } from 'react-router';

const TestSupabase: React.FC = () => {
  const [data, setData] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: institutes, error: err } = await supabase
          .from('institutes')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (err) throw err;
        setData(institutes || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-lg shadow-lg shadow-indigo-200">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">System Connection Diagnostic</h1>
          </div>
          <Link to="/" className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Access Hub
          </Link>
        </div>

        {/* Config Status Box */}
        <div className="mb-8 bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl">
          <div className="flex items-center gap-2 mb-4 text-indigo-400 font-bold text-xs uppercase tracking-widest">
            <Terminal className="w-4 h-4" /> Static Configuration Active
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 rounded-lg border bg-indigo-500/10 border-indigo-500/20 text-indigo-300">
              <p className="text-[10px] uppercase opacity-60 mb-1">Target Endpoint</p>
              <p className="font-mono text-sm truncate">{config.supabaseUrl}</p>
            </div>
            <div className="p-3 rounded-lg border bg-green-500/10 border-green-500/20 text-green-300 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase opacity-60 mb-1">Client Status</p>
                <p className="font-mono text-sm">INITIALIZED</p>
              </div>
              <CheckCircle2 className="w-5 h-5 text-green-500" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border p-12 flex flex-col items-center justify-center text-slate-400 shadow-sm">
            <Loader2 className="w-10 h-10 animate-spin mb-4 text-indigo-600" />
            <p className="font-medium">Verifying live database connection...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-8 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-red-100 text-red-600 rounded-full">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-red-800 font-bold text-lg mb-2">Connection Error</h2>
                <p className="text-red-600 text-sm mb-4 leading-relaxed">{error}</p>
                <p className="mt-4 text-xs text-red-500 font-medium">
                  Hint: Ensure your Supabase project is active and the URL/Key in lib/config.ts match your project settings.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border shadow-xl overflow-hidden">
            <div className="px-6 py-5 border-b bg-slate-50/50 flex justify-between items-center">
              <div>
                <h2 className="font-bold text-slate-800 uppercase tracking-tight">Active Institutes</h2>
                <p className="text-xs text-slate-500">Live preview of database records</p>
              </div>
              <span className="text-[10px] font-bold px-3 py-1 bg-green-500 text-white rounded-full uppercase tracking-widest shadow-lg shadow-green-200">Connected</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b text-[10px] uppercase tracking-widest font-bold text-slate-400">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Institute Name</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {data.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-mono text-[11px] text-slate-400">{item.id.slice(0, 8)}...</td>
                      <td className="px-6 py-4 font-bold text-slate-700">{item.name}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          item.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {data.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-12 text-center text-slate-400 italic">No institutes found in database.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestSupabase;
