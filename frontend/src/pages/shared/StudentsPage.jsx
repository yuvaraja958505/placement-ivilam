import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { 
  GraduationCap, Search, Link2, CheckCircle2, Clock, AlertCircle, Eye, EyeOff, Plus, 
  Table as TableIcon, LayoutGrid, Building2, UserCheck, ShieldCheck, RefreshCw, 
  Save, X, Award, Briefcase, Mail, Phone, BookOpen, DollarSign, Lock, Key, Copy,
  FolderDown, Download, CheckSquare, FileText, FileSpreadsheet, MessageSquare
} from 'lucide-react';
import { InviteLinkModal } from '../../components/common/InviteLinkModal';
import { WhatsAppModal } from '../../components/common/WhatsAppModal';
import { downloadSelectedStudentsPackage, generateStudentPDF } from '../../utils/exportStudentData';
import { useAuth } from '../../context/AuthContext';

export const StudentsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canSeePassword = user?.role === 'admin';
  const [students, setStudents] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Checkbox Selection & Bulk Download State
  const [selectedIds, setSelectedIds] = useState([]);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadProgressMsg, setDownloadProgressMsg] = useState('');
  
  // Filters
  const [search, setSearch] = useState('');
  const [placementFilter, setPlacementFilter] = useState('');
  const [kycFilter, setKycFilter] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [trainerFilter, setTrainerFilter] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'grid'

  // Modals
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [whatsappStudent, setWhatsappStudent] = useState(null);

  // Add Form
  const [addForm, setAddForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    college_id: '',
    trainer_id: '',
    department: 'Computer Science',
    degree: 'B.E Computer Science',
    cgpa: '8.50',
    placement_status: 'eligible',
    password: 'student123'
  });
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  // Edit / Detail Form
  const [editForm, setEditForm] = useState({});
  const [editing, setEditing] = useState(false);
  const [editMsg, setEditMsg] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('academic');

  useEffect(() => {
    fetchStudents();
    fetchColleges();
    fetchTrainers();
  }, [search]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await API.get(`/students/index.php?search=${encodeURIComponent(search)}`);
      if (res.data.success) {
        setStudents(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch students:', e);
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
    } catch (e) {}
  };

  const fetchTrainers = async () => {
    try {
      const res = await API.get('/trainers/index.php');
      if (res.data.success) {
        setTrainers(res.data.data || []);
      }
    } catch (e) {}
  };

  // Add Student Handler
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAdding(true);
    setAddError('');
    setAddSuccess('');
    try {
      const res = await API.post('/students/index.php', { action: 'create', ...addForm });
      if (res.data.success) {
        setAddSuccess(`Student created successfully! Login ID: ${res.data.data?.student_id || ''}`);
        setAddForm({
          full_name: '',
          email: '',
          mobile: '',
          college_id: '',
          trainer_id: '',
          department: 'Computer Science',
          degree: 'B.E Computer Science',
          cgpa: '8.50',
          placement_status: 'eligible',
          password: 'student123'
        });
        fetchStudents();
        setTimeout(() => {
          setShowAddModal(false);
          setAddSuccess('');
        }, 1500);
      } else {
        setAddError(res.data.message || 'Failed to add student.');
      }
    } catch (err) {
      setAddError(err.response?.data?.message || 'Error occurred while registering student.');
    } finally {
      setAdding(false);
    }
  };

  // Open Edit / View Detail Drawer
  const handleOpenDetail = async (stuId, targetSubTab = 'academic') => {
    setEditMsg({ type: '', text: '' });
    setShowPassword(false);
    try {
      const res = await API.get(`/students/index.php?id=${stuId}`);
      if (res.data.success && res.data.data) {
        const data = res.data.data;
        setSelectedStudent(data);
        setEditForm({
          ...data,
          first_name: data.first_name || data.full_name?.split(' ')[0] || '',
          last_name: data.last_name || data.full_name?.split(' ').slice(1).join(' ') || '',
          kyc_status: data.kyc_status || 'pending',
          placement_status: data.placement_status || 'eligible',
          status: data.status || 'active',
          password: data.plain_password || 'student123'
        });
        setActiveTab(targetSubTab);
        setShowDetailModal(true);
      }
    } catch (e) {
      alert("Failed to load student profile details.");
    }
  };

  // Save Edit Handler
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditing(true);
    setEditMsg({ type: '', text: '' });
    try {
      const res = await API.post('/students/index.php', { action: 'update', id: editForm.id, ...editForm });
      if (res.data.success) {
        setEditMsg({ type: 'success', text: 'Student profile & password updated successfully!' });
        fetchStudents();
      } else {
        setEditMsg({ type: 'error', text: res.data.message || 'Failed to save student details.' });
      }
    } catch (err) {
      setEditMsg({ type: 'error', text: 'Server error while updating student profile.' });
    } finally {
      setEditing(false);
    }
  };

  // Filter students
  const filteredStudents = students.filter(stu => {
    if (placementFilter && stu.placement_status !== placementFilter) return false;
    if (kycFilter && stu.kyc_status !== kycFilter) return false;
    if (collegeFilter && String(stu.college_id) !== String(collegeFilter)) return false;
    if (trainerFilter && String(stu.trainer_id) !== String(trainerFilter)) return false;
    return true;
  });

  // Checkbox Selection Helpers
  const isAllSelected = filteredStudents.length > 0 && filteredStudents.every(s => selectedIds.includes(s.id));

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map(s => s.id));
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleDownloadSelectedZip = async () => {
    const selectedList = students.filter(s => selectedIds.includes(s.id));
    if (selectedList.length === 0) return;

    setDownloadingZip(true);
    setDownloadProgressMsg('Preparing student detail folders & documents...');
    try {
      await downloadSelectedStudentsPackage(selectedList, (current, total, name) => {
        setDownloadProgressMsg(`Packaging ${current} of ${total}: ${name}...`);
      });
    } catch (err) {
      console.error('Error generating student package download:', err);
      alert('Failed to generate student download package.');
    } finally {
      setDownloadingZip(false);
      setDownloadProgressMsg('');
    }
  };

  const handleDownloadSinglePDF = async (stu) => {
    try {
      let stuFull = stu;
      const res = await API.get(`/students/index.php?id=${stu.id}`);
      if (res.data && res.data.success && res.data.data) {
        stuFull = res.data.data;
      }
      const doc = generateStudentPDF(stuFull);
      const safeName = (stuFull.full_name || 'Student').replace(/[^a-zA-Z0-9_\- ]/g, '').trim().replace(/\s+/g, '_');
      doc.save(`${safeName}_${stuFull.student_id || 'Details'}.pdf`);
    } catch (e) {
      alert("Failed to download student PDF report.");
    }
  };

  // Calculate Metrics
  const totalStudentsCount = students.length;
  const placedCount = students.filter(s => s.placement_status === 'placed').length;
  const eligibleCount = students.filter(s => s.placement_status === 'eligible').length;
  const kycVerifiedCount = students.filter(s => s.kyc_status === 'verified').length;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 text-indigo-600">
            <GraduationCap size={24} className="p-1 bg-indigo-50 rounded-lg text-indigo-600 border border-indigo-200" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Student Placement Directory & Passwords</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            View & store student academic records, login passwords, CGPA, technical skills, KYC status, and placement tracking.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-indigo-500/20 transition active:scale-95 cursor-pointer"
          >
            <Plus size={16} /> Store New Student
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
            <Link2 size={16} /> Student Invite Link
          </button>

          <button
            onClick={fetchStudents}
            className="p-2.5 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            title="Refresh Directory"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Total Students</span>
            <GraduationCap size={16} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalStudentsCount}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Placed Students</span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{placedCount}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Eligible Unplaced</span>
            <Clock size={16} className="text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-600">{eligibleCount}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>KYC Verified</span>
            <ShieldCheck size={16} className="text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-600">{kycVerifiedCount}</p>
        </div>
      </div>

      {/* Search, View Toggle & Filters */}
      <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Student ID, Name, Department, Skill..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap text-xs">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table View"
            >
              <TableIcon size={15} /> Data Table
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Grid View"
            >
              <LayoutGrid size={15} /> Grid Cards
            </button>
          </div>

          {/* College Filter */}
          {colleges.length > 0 && (
            <select
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">All Colleges</option>
              {colleges.map(c => (
                <option key={c.id} value={c.id}>{c.college_name}</option>
              ))}
            </select>
          )}

          {/* Trainer Filter */}
          {trainers.length > 0 && (
            <select
              value={trainerFilter}
              onChange={(e) => setTrainerFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">All Trainers</option>
              {trainers.map(t => (
                <option key={t.id} value={t.id}>{t.full_name}</option>
              ))}
            </select>
          )}

          {/* Placement Status Filter */}
          <select
            value={placementFilter}
            onChange={(e) => setPlacementFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="">All Placement Status</option>
            <option value="placed">Placed Only</option>
            <option value="eligible">Eligible Unplaced</option>
            <option value="in_process">Interview In Process</option>
          </select>

          {/* KYC Status Filter */}
          <select
            value={kycFilter}
            onChange={(e) => setKycFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="">All KYC Status</option>
            <option value="verified">KYC Verified</option>
            <option value="pending">KYC Pending</option>
            <option value="rejected">KYC Rejected</option>
          </select>

          {/* Reset Filters */}
          {(placementFilter || kycFilter || collegeFilter || trainerFilter || search) && (
            <button
              onClick={() => {
                setSearch('');
                setPlacementFilter('');
                setKycFilter('');
                setCollegeFilter('');
                setTrainerFilter('');
              }}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1"
            >
              <X size={14} /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-indigo-900 text-white p-4 rounded-2xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 border border-indigo-700 animate-fadeIn">
          <div className="flex items-center gap-3">
            <span className="bg-indigo-600 text-white font-bold text-xs px-3 py-1 rounded-full border border-indigo-400">
              {selectedIds.length} {selectedIds.length === 1 ? 'Student' : 'Students'} Selected
            </span>
            <span className="text-xs text-indigo-200">
              {downloadingZip ? downloadProgressMsg : 'Ready to download student folders containing PDF details & attached files.'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={handleDownloadSelectedZip}
              disabled={downloadingZip}
              className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2 shadow-md transition active:scale-95 cursor-pointer"
            >
              {downloadingZip ? (
                <RefreshCw size={15} className="animate-spin" />
              ) : (
                <FolderDown size={15} />
              )}
              {downloadingZip ? 'Generating Package...' : 'Download Student Folders (PDF & Images)'}
            </button>

            <button
              onClick={() => setSelectedIds([])}
              className="bg-indigo-800 hover:bg-indigo-700 text-indigo-200 hover:text-white text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Content Area */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500 font-semibold space-y-2">
          <RefreshCw size={24} className="animate-spin text-indigo-600 mx-auto" />
          <p>Fetching student database records...</p>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto border border-indigo-200">
            <GraduationCap size={32} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">No Student Records Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              {search || placementFilter || kycFilter
                ? "No student profiles match your current search or filters."
                : "There are currently no student profiles stored in the database."}
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-indigo-500/20 transition"
            >
              <Plus size={16} /> Store New Student
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW MATCHING PHPMYADMIN DATABASE STRUCTURE */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-3 py-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      title="Select All Students"
                    />
                  </th>
                  <th className="px-4 py-3">Student ID & Name</th>
                  <th className="px-4 py-3">Contact (Email & Mobile)</th>
                  {canSeePassword && <th className="px-4 py-3">Account Password</th>}
                  <th className="px-4 py-3">College & Trainer</th>
                  <th className="px-4 py-3">Academic Specs</th>
                  <th className="px-4 py-3">CGPA & Backlogs</th>
                  <th className="px-4 py-3">Placement Status</th>
                  <th className="px-4 py-3">KYC Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((stu) => (
                  <tr 
                    key={stu.id} 
                    className={`hover:bg-indigo-50/40 transition ${selectedIds.includes(stu.id) ? 'bg-indigo-50/60' : ''}`}
                  >
                    {/* Selection Checkbox */}
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(stu.id)}
                        onChange={() => handleToggleSelect(stu.id)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                    </td>

                    {/* Student ID & Name */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{stu.full_name}</div>
                      <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {stu.student_id}
                      </span>
                    </td>

                    {/* Email & Phone */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-slate-800 font-medium">{stu.email}</div>
                      <div className="text-[11px] text-slate-500">{stu.mobile}</div>
                    </td>

                    {/* Plain Password Display */}
                    {canSeePassword && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 inline-flex items-center gap-1.5">
                          <Lock size={12} className="text-indigo-600 shrink-0" />
                          <span>{stu.plain_password || 'student123'}</span>
                        </div>
                      </td>
                    )}

                    {/* College & Trainer */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-800 flex items-center gap-1">
                        <Building2 size={12} className="text-indigo-600 shrink-0" /> {stu.college_name || 'Unassigned'}
                      </div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <UserCheck size={11} className="text-amber-600 shrink-0" /> Trainer: {stu.trainer_name || 'System Admin'}
                      </div>
                    </td>

                    {/* Academic Specs */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-800">{stu.department || 'CSE'}</div>
                      <div className="text-[10px] text-slate-500">{stu.degree || stu.course || 'B.E'} ({stu.academic_year || '2022-2026'})</div>
                    </td>

                    {/* CGPA & Backlogs */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{stu.cgpa ? `${stu.cgpa} CGPA` : 'N/A'}</div>
                      <div className="text-[10px] text-slate-400">({stu.backlogs || 0} Backlogs)</div>
                    </td>

                    {/* Placement Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                        stu.placement_status === 'placed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {stu.placement_status || 'eligible'}
                      </span>
                      {stu.placed_company && (
                        <div className="text-[10px] font-bold text-emerald-700 mt-1">
                          @{stu.placed_company} ({stu.placed_package})
                        </div>
                      )}
                    </td>

                    {/* KYC Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                        stu.kyc_status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {stu.kyc_status || 'pending'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      {['trainer', 'admin', 'staff', 'college'].includes(user?.role) && stu.kyc_status !== 'verified' && (
                        <button
                          onClick={() => handleApproveStudent(stu.id, stu.full_name)}
                          disabled={actionLoading === stu.id}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          title="Approve & Verify Student KYC"
                        >
                          <ShieldCheck size={13} /> Approve KYC
                        </button>
                      )}
                      <button
                        onClick={() => setWhatsappStudent(stu)}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-emerald-200 transition inline-flex items-center gap-1 cursor-pointer"
                        title="Send WhatsApp Message"
                      >
                        <MessageSquare size={13} className="text-emerald-600" /> WhatsApp
                      </button>
                      <button
                        onClick={() => handleDownloadSinglePDF(stu)}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-emerald-200 transition inline-flex items-center gap-1 cursor-pointer"
                        title="Download PDF Details"
                      >
                        <FolderDown size={13} className="text-emerald-600" /> PDF
                      </button>
                      <button
                        onClick={() => handleOpenDetail(stu.id, 'academic')}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold px-3 py-1.5 rounded-xl border border-indigo-200 transition inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={13} /> View
                      </button>
                      {canSeePassword && (
                        <button
                          onClick={() => handleOpenDetail(stu.id, 'security')}
                          className="bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-amber-200 transition inline-flex items-center gap-1 cursor-pointer"
                          title="Update Password"
                        >
                          <Key size={13} /> Password
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 text-xs text-slate-500 font-semibold flex items-center justify-between">
            <span>Showing {filteredStudents.length} of {students.length} total student records in database</span>
            <span className="font-mono text-[11px] text-slate-400">Database Table: students</span>
          </div>
        </div>
      ) : (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStudents.map((stu) => (
            <div 
              key={stu.id} 
              className={`bg-white border hover:border-indigo-400 rounded-3xl p-5 shadow-xs hover:shadow-md transition space-y-4 flex flex-col justify-between ${
                selectedIds.includes(stu.id) ? 'border-indigo-500 bg-indigo-50/20 ring-2 ring-indigo-500/20' : 'border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(stu.id)}
                      onChange={() => handleToggleSelect(stu.id)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] font-bold text-indigo-900 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-200">
                      {stu.student_id}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    stu.placement_status === 'placed' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {stu.placement_status}
                  </span>
                </div>

                <div className="flex items-start gap-3 border-b border-slate-100 pb-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-700 border border-indigo-200 flex items-center justify-center font-bold text-lg shrink-0">
                    {stu.full_name?.charAt(0) || 'S'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-slate-900 text-base truncate">{stu.full_name}</h3>
                    <p className="text-xs text-indigo-700 font-semibold truncate">{stu.department} ({stu.degree})</p>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                      <Building2 size={12} className="shrink-0" /> {stu.college_name}
                    </p>
                  </div>
                </div>

                <div className="text-xs space-y-2 text-slate-600">
                  <div className="flex items-center gap-2 truncate">
                    <Mail size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate">{stu.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400 shrink-0" />
                    <span>{stu.mobile}</span>
                  </div>
                  {canSeePassword && (
                    <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <Lock size={14} className="text-indigo-600 shrink-0" />
                      <span className="font-mono font-bold text-slate-700">Password: {stu.plain_password || 'student123'}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                {stu.placed_company && (
                  <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-xs text-emerald-900 font-bold">
                    Placed @ {stu.placed_company} ({stu.placed_package})
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {['trainer', 'admin', 'staff', 'college'].includes(user?.role) && stu.kyc_status !== 'verified' && (
                    <button
                      onClick={() => handleApproveStudent(stu.id, stu.full_name)}
                      disabled={actionLoading === stu.id}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-2.5 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                      title="Approve KYC"
                    >
                      <ShieldCheck size={14} /> Approve
                    </button>
                  )}
                  <button
                    onClick={() => setWhatsappStudent(stu)}
                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold py-2 px-2.5 rounded-xl border border-emerald-200 transition flex items-center justify-center gap-1 cursor-pointer"
                    title="Chat on WhatsApp"
                  >
                    <MessageSquare size={14} className="text-emerald-600" /> WhatsApp
                  </button>
                  <button
                    onClick={() => handleDownloadSinglePDF(stu)}
                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold py-2 px-2.5 rounded-xl border border-emerald-200 transition flex items-center justify-center gap-1 cursor-pointer"
                    title="Download PDF Details"
                  >
                    <FolderDown size={14} /> PDF
                  </button>
                  <button
                    onClick={() => handleOpenDetail(stu.id, 'academic')}
                    className="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold py-2 px-3 rounded-xl border border-indigo-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye size={14} /> Profile
                  </button>
                  {canSeePassword && (
                    <button
                      onClick={() => handleOpenDetail(stu.id, 'security')}
                      className="bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold py-2 px-3 rounded-xl border border-amber-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Key size={14} /> Password
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: STORE NEW STUDENT */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5 relative border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-indigo-600">
                <Plus size={20} className="p-1 bg-indigo-50 rounded-lg text-indigo-600 border border-indigo-200" />
                <h3 className="text-base font-bold text-slate-900">Store & Register New Student</h3>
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
                    placeholder="e.g. David Miller"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    placeholder="e.g. david@student.edu"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">College Assignment</label>
                  <select
                    value={addForm.college_id}
                    onChange={(e) => setAddForm({ ...addForm, college_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Default College</option>
                    {colleges.map(c => (
                      <option key={c.id} value={c.id}>{c.college_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Trainer Assignment</label>
                  <select
                    value={addForm.trainer_id}
                    onChange={(e) => setAddForm({ ...addForm, trainer_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Default Trainer</option>
                    {trainers.map(t => (
                      <option key={t.id} value={t.id}>{t.full_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Department</label>
                  <input
                    type="text"
                    value={addForm.department}
                    onChange={(e) => setAddForm({ ...addForm, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">CGPA</label>
                  <input
                    type="text"
                    value={addForm.cgpa}
                    onChange={(e) => setAddForm({ ...addForm, cgpa: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Initial Password *</label>
                  <input
                    type="text"
                    value={addForm.password}
                    onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-mono font-bold text-indigo-800"
                  />
                </div>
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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-500/20 transition flex items-center gap-2"
                >
                  <Save size={14} /> {adding ? 'Storing...' : 'Save & Register Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW & EDIT STUDENT PROFILE (INCLUDES PASSWORD CONTROL) */}
      {showDetailModal && editForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col relative overflow-hidden border border-slate-100 shadow-2xl">
            
            {/* Header */}
            <div className="p-6 pb-4 border-b border-slate-100 shrink-0 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 text-indigo-600">
                    <GraduationCap size={22} />
                    <h3 className="text-lg font-bold text-slate-900">Student Profile & Password Control</h3>
                    <span className="font-mono text-xs font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded border border-indigo-300 ml-2">
                      {editForm.student_id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">View details, show active password, and update credentials for {editForm.full_name}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWhatsappStudent(editForm)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                    title="Send WhatsApp Message"
                  >
                    <MessageSquare size={14} /> Send WhatsApp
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
              <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit text-xs font-bold flex-wrap">
                <button
                  onClick={() => setActiveTab('academic')}
                  className={`px-4 py-2 rounded-xl transition ${activeTab === 'academic' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Personal & Academic
                </button>
                <button
                  onClick={() => setActiveTab('contact')}
                  className={`px-4 py-2 rounded-xl transition ${activeTab === 'contact' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Contact & Address
                </button>
                <button
                  onClick={() => setActiveTab('placement')}
                  className={`px-4 py-2 rounded-xl transition ${activeTab === 'placement' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Skills & Placement
                </button>
                <button
                  onClick={() => setActiveTab('bank')}
                  className={`px-4 py-2 rounded-xl transition ${activeTab === 'bank' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Bank & KYC Control
                </button>
                {canSeePassword && (
                  <button
                    onClick={() => setActiveTab('security')}
                    className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${activeTab === 'security' ? 'bg-amber-600 text-white shadow-xs' : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200'}`}
                  >
                    <Key size={14} /> Security & Password
                  </button>
                )}
              </div>

              {editMsg.text && (
                <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  editMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}>
                  {editMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  {editMsg.text}
                </div>
              )}
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* TAB 1: Personal & Academic */}
              {activeTab === 'academic' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Academic & Personal Profile Details</h4>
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
                      <label className="text-slate-600 font-medium block mb-1">Aadhar Number</label>
                      <input
                        type="text"
                        value={editForm.aadhar_number || ''}
                        onChange={(e) => setEditForm({ ...editForm, aadhar_number: e.target.value })}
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
                      <label className="text-slate-600 font-medium block mb-1">Department</label>
                      <input
                        type="text"
                        value={editForm.department || ''}
                        onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Course / Degree</label>
                      <input
                        type="text"
                        value={editForm.degree || editForm.course || ''}
                        onChange={(e) => setEditForm({ ...editForm, degree: e.target.value, course: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">CGPA</label>
                      <input
                        type="text"
                        value={editForm.cgpa || ''}
                        onChange={(e) => setEditForm({ ...editForm, cgpa: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Backlogs</label>
                      <input
                        type="number"
                        value={editForm.backlogs || 0}
                        onChange={(e) => setEditForm({ ...editForm, backlogs: e.target.value })}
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
                      <label className="text-slate-600 font-medium block mb-1">Assigned Trainer</label>
                      <select
                        value={editForm.trainer_id || ''}
                        onChange={(e) => setEditForm({ ...editForm, trainer_id: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      >
                        <option value="">Select Trainer</option>
                        {trainers.map(t => (
                          <option key={t.id} value={t.id}>{t.full_name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Contact & Address */}
              {activeTab === 'contact' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Contact & Address Details</h4>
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
                      <label className="text-slate-600 font-medium block mb-1">Alternate Mobile Number</label>
                      <input
                        type="text"
                        value={editForm.alt_mobile || ''}
                        onChange={(e) => setEditForm({ ...editForm, alt_mobile: e.target.value })}
                        placeholder="Optional secondary contact"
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

              {/* TAB 3: Skills & Placement */}
              {activeTab === 'placement' && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Skills & Placement Status</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Placement Status</label>
                      <select
                        value={editForm.placement_status || 'eligible'}
                        onChange={(e) => setEditForm({ ...editForm, placement_status: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold"
                      >
                        <option value="eligible">Eligible Unplaced</option>
                        <option value="in_process">Interview In Process</option>
                        <option value="placed">Placed</option>
                        <option value="unplaced">Unplaced</option>
                        <option value="not_eligible">Not Eligible</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Placed Company (if placed)</label>
                      <input
                        type="text"
                        value={editForm.placed_company || ''}
                        onChange={(e) => setEditForm({ ...editForm, placed_company: e.target.value })}
                        placeholder="e.g. Google / TCS / Infosys"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Placed Package (CTC)</label>
                      <input
                        type="text"
                        value={editForm.placed_package || ''}
                        onChange={(e) => setEditForm({ ...editForm, placed_package: e.target.value })}
                        placeholder="e.g. ₹12,00,000 / annum"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-slate-600 font-medium block mb-1">Preferred Role</label>
                      <input
                        type="text"
                        value={editForm.preferred_job_role || ''}
                        onChange={(e) => setEditForm({ ...editForm, preferred_job_role: e.target.value })}
                        placeholder="e.g. Full Stack Developer"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-slate-600 font-medium block mb-1">Technical Skills & Proficiencies</label>
                      <textarea
                        rows={2}
                        value={editForm.technical_skills || ''}
                        onChange={(e) => setEditForm({ ...editForm, technical_skills: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Bank & KYC */}
              {activeTab === 'bank' && (
                <div className="space-y-6 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <ShieldCheck size={16} className="text-amber-600" /> Bank & KYC Verification Control
                    </h4>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      editForm.kyc_status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {editForm.kyc_status || 'pending'}
                    </span>
                  </div>

                  {/* Section 1: Government Identity & Status */}
                  <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl space-y-3">
                    <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 text-indigo-700">
                      <ShieldCheck size={14} /> Government Identity Proofs
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-slate-600 font-medium block mb-1">KYC Status</label>
                        <select
                          value={editForm.kyc_status || 'pending'}
                          onChange={(e) => setEditForm({ ...editForm, kyc_status: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-semibold text-slate-800"
                        >
                          <option value="pending">Pending Verification</option>
                          <option value="verified">Verified (Approved)</option>
                          <option value="rejected">Rejected</option>
                          <option value="under_review">Under Review</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-slate-600 font-medium block mb-1">Aadhaar Number</label>
                        <input
                          type="text"
                          value={editForm.aadhar_number || ''}
                          onChange={(e) => setEditForm({ ...editForm, aadhar_number: e.target.value })}
                          placeholder="e.g. 1234 5678 9012"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-mono font-semibold"
                        />
                      </div>
                      <div>
                        <label className="text-slate-600 font-medium block mb-1">PAN Card Number</label>
                        <input
                          type="text"
                          value={editForm.pan_number || ''}
                          onChange={(e) => setEditForm({ ...editForm, pan_number: e.target.value })}
                          placeholder="e.g. ABCDE1234F"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-mono font-semibold uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Bank Account Details */}
                  <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl space-y-3">
                    <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 text-emerald-700">
                      <Building2 size={14} /> Bank Account & Payout Details
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="text-slate-600 font-medium block mb-1">Bank Name</label>
                        <input
                          type="text"
                          value={editForm.bank_name || ''}
                          onChange={(e) => setEditForm({ ...editForm, bank_name: e.target.value })}
                          placeholder="e.g. State Bank of India"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-slate-600 font-medium block mb-1">Branch Name</label>
                        <input
                          type="text"
                          value={editForm.branch_name || ''}
                          onChange={(e) => setEditForm({ ...editForm, branch_name: e.target.value })}
                          placeholder="e.g. Main Branch, Chennai"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-slate-600 font-medium block mb-1">Account Number</label>
                        <input
                          type="text"
                          value={editForm.account_number || ''}
                          onChange={(e) => setEditForm({ ...editForm, account_number: e.target.value })}
                          placeholder="Enter Account No"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-mono font-semibold"
                        />
                      </div>

                      <div>
                        <label className="text-slate-600 font-medium block mb-1">IFSC Code</label>
                        <input
                          type="text"
                          value={editForm.ifsc_code || ''}
                          onChange={(e) => setEditForm({ ...editForm, ifsc_code: e.target.value })}
                          placeholder="e.g. SBIN0001234"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-mono uppercase font-bold"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-slate-600 font-medium block mb-1">Account Holder Name</label>
                        <input
                          type="text"
                          value={editForm.account_holder_name || ''}
                          onChange={(e) => setEditForm({ ...editForm, account_holder_name: e.target.value })}
                          placeholder="Name as per Bank Passbook"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl outline-none font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Uploaded Student KYC Documents & Proof Images */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h5 className="font-bold text-slate-800 flex items-center gap-2 text-xs">
                        <FileText size={15} className="text-indigo-600" /> Uploaded Student KYC Document Images & Proofs
                      </h5>
                      <span className="text-[11px] font-bold text-slate-500">
                        {selectedStudent?.kyc_documents?.length || 0} Documents Uploaded
                      </span>
                    </div>

                    {selectedStudent?.kyc_documents && selectedStudent.kyc_documents.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {selectedStudent.kyc_documents.map((doc, idx) => {
                          const isImage = doc.file_path && (
                            doc.file_path.toLowerCase().endsWith('.jpg') || 
                            doc.file_path.toLowerCase().endsWith('.jpeg') || 
                            doc.file_path.toLowerCase().endsWith('.png') || 
                            doc.file_path.toLowerCase().endsWith('.webp')
                          );

                          return (
                            <div 
                              key={doc.id || idx} 
                              className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col justify-between space-y-3 hover:border-indigo-300 transition"
                            >
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-800 text-[11px] truncate">
                                    {doc.document_name || doc.doc_type_code || 'KYC Document'}
                                  </span>
                                  <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                    doc.status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {doc.status || 'pending'}
                                  </span>
                                </div>

                                {isImage ? (
                                  <div className="relative group overflow-hidden rounded-xl border border-slate-200 bg-white h-32 flex items-center justify-center">
                                    <img 
                                      src={doc.file_path} 
                                      alt={doc.document_name} 
                                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                      onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = 'https://placehold.co/300x200?text=KYC+Image';
                                      }}
                                    />
                                    <button 
                                      type="button"
                                      onClick={() => setPreviewDoc({ url: doc.file_path, title: doc.document_name || 'Student Photo / ID', isImage: true })}
                                      className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold gap-1 cursor-pointer"
                                    >
                                      <Eye size={14} /> View Photo
                                    </button>
                                  </div>
                                ) : (
                                  <div className="h-32 bg-slate-100 border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-500 gap-1.5 p-2 text-center">
                                    <FileText size={24} className="text-indigo-600" />
                                    <span className="text-[10px] font-mono text-slate-600 truncate max-w-full">
                                      {doc.original_filename || 'document.pdf'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setPreviewDoc({ url: doc.file_path, title: doc.document_name || doc.original_filename || 'KYC Document PDF', isImage: false })}
                                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                                    >
                                      <Eye size={11} /> View PDF
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setPreviewDoc({ url: doc.file_path, title: doc.document_name || 'KYC Document', isImage })}
                                  className="flex-1 bg-white hover:bg-slate-100 text-slate-800 text-[11px] font-semibold py-1.5 px-2 rounded-xl border border-slate-200 transition text-center flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Eye size={12} /> {isImage ? 'View Photo' : 'View PDF'}
                                </button>
                                <a
                                  href={doc.file_path}
                                  download
                                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-semibold py-1.5 px-2.5 rounded-xl border border-indigo-200 transition flex items-center justify-center gap-1 cursor-pointer"
                                  title="Download File"
                                >
                                  <Download size={12} />
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-6 text-center text-slate-500 text-xs space-y-2">
                        <FileText size={24} className="mx-auto text-slate-400 mb-1" />
                        <p className="font-semibold text-slate-700">No uploaded KYC document images found for this student yet.</p>
                        <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                          Required KYC proofs include: Aadhaar Card (Front/Back), PAN Card, Passport Photo, Marksheets, Resume & Digital Signature.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: SECURITY & PASSWORD CONTROL (SHOW & UPDATE PASSWORD) */}
              {canSeePassword && activeTab === 'security' && (
                <div className="space-y-6 text-xs">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <Lock size={16} className="text-amber-600" /> Account Credentials & Password Management
                    </h4>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Show active login password or assign a new password for student {editForm.full_name}.
                    </p>
                  </div>

                  {/* Password Display Box */}
                  <div className="bg-amber-50/70 border border-amber-200 p-5 rounded-2xl space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="text-slate-600 font-semibold block mb-1">Student Login ID / Username</span>
                        <span className="font-mono text-sm font-bold text-amber-900 bg-white px-3 py-1.5 rounded-xl border border-amber-300 block">
                          {editForm.student_id}
                        </span>
                      </div>

                      <div>
                        <span className="text-slate-600 font-semibold block mb-1">Active Login Password</span>
                        <div className="flex items-center gap-2">
                          <div className="font-mono text-sm font-bold text-amber-900 bg-white px-3 py-1.5 rounded-xl border border-amber-300 flex-1 flex items-center justify-between">
                            <span>{showPassword ? (editForm.plain_password || editForm.password || 'student123') : '••••••••••••'}</span>
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="text-slate-400 hover:text-slate-700 p-1"
                              title={showPassword ? "Hide Password" : "Show Password"}
                            >
                              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(editForm.plain_password || editForm.password || 'student123');
                              alert("Password copied to clipboard!");
                            }}
                            className="p-2 bg-white hover:bg-amber-100 text-amber-800 rounded-xl border border-amber-300 transition"
                            title="Copy Password"
                          >
                            <Copy size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Password Update Form Input */}
                  <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-3">
                    <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Key size={14} className="text-indigo-600" /> Update Student Password
                    </h5>
                    
                    <div>
                      <label className="text-slate-700 font-semibold block mb-1">New Account Password</label>
                      <input
                        type="text"
                        value={editForm.password || ''}
                        onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                        placeholder="Enter new password (e.g. student@2026)"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 font-mono font-bold text-slate-800"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        Clicking <strong>Save & Store Record</strong> below will immediately update the student's password in the database.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              </div>

              {/* Action Buttons */}
              <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                {['trainer', 'admin', 'staff', 'college'].includes(user?.role) && editForm.id && editForm.kyc_status !== 'verified' && (
                  <button
                    type="button"
                    onClick={() => handleApproveStudent(editForm.id, editForm.full_name)}
                    disabled={actionLoading === editForm.id}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md shadow-emerald-500/20"
                  >
                    <ShieldCheck size={15} /> Approve & Verify Student KYC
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
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-500/20 transition flex items-center gap-2 cursor-pointer"
                >
                  <Save size={16} /> {editing ? 'Saving & Updating...' : 'Save & Store Record'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* DOCUMENT & PHOTO PREVIEW LIGHTBOX MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-indigo-400" />
                <h3 className="font-bold text-sm truncate">{previewDoc.title || 'KYC Document Preview'}</h3>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={previewDoc.url}
                  download
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1"
                >
                  <Download size={13} /> Download File
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-slate-800 transition cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-950 p-4 flex items-center justify-center overflow-auto min-h-[450px]">
              {previewDoc.isImage ? (
                <img src={previewDoc.url} alt={previewDoc.title} className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-2xl border border-slate-800" />
              ) : (
                <iframe src={previewDoc.url} title={previewDoc.title} className="w-full h-[75vh] rounded-xl border-0 bg-white shadow-xl" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      <InviteLinkModal 
        isOpen={showInviteModal} 
        onClose={() => setShowInviteModal(false)} 
        defaultRole="student" 
      />

      {/* WhatsApp Message Modal */}
      <WhatsAppModal
        isOpen={!!whatsappStudent}
        onClose={() => setWhatsappStudent(null)}
        recipient={whatsappStudent}
      />
    </div>
  );
};
