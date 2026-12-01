import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { BarChart3, Download, FileSpreadsheet, Printer } from 'lucide-react';

export const ReportsPage = () => {
  const [reportType, setReportType] = useState('student');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, [reportType]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await API.get(`/reports/index.php?type=${reportType}`);
      if (res.data.success) {
        setReportData(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (reportData.length === 0) return;
    const headers = Object.keys(reportData[0]).join(',');
    const rows = reportData.map(row => Object.values(row).map(val => `"${val}"`).join(','));
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${reportType}_report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600">
            <BarChart3 size={22} />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Analytics & Report Center</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate and export system-wide reports for Students, Colleges, Trainers, Placements, and KYC.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={exportCSV}
            className="flex-1 sm:flex-none justify-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition cursor-pointer active:scale-95"
          >
            <FileSpreadsheet size={16} /> Export Excel / CSV
          </button>
          <button
            onClick={() => window.print()}
            className="flex-1 sm:flex-none justify-center bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer active:scale-95"
          >
            <Printer size={16} /> Print Report
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-xs font-bold text-slate-700">Select Report Dataset:</label>
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
        >
          <option value="student">Complete Student Report</option>
          <option value="college">College & Staff Report</option>
          <option value="trainer">Trainer Roster Report</option>
          <option value="placement">Campus Placement Drives Report</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">{reportType} Report ({reportData.length} Records)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                {reportData.length > 0 && Object.keys(reportData[0]).map((key) => (
                  <th key={key} className="p-3 capitalize">{key.replace(/_/g, ' ')}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportData.length === 0 ? (
                <tr><td className="p-6 text-center text-slate-400">No report records found.</td></tr>
              ) : (
                reportData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    {Object.values(row).map((val, i) => (
                      <td key={i} className="p-3 text-slate-700 text-[11px] whitespace-nowrap">{val !== null ? String(val) : '-'}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
