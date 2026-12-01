import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  Wallet, ArrowDownLeft, ArrowUpRight, Clock, Search, Filter, 
  CreditCard, Download, Plus, DollarSign, CheckCircle2, ShieldCheck, FileText, RefreshCw, AlertCircle
} from 'lucide-react';
import { jsPDF } from 'jspdf';

export const StudentWalletPage = () => {
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addAmount, setAddAmount] = useState('');
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [walletData, setWalletData] = useState({
    balance: 0,
    total_credits: 0,
    total_debits: 0,
    total_transactions: 0,
    transactions: []
  });

  useEffect(() => {
    fetchWalletHistory();
  }, [activeFilter]);

  const fetchWalletHistory = async () => {
    setLoading(true);
    try {
      const typeParam = activeFilter !== 'all' ? `?type=${activeFilter}` : '';
      const res = await API.get(`/wallet/index.php${typeParam}`);
      if (res.data && res.data.success) {
        setWalletData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load wallet data from API', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMoney = async (e) => {
    e.preventDefault();
    const amt = parseFloat(addAmount);
    if (!amt || amt <= 0) return;

    setSubmittingAdd(true);
    setMsg('');
    setErrorMsg('');

    try {
      const res = await API.post('/wallet/index.php', {
        amount: amt,
        type: 'credit',
        title: 'Student Wallet Top-up (Online)',
        category: 'Top-up'
      });

      if (res.data && res.data.success) {
        setMsg(`Funds of ₹${amt.toLocaleString('en-IN')} added successfully! Txn ID: ${res.data.data.txn_id}`);
        setAddAmount('');
        setShowAddModal(false);
        fetchWalletHistory();
        setTimeout(() => setMsg(''), 5000);
      } else {
        setErrorMsg(res.data?.message || 'Failed to add funds.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to add money to wallet.');
    } finally {
      setSubmittingAdd(false);
    }
  };

  // Generate and download PDF statement
  const handleDownloadStatement = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = 14;

    // Header Banner
    doc.setFillColor(30, 58, 138); // blue-900
    doc.rect(0, 0, pageWidth, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('STUDENT WALLET & FINANCIAL STATEMENT', 14, 13);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Candidate ID: ${user?.unique_id || 'STU-00001'} | Statement Generated: ${new Date().toLocaleString()}`, 14, 21);

    y = 36;

    // Student Info & Balance Summary Box
    doc.setFillColor(248, 250, 252);
    doc.rect(14, y, pageWidth - 28, 24, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, y, pageWidth - 28, 24, 'S');

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(51, 65, 85);

    doc.text('Student Name:', 18, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.text(user?.full_name || 'Student Candidate', 50, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.text('Available Balance:', 110, y + 6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 64, 175);
    doc.text(`Rs. ${walletData.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 146, y + 6);

    doc.setTextColor(51, 65, 85);
    doc.text('Email Address:', 18, y + 13);
    doc.setFont('helvetica', 'normal');
    doc.text(user?.email || 'student@placement.edu', 50, y + 13);

    doc.setFont('helvetica', 'bold');
    doc.text('Total Credits (Received):', 110, y + 13);
    doc.setTextColor(22, 101, 52);
    doc.text(`+Rs. ${walletData.total_credits.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 146, y + 13);

    doc.setTextColor(51, 65, 85);
    doc.text('Account Status:', 18, y + 19);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(22, 101, 52);
    doc.text('Active & Verified', 50, y + 19);

    doc.setTextColor(51, 65, 85);
    doc.text('Total Debits (Spent):', 110, y + 19);
    doc.setTextColor(185, 28, 28);
    doc.text(`-Rs. ${walletData.total_debits.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 146, y + 19);

    y += 32;

    // Transaction Ledger Header
    doc.setFillColor(239, 246, 255);
    doc.rect(14, y, pageWidth - 28, 6.5, 'F');
    doc.setTextColor(29, 78, 216);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('TRANSACTION LEDGER & PAYMENT HISTORY', 17, y + 4.5);
    y += 8.5;

    // Table Header
    doc.setFillColor(241, 245, 249);
    doc.rect(14, y, pageWidth - 28, 6, 'F');
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');

    doc.text('Date', 16, y + 4.2);
    doc.text('Txn ID', 36, y + 4.2);
    doc.text('Description / Category', 65, y + 4.2);
    doc.text('Reference No.', 122, y + 4.2);
    doc.text('Amount (Rs.)', pageWidth - 42, y + 4.2);
    doc.text('Status', pageWidth - 22, y + 4.2);
    y += 7;

    const txns = walletData.transactions || [];
    txns.forEach((t, idx) => {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 15;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);

      const dStr = t.date_time ? t.date_time.slice(0, 10) : 'Recent';
      doc.text(dStr, 16, y + 3.5);
      doc.text(t.txn_id || `TXN-${idx}`, 36, y + 3.5);

      doc.setTextColor(15, 23, 42);
      const titleLines = doc.splitTextToSize(t.title || 'Transaction', 52);
      doc.text(titleLines[0] || '', 65, y + 3.5);

      doc.setTextColor(100, 116, 139);
      doc.text(String(t.ref_no || 'N/A').slice(0, 22), 122, y + 3.5);

      doc.setFont('helvetica', 'bold');
      if (t.type === 'credit') {
        doc.setTextColor(22, 101, 52);
        doc.text(`+${parseFloat(t.amount).toFixed(2)}`, pageWidth - 42, y + 3.5);
      } else {
        doc.setTextColor(185, 28, 28);
        doc.text(`-${parseFloat(t.amount).toFixed(2)}`, pageWidth - 42, y + 3.5);
      }

      doc.setTextColor(22, 101, 52);
      doc.text(t.status || 'Success', pageWidth - 22, y + 3.5);

      doc.setDrawColor(241, 245, 249);
      doc.line(14, y + 4.8, pageWidth - 14, y + 4.8);
      y += 5.5;
    });

    // Footer
    y = pageHeight - 12;
    doc.setDrawColor(203, 213, 225);
    doc.line(14, y, pageWidth - 14, y);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`Official Computer-Generated Financial Statement • Verified Placement System`, 14, y + 4.5);
    doc.text(`Closing Balance: Rs. ${walletData.balance.toFixed(2)}`, pageWidth - 55, y + 4.5);

    doc.save(`Student_Wallet_Statement_${user?.unique_id || 'Account'}.pdf`);
  };

  const filteredTransactions = (walletData.transactions || []).filter(t => {
    const s = searchTerm.toLowerCase();
    const titleMatch = (t.title || '').toLowerCase().includes(s);
    const txnMatch = (t.txn_id || '').toLowerCase().includes(s);
    const catMatch = (t.category || '').toLowerCase().includes(s);
    const refMatch = (t.ref_no || '').toLowerCase().includes(s);
    return titleMatch || txnMatch || catMatch || refMatch;
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-6xl mx-auto bg-slate-50/50 min-h-screen">
      
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-xs font-semibold uppercase tracking-wider mb-2">
              <Wallet size={14} /> Financial Portal
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">Student Wallet & Payment History</h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1">Track stipends, fee payments, rewards, and real-time transaction ledger.</p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-white text-blue-700 hover:bg-blue-50 font-bold rounded-xl text-xs shadow-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Plus size={16} /> Add Funds
            </button>
            <button
              onClick={handleDownloadStatement}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold rounded-xl text-xs backdrop-blur-md transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Download size={16} /> Download Statement (PDF)
            </button>
          </div>
        </div>
      </div>

      {msg && (
        <div className="bg-emerald-50 border-2 border-emerald-400 text-emerald-950 px-5 py-3.5 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-md">
          <CheckCircle2 size={18} className="text-emerald-600" /> {msg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border-2 border-rose-400 text-rose-950 px-5 py-3.5 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-md">
          <AlertCircle size={18} className="text-rose-600" /> {errorMsg}
        </div>
      )}

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Available Balance</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Wallet size={18} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono">
            ₹{walletData.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">Ready for fee payment, training or withdrawal</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Received</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <ArrowDownLeft size={18} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 font-mono">
            +₹{walletData.total_credits.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">Stipends, allowances, refunds & bonuses</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Spent</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <ArrowUpRight size={18} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-rose-600 font-mono">
            -₹{walletData.total_debits.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">Exam fees & certification registrations</p>
        </div>
      </div>

      {/* Transactions Table Section */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-5">
        
        {/* Search & Filter Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Transaction History</h3>
            <p className="text-xs text-slate-500">Live database ledger of all credits, stipends, and fees.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeFilter === 'all' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setActiveFilter('credit')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeFilter === 'credit' ? 'bg-white text-emerald-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Credits
              </button>
              <button
                onClick={() => setActiveFilter('debit')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeFilter === 'debit' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Debits
              </button>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Transaction ID</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Reference No.</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400 font-medium">
                    Loading transactions ledger from database...
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400 font-medium">
                    No transactions found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => (
                  <tr key={t.id || t.txn_id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{t.txn_id}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{t.title}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 font-semibold text-[11px]">
                        {t.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px] font-medium">{t.date_time}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">{t.ref_no}</td>
                    <td className={`py-3.5 px-4 text-right font-mono font-bold ${
                      t.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {t.type === 'credit' ? '+' : '-'}₹{parseFloat(t.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 size={12} /> {t.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Funds Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus size={18} className="text-blue-600" /> Top-up Student Wallet
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">×</button>
            </div>

            <form onSubmit={handleAddMoney} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Enter Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  placeholder="e.g. 1000"
                  value={addAmount}
                  onChange={(e) => setAddAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-mono text-sm font-bold outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Payment Method</label>
                <select className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none">
                  <option value="UPI">UPI / GPay / PhonePe / Paytm</option>
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="NETBANKING">Net Banking</option>
                </select>
              </div>

              <div className="pt-3 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submittingAdd}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {submittingAdd ? 'Processing...' : 'Proceed & Add Funds'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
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
};
