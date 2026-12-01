import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import {
  UserCheck, Search, Link2, Award, Mail, Phone, BookOpen,
  Plus, Edit3, Eye, EyeOff, Users, CheckCircle2, X, Building2,
  ShieldCheck, Filter, Copy, Save, AlertCircle, Sparkles, RefreshCw,
  LayoutGrid, Table as TableIcon, Calendar, MapPin, Briefcase, FileSpreadsheet, Download,
  Key, Lock
} from 'lucide-react';
import { InviteLinkModal } from '../../components/common/InviteLinkModal';
import { downloadSelectedTrainersPackage } from '../../utils/exportTrainerData';
import { useAuth } from '../../context/AuthContext';

export const TrainersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canSeePassword = user?.role === 'admin' || user?.role === 'staff';
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [trainers, setTrainers] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycStatusFilter, setKycStatusFilter] = useState('all');
  const [collegeFilter, setCollegeFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'grid'

  // Selection & ZIP Export State
  const [selectedTrainerIds, setSelectedTrainerIds] = useState([]);
  const [exportingZip, setExportingZip] = useState(false);
  const [exportProgress, setExportProgress] = useState({ current: 0, total: 0, name: '' });

  // Modals
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  // Add Form State
  const [addForm, setAddForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    college_id: '',
    qualification: '',
    specialization: '',
    experience: '',
    skills: '',
    joining_date: '',
    password: 'trainer123'
  });
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  // Edit / Detail Form State
  const [editForm, setEditForm] = useState({});
  const [editing, setEditing] = useState(false);
  const [editMsg, setEditMsg] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    fetchTrainers();
    fetchColleges();
  }, [search]);

  const fetchTrainers = async () => {
    setLoading(true);
    try {
      const res = await API.get(`/trainers/index.php?search=${encodeURIComponent(search)}`);
      if (res.data.success) {
        setTrainers(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch trainers:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchColleges = async () => {
    try {
      const res = await API.get('/colleges/index.php');
      if (res.data.success) {
        setColleges(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch colleges:', e);
    }
  };

  // Add Trainer handler
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAdding(true);
    setAddError('');
    setAddSuccess('');
    try {
      const res = await API.post('/trainers/index.php', { action: 'create', ...addForm });
      if (res.data.success) {
        setAddSuccess(`Trainer stored successfully! ID: ${res.data.data?.trainer_id || ''}`);
        setAddForm({
          full_name: '',
          email: '',
          mobile: '',
          college_id: '',
          qualification: '',
          specialization: '',
          experience: '',
          skills: '',
          joining_date: '',
          password: 'trainer123'
        });
        fetchTrainers();
        setTimeout(() => {
          setShowAddModal(false);
          setAddSuccess('');
        }, 1500);
      } else {
        setAddError(res.data.message || 'Failed to store trainer.');
      }
    } catch (err) {
      setAddError(err.response?.data?.message || 'Error occurred while saving trainer.');
    } finally {
      setAdding(false);
    }
  };

  // Open Edit / View Modal
  const handleOpenDetail = (trn) => {
    setSelectedTrainer(trn);
    setEditForm({
      ...trn,
      first_name: trn.first_name || trn.full_name?.split(' ')[0] || '',
      last_name: trn.last_name || trn.full_name?.split(' ').slice(1).join(' ') || '',
      college_id: trn.college_id || '',
      kyc_status: trn.kyc_status || 'pending',
      status: trn.status || 'active',
      plain_password: trn.plain_password || 'trainer123',
      password: trn.plain_password || 'trainer123'
    });
    setShowModalPassword(false);
    setEditMsg({ type: '', text: '' });
    setActiveTab('profile');
    setShowDetailModal(true);
  };

  const handleResetPassword = async (trainerId, trainerName, currentPassword) => {
    const newPass = prompt(`Enter new login password for trainer "${trainerName}":`, currentPassword || "trainer123");
    if (!newPass) return;
    try {
      const res = await API.post('/trainers/index.php', { action: 'reset_password', id: trainerId, password: newPass });
      if (res.data.success) {
        alert(res.data.message || `Password for ${trainerName} reset successfully to "${newPass}"!`);
        fetchTrainers();
        if (editForm.id === trainerId) {
          setEditForm(prev => ({ ...prev, plain_password: newPass, password: newPass }));
        }
      } else {
        alert(res.data.message || 'Failed to reset password.');
      }
    } catch (e) {
      alert("Failed to reset password.");
    }
  };

  // Save Edit Handler
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditing(true);
    setEditMsg({ type: '', text: '' });
    try {
      const res = await API.post('/trainers/index.php', { action: 'update', id: editForm.id, ...editForm });
      if (res.data.success) {
        setEditMsg({ type: 'success', text: 'Trainer details saved successfully!' });
        fetchTrainers();
      } else {
        setEditMsg({ type: 'error', text: res.data.message || 'Failed to save updates.' });
      }
    } catch (err) {
      setEditMsg({ type: 'error', text: 'Server error while saving details.' });
    } finally {
      setEditing(false);
    }
  };

  const handleApproveTrainer = async (trainerId, trainerName) => {
    if (!window.confirm(`Are you sure you want to approve & verify KYC for "${trainerName}"?`)) return;
    setActionLoading(trainerId);
    try {
      const res = await API.post('/trainers/index.php', { action: 'approve', id: trainerId });
      if (res.data.success) {
        alert(res.data.message || 'Trainer KYC approved & verified successfully!');
        fetchTrainers();
        if (editForm.id === trainerId) {
          setEditForm(prev => ({ ...prev, kyc_status: 'verified' }));
        }
      } else {
        alert(res.data.message || 'Failed to approve trainer.');
      }
    } catch (e) {
      alert("Failed to approve trainer KYC.");
    } finally {
      setActionLoading(null);
    }
  };

  // Filtering
  const filteredTrainers = trainers.filter(trn => {
    if (statusFilter !== 'all' && trn.status !== statusFilter) return false;
    if (kycStatusFilter !== 'all' && trn.kyc_status !== kycStatusFilter) return false;
    if (collegeFilter !== 'all' && String(trn.college_id) !== String(collegeFilter)) return false;
    return true;
  });

  // Checkbox Selection Handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedTrainerIds(filteredTrainers.map(t => t.id));
    } else {
      setSelectedTrainerIds([]);
    }
  };

  const handleSelectTrainer = (id) => {
    if (selectedTrainerIds.includes(id)) {
      setSelectedTrainerIds(selectedTrainerIds.filter(item => item !== id));
    } else {
      setSelectedTrainerIds([...selectedTrainerIds, id]);
    }
  };

  const handleBulkDownloadZIP = async () => {
    const selectedObjects = trainers.filter(t => selectedTrainerIds.includes(t.id));
    if (selectedObjects.length === 0) return;

    setExportingZip(true);
    setExportProgress({ current: 0, total: selectedObjects.length, name: 'Starting...' });

    try {
      await downloadSelectedTrainersPackage(selectedObjects, (current, total, name) => {
        setExportProgress({ current, total, name });
      });
    } catch (err) {
      console.error("Failed to export trainer packages:", err);
      alert("An error occurred while generating the ZIP archive.");
    } finally {
      setExportingZip(false);
    }
  };

  const isAllSelected = filteredTrainers.length > 0 && filteredTrainers.every(t => selectedTrainerIds.includes(t.id));

  // Calculate Metrics
  const totalTrainers = trainers.length;
  const activeTrainersCount = trainers.filter(t => t.status === 'active').length;
  const totalStudentsAssigned = trainers.reduce((acc, t) => acc + (parseInt(t.total_students) || 0), 0);
  const kycVerifiedCount = trainers.filter(t => t.kyc_status === 'verified').length;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">

      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 text-amber-600">
            <UserCheck size={24} className="p-1 bg-amber-50 rounded-lg text-amber-600 border border-amber-200" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Trainer Database & Management</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Store, view, and manage college trainers, skill specializations, qualifications, and student rosters.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-amber-500/20 transition active:scale-95 cursor-pointer"
          >
            <Plus size={16} /> Add / Store Trainer
          </button>

          <button
            onClick={() => navigate('/admin/import-excel')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-emerald-500/20 transition active:scale-95 cursor-pointer"
          >
            <FileSpreadsheet size={16} /> Import Excel
          </button>

          <button
            onClick={() => setShowInviteModal(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
          >
            <Link2 size={16} /> Trainer Invite Link
          </button>

          <button
            onClick={fetchTrainers}
            className="p-2.5 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            title="Refresh Table"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Total Trainers</span>
            <UserCheck size={16} className="text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalTrainers}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Active Trainers</span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{activeTrainersCount}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Assigned Students</span>
            <Users size={16} className="text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalStudentsAssigned}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>KYC Verified</span>
            <ShieldCheck size={16} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-indigo-600">{kycVerifiedCount}</p>
        </div>
      </div>

      {/* Search, View Mode Toggle & Filters */}
      <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Trainer by Name, Skill, College..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap text-xs">
          {/* View Mode Toggle (Table / Grid) */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              title="Table View"
            >
              <TableIcon size={15} /> Data Table
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              title="Grid View"
            >
              <LayoutGrid size={15} /> Grid Cards
            </button>
          </div>

          {/* College Dropdown Filter */}
          {colleges.length > 0 && (
            <select
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 cursor-pointer"
            >
              <option value="all">All Colleges</option>
              {colleges.map(c => (
                <option key={c.id} value={c.id}>{c.college_name}</option>
              ))}
            </select>
          )}

          {/* KYC Status Filter */}
          <select
            value={kycStatusFilter}
            onChange={(e) => setKycStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 cursor-pointer"
          >
            <option value="all">All KYC Status</option>
            <option value="verified">KYC Verified</option>
            <option value="pending">KYC Pending</option>
            <option value="rejected">KYC Rejected</option>
          </select>

          {/* Account Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 cursor-pointer"
          >
            <option value="all">All Account Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          {/* Reset Filters */}
          {(statusFilter !== 'all' || kycStatusFilter !== 'all' || collegeFilter !== 'all' || search) && (
            <button
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setKycStatusFilter('all');
                setCollegeFilter('all');
              }}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1"
            >
              <X size={14} /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Selected Trainers Action Banner */}
      {selectedTrainerIds.length > 0 && (
        <div className="bg-amber-600 text-white p-4 rounded-2xl flex items-center justify-between shadow-lg animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <span className="font-bold text-xs bg-amber-800/60 px-3 py-1.5 rounded-xl border border-amber-400/30">
              {selectedTrainerIds.length} Trainer(s) Selected
            </span>
            <span className="text-xs text-amber-100 hidden sm:inline font-medium">
              Download PDF profiles & uploaded KYC document proofs into structured trainer folders
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleBulkDownloadZIP}
              disabled={exportingZip}
              className="bg-white text-amber-900 hover:bg-amber-50 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 shadow-md transition disabled:opacity-60 cursor-pointer active:scale-95"
            >
              <Download size={15} className={exportingZip ? "animate-bounce" : ""} />
              {exportingZip
                ? `Packing ${exportProgress.current}/${exportProgress.total} (${exportProgress.name})...`
                : `Download ${selectedTrainerIds.length > 1 ? 'Selected (ZIP)' : 'Trainer Details (ZIP)'}`}
            </button>
            <button
              onClick={() => setSelectedTrainerIds([])}
              className="text-xs text-amber-100 hover:text-white px-2 py-1 font-semibold transition"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* Trainers Content View */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500 font-semibold space-y-2">
          <RefreshCw size={24} className="animate-spin text-amber-600 mx-auto" />
          <p>Fetching trainers table from database...</p>
        </div>
      ) : filteredTrainers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto border border-amber-200">
            <UserCheck size={32} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">No Trainer Records Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              {search || statusFilter !== 'all' || collegeFilter !== 'all'
                ? "No trainer profiles match your current search or filters."
                : "There are currently no trainer profiles stored in the database."}
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-amber-500/20 transition"
            >
              <Plus size={16} /> Store New Trainer
            </button>
            {(search || statusFilter !== 'all' || kycStatusFilter !== 'all' || collegeFilter !== 'all') && (
              <button
                onClick={() => { setSearch(''); setStatusFilter('all'); setKycStatusFilter('all'); setCollegeFilter('all'); }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW MATCHING PHPMYADMIN DATABASE STRUCTURE */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-center w-10">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer accent-amber-600"
                    />
                  </th>
                  <th className="px-4 py-3">Trainer ID</th>
                  <th className="px-4 py-3">Trainer Name</th>
                  <th className="px-4 py-3">Gender / DOB</th>
                  <th className="px-4 py-3">Contact (Email & Phone)</th>
                  {canSeePassword && <th className="px-4 py-3">Account Password</th>}
                  <th className="px-4 py-3">College & Staff</th>
                  <th className="px-4 py-3">Specialization & Qualification</th>
                  <th className="px-4 py-3">Skills</th>
                  <th className="px-4 py-3">Students</th>
                  <th className="px-4 py-3">KYC Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTrainers.map((trn) => (
                  <tr key={trn.id} className={`hover:bg-amber-50/50 transition ${selectedTrainerIds.includes(trn.id) ? 'bg-amber-50/70' : ''}`}>
                    {/* Checkbox */}
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={selectedTrainerIds.includes(trn.id)}
                        onChange={() => handleSelectTrainer(trn.id)}
                        className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer accent-amber-600"
                      />
                    </td>

                    {/* Trainer ID */}
                    <td className="px-4 py-3 font-mono font-bold text-amber-900 whitespace-nowrap">
                      <span className="bg-amber-50 border border-amber-200 px-2 py-1 rounded-md text-[11px]">
                        {trn.trainer_id}
                      </span>
                    </td>

                    {/* Full Name */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{trn.full_name}</div>
                      <div className="text-[10px] text-slate-400">ID #{trn.id}</div>
                    </td>

                    {/* Gender & DOB */}
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      <div>{trn.gender || 'N/A'}</div>
                      <div className="text-[10px] text-slate-400">{trn.dob || 'DOB N/A'}</div>
                    </td>

                    {/* Email & Phone */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-slate-800 font-medium">{trn.email}</div>
                      <div className="text-[11px] text-slate-500">{trn.mobile}</div>
                    </td>

                    {/* Account Password Display */}
                    {canSeePassword && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 inline-flex items-center gap-1.5 shadow-2xs">
                          <Key size={12} className="text-amber-600 shrink-0" />
                          <span>{trn.plain_password || 'trainer123'}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(trn.plain_password || 'trainer123');
                              alert(`Password for ${trn.full_name} (${trn.plain_password || 'trainer123'}) copied!`);
                            }}
                            className="text-slate-400 hover:text-amber-700 ml-1 p-0.5 rounded transition cursor-pointer"
                            title="Copy Password"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </td>
                    )}

                    {/* College & Staff */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-800 flex items-center gap-1">
                        <Building2 size={12} className="text-amber-600" /> {trn.college_name || 'Unassigned'}
                      </div>
                      <div className="text-[10px] text-slate-400">Staff: {trn.staff_name || 'System Admin'}</div>
                    </td>

                    {/* Specialization & Qualification */}
                    <td className="px-4 py-3">
                      <div className="font-bold text-amber-700 text-[11px]">{trn.specialization || 'N/A'}</div>
                      <div className="text-[10px] text-slate-500">{trn.qualification} ({trn.experience ? `${trn.experience}` : 'N/A'})</div>
                    </td>

                    {/* Skills */}
                    <td className="px-4 py-3 max-w-xs">
                      {trn.skills ? (
                        <div className="flex flex-wrap gap-1">
                          {trn.skills.split(',').slice(0, 3).map((s, idx) => (
                            <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.5 rounded font-medium">
                              {s.trim()}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">None</span>
                      )}
                    </td>

                    {/* Assigned Students */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-bold text-slate-900">{trn.total_students || 0}</span>
                      <span className="text-[10px] text-emerald-700 block font-semibold">{trn.placed_students || 0} Placed</span>
                    </td>

                    {/* KYC Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${trn.kyc_status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                        {trn.kyc_status || 'pending'}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {['admin', 'staff'].includes(user?.role) && trn.kyc_status !== 'verified' && (
                          <button
                            onClick={() => handleApproveTrainer(trn.id, trn.full_name)}
                            disabled={actionLoading === trn.id}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Approve & Verify Trainer KYC"
                          >
                            <ShieldCheck size={13} /> Approve KYC
                          </button>
                        )}
                        {canSeePassword && (
                          <button
                            onClick={() => handleResetPassword(trn.id, trn.full_name, trn.plain_password)}
                            className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold p-1.5 rounded-xl border border-amber-300 transition inline-flex items-center gap-1 cursor-pointer"
                            title="Reset Password"
                          >
                            <Key size={13} />
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenDetail(trn)}
                          className="bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1.5 rounded-xl border border-amber-200 transition inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye size={13} /> View & Store
                        </button>
                        <button
                          onClick={() => downloadSelectedTrainersPackage([trn])}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold p-1.5 rounded-xl border border-slate-200 transition inline-flex items-center gap-1 cursor-pointer"
                          title="Download Details & Images (ZIP)"
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 text-xs text-slate-500 font-semibold flex items-center justify-between">
            <span>Showing {filteredTrainers.length} of {trainers.length} total trainer records in database</span>
            <span className="font-mono text-[11px] text-slate-400">Database Table: trainers</span>
          </div>
        </div>
      ) : (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTrainers.map((trn) => (
            <div
              key={trn.id}
              className="bg-white border border-slate-200 hover:border-amber-400 rounded-3xl p-5 shadow-xs hover:shadow-md transition space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                {/* Header Badge */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                      {trn.trainer_id}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${trn.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                      {trn.status || 'Active'}
                    </span>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase flex items-center gap-1 ${trn.kyc_status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                    <ShieldCheck size={12} /> {trn.kyc_status || 'Pending'}
                  </span>
                </div>

                {/* Trainer Avatar & Basic Details */}
                <div className="flex items-start gap-3 border-b border-slate-100 pb-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-700 border border-amber-200 flex items-center justify-center font-bold text-lg shrink-0">
                    {trn.full_name?.charAt(0) || 'T'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-slate-900 text-base truncate">{trn.full_name}</h3>
                    <p className="text-xs text-amber-700 font-semibold truncate">{trn.specialization || 'Technical Trainer'}</p>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                      <Building2 size={12} className="shrink-0" /> {trn.college_name || 'Unassigned College'}
                    </p>
                  </div>
                </div>

                {/* Info List */}
                <div className="text-xs space-y-2 text-slate-600">
                  <div className="flex items-center gap-2 truncate">
                    <Mail size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate">{trn.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400 shrink-0" />
                    <span>{trn.mobile || 'N/A'}</span>
                  </div>
                  {canSeePassword && (
                    <div className="flex items-center justify-between bg-amber-50/80 p-2.5 rounded-xl border border-amber-200">
                      <div className="flex items-center gap-2 min-w-0">
                        <Key size={14} className="text-amber-600 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block">Password</span>
                          <span className="font-mono font-bold text-slate-900 text-xs truncate block">
                            {visiblePasswords[trn.id] ? (trn.plain_password || 'trainer123') : '••••••••'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setVisiblePasswords(prev => ({ ...prev, [trn.id]: !prev[trn.id] }))}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                          title={visiblePasswords[trn.id] ? "Hide Password" : "Show Password"}
                        >
                          {visiblePasswords[trn.id] ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(trn.plain_password || 'trainer123');
                            alert(`Password for ${trn.full_name} (${trn.plain_password || 'trainer123'}) copied!`);
                          }}
                          className="p-1 text-slate-400 hover:text-amber-700 rounded transition cursor-pointer"
                          title="Copy Password"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetPassword(trn.id, trn.full_name, trn.plain_password)}
                          className="p-1 text-slate-400 hover:text-amber-800 rounded transition cursor-pointer"
                          title="Reset Password"
                        >
                          <Key size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Award size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate">Qual: {trn.qualification || 'Not Specified'} ({trn.experience ? `${trn.experience}` : 'Fresher'})</span>
                  </div>
                  {trn.skills && (
                    <div className="flex items-start gap-2 pt-1">
                      <BookOpen size={14} className="text-slate-400 shrink-0 mt-0.5" />
                      <div className="flex flex-wrap gap-1">
                        {trn.skills.split(',').slice(0, 3).map((sk, idx) => (
                          <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] px-2 py-0.5 rounded-md font-medium">
                            {sk.trim()}
                          </span>
                        ))}
                        {trn.skills.split(',').length > 3 && (
                          <span className="text-[10px] text-slate-400">+{trn.skills.split(',').length - 3} more</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer Actions & Stats */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="bg-slate-50 p-2.5 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-slate-700 font-semibold">{trn.total_students || 0} Students Assigned</span>
                  <span className="text-emerald-700 font-bold">{trn.placed_students || 0} Placed</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {['admin', 'staff'].includes(user?.role) && trn.kyc_status !== 'verified' && (
                    <button
                      onClick={() => handleApproveTrainer(trn.id, trn.full_name)}
                      disabled={actionLoading === trn.id}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-2.5 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                      title="Approve & Verify KYC"
                    >
                      <ShieldCheck size={14} /> Approve
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenDetail(trn)}
                    className="flex-1 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold py-2 px-3 rounded-xl border border-amber-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye size={14} /> View & Store Profile
                  </button>
                  <button
                    onClick={() => downloadSelectedTrainersPackage([trn])}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200 transition cursor-pointer"
                    title="Download Details & Documents ZIP"
                  >
                    <Download size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: STORE NEW TRAINER */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-amber-600">
                <Plus size={20} className="p-1 bg-amber-50 rounded-lg text-amber-600 border border-amber-200" />
                <h3 className="text-base font-bold text-slate-900">Store & Register New Trainer</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            {addError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertCircle size={16} /> {addError}
              </div>
            )}

            {addSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <CheckCircle2 size={16} /> {addSuccess}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={addForm.full_name}
                    onChange={(e) => setAddForm({ ...addForm, full_name: e.target.value })}
                    placeholder="e.g. Dr. Robert Lang"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    placeholder="e.g. robert@college.edu"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={addForm.mobile}
                    onChange={(e) => setAddForm({ ...addForm, mobile: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">College Assignment</label>
                  <select
                    value={addForm.college_id}
                    onChange={(e) => setAddForm({ ...addForm, college_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">Default College (Auto Select)</option>
                    {colleges.map(c => (
                      <option key={c.id} value={c.id}>{c.college_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Specialization</label>
                  <input
                    type="text"
                    value={addForm.specialization}
                    onChange={(e) => setAddForm({ ...addForm, specialization: e.target.value })}
                    placeholder="e.g. Python / Java / Aptitude"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Qualification</label>
                  <input
                    type="text"
                    value={addForm.qualification}
                    onChange={(e) => setAddForm({ ...addForm, qualification: e.target.value })}
                    placeholder="e.g. M.Tech CS / Ph.D"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Experience</label>
                  <input
                    type="text"
                    value={addForm.experience}
                    onChange={(e) => setAddForm({ ...addForm, experience: e.target.value })}
                    placeholder="e.g. 5 Years"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Initial Password</label>
                  <input
                    type="text"
                    value={addForm.password}
                    onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Skills (comma separated)</label>
                <input
                  type="text"
                  value={addForm.skills}
                  onChange={(e) => setAddForm({ ...addForm, skills: e.target.value })}
                  placeholder="e.g. React, Node.js, SQL, Data Structures"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold shadow-md shadow-amber-500/20 transition flex items-center gap-2"
                >
                  <Save size={14} /> {adding ? 'Storing...' : 'Save & Register Trainer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW & EDIT TRAINER PROFILE */}
      {showDetailModal && editForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-6 relative my-8">

            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-amber-600 flex-wrap">
                  <UserCheck size={22} />
                  <h3 className="text-lg font-bold text-slate-900">Trainer Profile Page & Database Record</h3>
                  <span className="font-mono text-xs font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded border border-amber-300 ml-1">
                    {editForm.trainer_id}
                  </span>
                  {canSeePassword && (
                    <span className="font-mono text-xs font-bold bg-amber-50 text-amber-900 px-2.5 py-0.5 rounded-lg border border-amber-200 inline-flex items-center gap-1.5 ml-1">
                      <Key size={12} className="text-amber-600" />
                      <span>{showModalPassword ? (editForm.plain_password || editForm.password || 'trainer123') : '••••••••'}</span>
                      <button
                        type="button"
                        onClick={() => setShowModalPassword(!showModalPassword)}
                        className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                        title={showModalPassword ? "Hide Password" : "Show Password"}
                      >
                        {showModalPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(editForm.plain_password || editForm.password || 'trainer123');
                          alert(`Trainer password copied: ${editForm.plain_password || editForm.password || 'trainer123'}`);
                        }}
                        className="text-slate-400 hover:text-amber-700 p-0.5 cursor-pointer"
                        title="Copy Password"
                      >
                        <Copy size={12} />
                      </button>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">View full details and store updates for {editForm.full_name}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadSelectedTrainersPackage([selectedTrainer || editForm])}
                  className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold px-3 py-1.5 rounded-xl transition inline-flex items-center gap-1.5"
                >
                  <Download size={14} /> Download ZIP
                </button>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Sub Nav Tabs */}
            <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit text-xs font-bold">
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-4 py-2 rounded-xl transition ${activeTab === 'profile' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Personal & Academic
              </button>
              <button
                onClick={() => setActiveTab('contact')}
                className={`px-4 py-2 rounded-xl transition ${activeTab === 'contact' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Contact & Address
              </button>
              <button
                onClick={() => setActiveTab('bank')}
                className={`px-4 py-2 rounded-xl transition ${activeTab === 'bank' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Bank & Payments
              </button>
              <button
                onClick={() => setActiveTab('status')}
                className={`px-4 py-2 rounded-xl transition ${activeTab === 'status' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Account & KYC Status
              </button>
            </div>

            {editMsg.text && (
              <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${editMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}>
                {editMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {editMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-6">

              {/* TAB 1: Profile & Academic */}
              {activeTab === 'profile' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Profile & Specialization Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editForm.full_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Gender</label>
                      <select
                        value={editForm.gender || 'Male'}
                        onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">DOB</label>
                      <input
                        type="date"
                        value={editForm.dob || ''}
                        onChange={(e) => setEditForm({ ...editForm, dob: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Specialization</label>
                      <input
                        type="text"
                        value={editForm.specialization || ''}
                        onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Highest Qualification</label>
                      <input
                        type="text"
                        value={editForm.qualification || ''}
                        onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Experience</label>
                      <input
                        type="text"
                        value={editForm.experience || ''}
                        onChange={(e) => setEditForm({ ...editForm, experience: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Assigned College</label>
                      <select
                        value={editForm.college_id || ''}
                        onChange={(e) => setEditForm({ ...editForm, college_id: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      >
                        <option value="">Select College</option>
                        {colleges.map(c => (
                          <option key={c.id} value={c.id}>{c.college_name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Joining Date</label>
                      <input
                        type="date"
                        value={editForm.joining_date || ''}
                        onChange={(e) => setEditForm({ ...editForm, joining_date: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-600 font-medium block mb-1">Skills & Technical Proficiencies</label>
                    <textarea
                      rows={2}
                      value={editForm.skills || ''}
                      onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: Contact & Address */}
              {activeTab === 'contact' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Contact & Address Information</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Email Address</label>
                      <input
                        type="email"
                        value={editForm.email || ''}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Mobile Phone Number</label>
                      <input
                        type="text"
                        value={editForm.mobile || ''}
                        onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">City</label>
                      <input
                        type="text"
                        value={editForm.city || ''}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">State</label>
                      <input
                        type="text"
                        value={editForm.state || ''}
                        onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-slate-600 font-medium block mb-1">Full Address</label>
                      <input
                        type="text"
                        value={editForm.address || ''}
                        onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Bank Details */}
              {activeTab === 'bank' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Bank Account & Compensation Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Bank Name</label>
                      <input
                        type="text"
                        value={editForm.bank_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, bank_name: e.target.value })}
                        placeholder="e.g. State Bank of India"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Branch Name</label>
                      <input
                        type="text"
                        value={editForm.branch_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, branch_name: e.target.value })}
                        placeholder="e.g. Main Branch"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Account Number</label>
                      <input
                        type="text"
                        value={editForm.account_number || ''}
                        onChange={(e) => setEditForm({ ...editForm, account_number: e.target.value })}
                        placeholder="Enter Account No"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">IFSC Code</label>
                      <input
                        type="text"
                        value={editForm.ifsc_code || ''}
                        onChange={(e) => setEditForm({ ...editForm, ifsc_code: e.target.value })}
                        placeholder="Enter IFSC Code"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-slate-600 font-medium block mb-1">Account Holder Name</label>
                      <input
                        type="text"
                        value={editForm.account_holder_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, account_holder_name: e.target.value })}
                        placeholder="Enter Account Holder Name"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Account & KYC Status */}
              {activeTab === 'status' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Account Control & KYC Status</h4>

                  {/* Trainer Account Login Credentials */}
                  {canSeePassword && (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-900 text-xs flex items-center gap-1.5">
                          <Key size={14} className="text-amber-600" /> Trainer Login Credentials (Admin Panel Access)
                        </span>
                        <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded-full uppercase">
                          Authorized Access
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-slate-600 font-semibold block mb-1">Trainer Login ID / Username</label>
                          <div className="font-mono text-xs font-bold text-amber-950 bg-white px-3 py-2 rounded-xl border border-amber-300">
                            {editForm.trainer_id}
                          </div>
                        </div>

                        <div>
                          <label className="text-slate-600 font-semibold block mb-1">Account Password (Editable)</label>
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                              <input
                                type={showModalPassword ? 'text' : 'password'}
                                value={editForm.plain_password || editForm.password || 'trainer123'}
                                onChange={(e) => setEditForm({ ...editForm, plain_password: e.target.value, password: e.target.value })}
                                className="w-full px-3 py-2 pr-9 bg-white border border-amber-300 rounded-xl outline-none font-mono text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500"
                              />
                              <button
                                type="button"
                                onClick={() => setShowModalPassword(!showModalPassword)}
                                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                                title={showModalPassword ? "Hide Password" : "Show Password"}
                              >
                                {showModalPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(editForm.plain_password || editForm.password || 'trainer123');
                                alert("Trainer password copied to clipboard!");
                              }}
                              className="p-2 bg-white hover:bg-amber-100 text-amber-800 rounded-xl border border-amber-300 transition cursor-pointer"
                              title="Copy Password"
                            >
                              <Copy size={15} />
                            </button>
                          </div>
                          <p className="text-[10px] text-amber-700 mt-1">Editing this updates the trainer's live account password upon clicking Save & Store Record.</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">KYC Verification Status</label>
                      <select
                        value={editForm.kyc_status || 'pending'}
                        onChange={(e) => setEditForm({ ...editForm, kyc_status: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold text-slate-800"
                      >
                        <option value="pending">Pending Verification</option>
                        <option value="verified">Verified (Approved)</option>
                        <option value="rejected">Rejected</option>
                        <option value="not_submitted">Not Submitted</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Account Active Status</label>
                      <select
                        value={editForm.status || 'active'}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold text-slate-800"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Save / Cancel buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                {['admin', 'staff'].includes(user?.role) && editForm.id && editForm.kyc_status !== 'verified' && (
                  <button
                    type="button"
                    onClick={() => handleApproveTrainer(editForm.id, editForm.full_name)}
                    disabled={actionLoading === editForm.id}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck size={15} /> Approve & Verify KYC
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowDetailModal(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={editing}
                  className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md shadow-amber-500/20 transition flex items-center gap-2"
                >
                  <Save size={16} /> {editing ? 'Storing Details...' : 'Save & Store Record'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL 3: TRAINER INVITE LINK */}
      <InviteLinkModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        defaultRole="trainer"
      />
    </div>
  );
};
