import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import {
  Briefcase, Plus, Calendar, DollarSign, MapPin, CheckCircle2, AlertCircle,
  Users, Eye, Info, ArrowLeft, ExternalLink, Code, Sparkles, Filter, Clock, Search, MessageSquare
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { openWhatsApp, WhatsAppTemplates } from '../../utils/whatsapp';

export const PlacementDrivesPage = () => {
  const { user } = useAuth();
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'create'
  const [selectedDrive, setSelectedDrive] = useState(null);

  const initialForm = {
    job_role: '',
    category: 'IT',
    company_name: '',
    designation: '',
    job_location: '',
    job_type: 'Full Time',
    interview_mode: 'Online',
    qualification: 'Any',
    min_experience: 0,
    max_experience: 2,
    min_salary: '300000',
    max_salary: '600000',
    working_hours: '9 AM – 6 PM',
    application_deadline: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0,10),
    status: 'open',
    apply_code: 'JOB-APPLY-' + Math.floor(1000 + Math.random() * 9000),
    apply_link: '',
    apply_guide: 'Click Apply to register with your Student ID. The interview invitation code will be sent to your registered email.',
    job_description: ''
  };

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    fetchDrives();
  }, []);

  const fetchDrives = async () => {
    try {
      const res = await API.get('/placements/index.php');
      if (res.data.success) {
        setDrives(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredDrives = drives.filter(drv => {
    const q = search.toLowerCase();
    const matchesSearch = !search || (
      drv.company_name?.toLowerCase().includes(q) ||
      drv.job_role?.toLowerCase().includes(q) ||
      drv.job_location?.toLowerCase().includes(q) ||
      drv.drive_id?.toLowerCase().includes(q) ||
      drv.apply_code?.toLowerCase().includes(q)
    );
    const matchesStatus = statusFilter === 'all' || drv.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || (drv.category && drv.category.toLowerCase().includes(categoryFilter.toLowerCase()));
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const fetchDriveDetails = async (id) => {
    try {
      const res = await API.get(`/placements/index.php?id=${id}`);
      if (res.data.success) {
        setSelectedDrive(res.data.data);
      }
    } catch (e) {}
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/placements/index.php', { action: 'create', ...formData });
      if (res.data.success) {
        alert(res.data.message);
        setViewMode('list');
        setFormData(initialForm);
        fetchDrives();
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Failed to post job.");
    }
  };

  const handleApply = async (driveId) => {
    try {
      const res = await API.post('/placements/index.php', { action: 'apply', drive_id: driveId });
      if (res.data.success) {
        alert(res.data.message);
        fetchDrives();
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Application failed.");
    }
  };

  const handleUpdateAppStatus = async (appId, status) => {
    try {
      const res = await API.post('/placements/index.php', { action: 'update_status', application_id: appId, status });
      if (res.data.success) {
        alert(res.data.message);
        if (selectedDrive) fetchDriveDetails(selectedDrive.id);
        fetchDrives();
      }
    } catch (e) {}
  };

  if (viewMode === 'create') {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              <Briefcase size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Post New Job / Career Opportunity</h2>
              <p className="text-xs text-slate-500">Add job specifications, qualification, salary details, and apply code</p>
            </div>
          </div>
          <button
            onClick={() => setViewMode('list')}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 shadow-2xs transition"
          >
            <ArrowLeft size={14} /> Back to Listings
          </button>
        </div>

        {/* Main 2-Column Form Layout */}
        <form onSubmit={handlePostJob} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Form Fields */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* 1. Job Details Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-slate-800 font-bold text-sm">
                <Info size={16} className="text-blue-600" /> Job Details
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-1">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Job Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.job_role}
                    onChange={(e) => setFormData({ ...formData, job_role: e.target.value })}
                    placeholder="e.g. Senior PHP Developer"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none transition"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                  >
                    <option value="IT">IT / Software Development</option>
                    <option value="Non-IT">Non-IT / Services</option>
                    <option value="Core Engineering">Core Engineering</option>
                    <option value="Management">Management / HR</option>
                    <option value="Finance">Finance & Analytics</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company_name}
                    onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                    placeholder="Company name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Designation</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="Designation e.g. Lead Software Engineer"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Location</label>
                  <input
                    type="text"
                    value={formData.job_location}
                    onChange={(e) => setFormData({ ...formData, job_location: e.target.value })}
                    placeholder="City, State"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Job Type</label>
                  <select
                    value={formData.job_type}
                    onChange={(e) => setFormData({ ...formData, job_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                  >
                    <option value="Full Time">Full Time</option>
                    <option value="Part Time">Part Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Interview Mode</label>
                  <select
                    value={formData.interview_mode}
                    onChange={(e) => setFormData({ ...formData, interview_mode: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline / On-Campus</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 2. Requirements & Salary Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-slate-800 font-bold text-sm">
                <Code size={16} className="text-emerald-600" /> Requirements & Package
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Qualification</label>
                  <select
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                  >
                    <option value="Any">Any Degree</option>
                    <option value="BE / B.Tech">B.E / B.Tech</option>
                    <option value="B.Tech IT / CS">B.Tech CS / IT</option>
                    <option value="MCA / MSc">MCA / M.Sc</option>
                    <option value="BCA / BSc">BCA / B.Sc</option>
                    <option value="Diploma">Diploma</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Min Experience (yrs)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.min_experience}
                    onChange={(e) => setFormData({ ...formData, min_experience: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Max Experience (yrs)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.max_experience}
                    onChange={(e) => setFormData({ ...formData, max_experience: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Min Salary (₹/yr)</label>
                  <input
                    type="text"
                    value={formData.min_salary}
                    onChange={(e) => setFormData({ ...formData, min_salary: e.target.value })}
                    placeholder="300000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Max Salary (₹/yr)</label>
                  <input
                    type="text"
                    value={formData.max_salary}
                    onChange={(e) => setFormData({ ...formData, max_salary: e.target.value })}
                    placeholder="600000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Working Hours</label>
                  <input
                    type="text"
                    value={formData.working_hours}
                    onChange={(e) => setFormData({ ...formData, working_hours: e.target.value })}
                    placeholder="9 AM – 6 PM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Last Date to Apply</label>
                  <input
                    type="date"
                    required
                    value={formData.application_deadline}
                    onChange={(e) => setFormData({ ...formData, application_deadline: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Posting Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  >
                    <option value="open">Active / Accepting Applications</option>
                    <option value="draft">Draft</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* 3. Apply Code & Link Section (Highlight) */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 font-bold text-xs text-blue-900">
                  <Sparkles size={14} className="text-blue-600" /> Apply Code & Registration Guide Settings
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Unique Apply Code</label>
                    <input
                      type="text"
                      value={formData.apply_code}
                      onChange={(e) => setFormData({ ...formData, apply_code: e.target.value })}
                      placeholder="JOB-APPLY-CODE"
                      className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs font-mono font-bold text-blue-800 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">External Apply Link (Optional)</label>
                    <input
                      type="url"
                      value={formData.apply_link}
                      onChange={(e) => setFormData({ ...formData, apply_link: e.target.value })}
                      placeholder="https://careers.company.com/apply"
                      className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs text-slate-800 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Apply Instructions / Guide</label>
                  <textarea
                    rows="2"
                    value={formData.apply_guide}
                    onChange={(e) => setFormData({ ...formData, apply_guide: e.target.value })}
                    placeholder="Instructions for students when applying..."
                    className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs text-slate-800 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Full Job Description</label>
                <textarea
                  rows="4"
                  value={formData.job_description}
                  onChange={(e) => setFormData({ ...formData, job_description: e.target.value })}
                  placeholder="Describe the role, responsibilities, required technical skills..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 transition"
                />
              </div>
            </div>

            {/* Submit Action Buttons */}
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition"
              >
                Post Job
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
            </div>
          </div>

          {/* Right Column: Job Posting Tips Banner (Matching Screenshot) */}
          <div className="space-y-6">
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h4 className="font-bold text-sky-900 text-sm flex items-center gap-2">
                <Sparkles size={16} className="text-sky-600" /> Job Posting Tips
              </h4>
              <ul className="space-y-2 text-xs text-sky-800">
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-sky-600 shrink-0 mt-0.5" />
                  <span>Be specific about the role and required technologies</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-sky-600 shrink-0 mt-0.5" />
                  <span>Set a realistic salary package range</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-sky-600 shrink-0 mt-0.5" />
                  <span>Include the unique Apply Code for student verification</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-sky-600 shrink-0 mt-0.5" />
                  <span>Jobs are auto-matched to eligible student profiles</span>
                </li>
              </ul>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600">
            <Briefcase size={22} />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Jobs & Placement Drives</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Active campus hiring opportunities, eligibility, salary ranges & apply codes.
          </p>
        </div>

        {(user?.role === 'admin' || user?.role === 'staff') && (
          <button
            onClick={() => setViewMode('create')}
            className="w-full sm:w-auto justify-center bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer active:scale-95"
          >
            <Plus size={16} /> Post New Job
          </button>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Company, Job Role, Location, Code..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 transition"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={15} className="text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 cursor-pointer"
          >
            <option value="all">All Drive Statuses</option>
            <option value="open">Open / Applications Open</option>
            <option value="closed">Closed / Finished</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 cursor-pointer"
          >
            <option value="all">All Job Categories</option>
            <option value="IT">IT / Software</option>
            <option value="Core">Core Engineering</option>
          </select>
        </div>
      </div>

      {/* Grid Listings */}
      {filteredDrives.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-xs text-slate-500 font-semibold space-y-2">
          <Briefcase size={32} className="mx-auto text-slate-400" />
          <p className="text-sm font-bold text-slate-800">No Job Postings Found</p>
          <p>No placement drives match your search keyword or selected filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredDrives.map((drv) => (
          <div key={drv.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-blue-300 transition space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {drv.drive_id}
                  </span>
                  {drv.apply_code && (
                    <span className="font-mono text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                      CODE: {drv.apply_code}
                    </span>
                  )}
                </div>
                <h3 className="font-extrabold text-slate-900 text-base">{drv.job_role}</h3>
                <p className="text-xs font-bold text-blue-600">{drv.company_name} {drv.designation ? `• ${drv.designation}` : ''}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                {drv.status}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-slate-50 p-3 rounded-xl">
              <div>
                <p className="text-slate-500">Package Range</p>
                <p className="font-bold text-slate-800">{drv.salary_ctc}</p>
              </div>
              <div>
                <p className="text-slate-500">Location</p>
                <p className="font-bold text-slate-800">{drv.job_location || 'City, State'}</p>
              </div>
              <div>
                <p className="text-slate-500">Type / Mode</p>
                <p className="font-bold text-slate-800">{drv.job_type || 'Full Time'} ({drv.interview_mode || 'Online'})</p>
              </div>
              <div>
                <p className="text-slate-500">Qualification</p>
                <p className="font-bold text-slate-800">{drv.qualification || 'Any'}</p>
              </div>
              <div>
                <p className="text-slate-500">Experience</p>
                <p className="font-bold text-slate-800">{drv.min_experience || 0} - {drv.max_experience || 0} yrs</p>
              </div>
              <div>
                <p className="text-slate-500">Deadline</p>
                <p className="font-bold text-rose-600">{drv.application_deadline}</p>
              </div>
            </div>

            {drv.apply_guide && (
              <div className="text-[11px] bg-blue-50/70 border border-blue-100 p-2.5 rounded-xl text-blue-900 leading-relaxed">
                <strong>Apply Guide:</strong> {drv.apply_guide}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                <Users size={14} className="text-slate-400" /> {drv.total_applicants || 0} Applicants ({drv.total_selected || 0} Selected)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openWhatsApp('', WhatsAppTemplates.placementDriveAlert(null, drv))}
                  className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition cursor-pointer border border-emerald-200"
                  title="Share this Drive on WhatsApp"
                >
                  <MessageSquare size={15} />
                </button>

                {user?.role === 'student' ? (
                  drv.has_applied ? (
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg uppercase">
                      Status: {drv.my_application_status}
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      {drv.apply_link && (
                        <a
                          href={drv.apply_link}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 flex items-center gap-1"
                        >
                          <ExternalLink size={12} /> External
                        </a>
                      )}
                      <button
                        onClick={() => handleApply(drv.id)}
                        className="px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-xs hover:bg-blue-700"
                      >
                        Apply Now
                      </button>
                    </div>
                  )
                ) : (
                  <button
                    onClick={() => fetchDriveDetails(drv.id)}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 cursor-pointer"
                  >
                    Manage Applications
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Applications Modal */}
      {selectedDrive && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{selectedDrive.company_name} - {selectedDrive.job_role}</h3>
                <p className="text-xs font-mono text-blue-600">ID: {selectedDrive.drive_id} | Apply Code: {selectedDrive.apply_code}</p>
              </div>
              <button onClick={() => setSelectedDrive(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>

            <h4 className="font-bold text-xs text-slate-800">Student Applicants ({selectedDrive.applications?.length || 0})</h4>
            <div className="divide-y divide-slate-100">
              {selectedDrive.applications?.map((app) => (
                <div key={app.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{app.full_name} <span className="font-mono text-slate-400">({app.student_code})</span></p>
                    <p className="text-slate-500">{app.college_name} • CGPA: {app.cgpa}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold uppercase rounded text-[10px]">
                      {app.application_status}
                    </span>
                    <select
                      value={app.application_status}
                      onChange={(e) => handleUpdateAppStatus(app.id, e.target.value)}
                      className="bg-white border rounded px-2 py-1 text-[11px]"
                    >
                      <option value="applied">Applied</option>
                      <option value="shortlisted">Shortlist</option>
                      <option value="interview_scheduled">Interview</option>
                      <option value="selected">Select (Hire)</option>
                      <option value="rejected">Reject</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
