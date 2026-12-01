import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { Activity, ShieldAlert, Clock } from 'lucide-react';

export const ActivityLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await API.get('/activity-logs/index.php');
      if (res.data.success) {
        setLogs(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      <div className="border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2 text-indigo-600">
          <Activity size={22} />
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">System Activity Audit Trail</h2>
        </div>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time security logs tracking user logins, entity onboarding, KYC updates, and placement actions.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="p-4">Action</th>
              <th className="p-4">Role</th>
              <th className="p-4">Description</th>
              <th className="p-4">IP Address</th>
              <th className="p-4">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50">
                <td className="p-4 font-bold text-slate-800 font-sans">{log.action}</td>
                <td className="p-4 uppercase text-blue-600 font-bold text-[10px]">{log.role}</td>
                <td className="p-4 font-sans text-slate-700 text-xs">{log.description}</td>
                <td className="p-4 text-slate-500 text-[11px]">{log.ip_address}</td>
                <td className="p-4 text-slate-400 text-[10px]">{log.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
};
