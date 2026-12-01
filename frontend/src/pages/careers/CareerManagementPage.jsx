import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { 
  Compass, Sparkles, CheckCircle2, Plus, BookOpen, DollarSign, 
  Search, Edit3, Trash2, X, Save, AlertCircle, RefreshCw, Briefcase, Award,
  Users, Eye, GraduationCap, Building2, Check, Filter
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const CareerManagementPage = () => {
  const { user } = useAuth();
  const [careers, setCareers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  
  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Applications View Modal
  const [selectedCareer, setSelectedCareer] = useState(null);
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appSearch, setAppSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  // Form State for Add
  const [addForm, setAddForm] = useState({
    title: '',
    category: 'IT / Software',
    description: '',
    required_skills: '',
    eligibility: '',
    min_salary: '₹6,00,000',
    max_salary: '₹18,00,000',
    job_roles: '',
    recommended_courses: ''
  });
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  // Form State for Edit
  const [editForm, setEditForm] = useState({});
  const [editing, setEditing] = useState(false);
  const [editMsg, setEditMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchCareers();
  }, []);

  const fetchCareers = async () => {
    setLoading(true);
    try {
      const res = await API.get('/careers/index.php');
      if (res.data.success) {
        setCareers(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch careers:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenApplications = async (car) => {
    setSelectedCareer(car);
    setAppsLoading(true);
    setAppSearch('');
    try {
      const res = await API.get(`/careers/index.php?action=applications&career_id=${car.id}`);
      if (res.data.success) {
        setApplications(res.data.data || []);
      }
    } catch (e) {
      console.error("Failed to load career applications", e);
    } finally {
      setAppsLoading(false);
    }
  };

  const handleEnroll = async (careerId, careerTitle) => {
    setActionLoading(careerId);
    try {
      const res = await API.post('/careers/index.php', { action: 'enroll', career_id: careerId });
      if (res.data.success) {
        alert(res.data.message);
        fetchCareers();
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Failed to apply for career pathway.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnenroll = async (careerId, careerTitle) => {
    if (!window.confirm(`Are you sure you want to withdraw your application for "${careerTitle}"?`)) return;
    setActionLoading(careerId);
    try {
      const res = await API.post('/careers/index.php', { action: 'unenroll', career_id: careerId });
      if (res.data.success) {
        alert(res.data.message);
        fetchCareers();
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Failed to withdraw application.");
    } finally {
      setActionLoading(null);
    }
  };

  // Add Career Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAdding(true);
    setAddError('');
    setAddSuccess('');
    try {
      const res = await API.post('/careers/index.php', { action: 'create', ...addForm });
      if (res.data.success) {
        setAddSuccess(`Career Pathway "${addForm.title}" added successfully! ID: ${res.data.data?.career_id || ''}`);
        setAddForm({
          title: '',
          category: 'IT / Software',
          description: '',
          required_skills: '',
          eligibility: '',
          min_salary: '₹6,00,000',
          max_salary: '₹18,00,000',
          job_roles: '',
          recommended_courses: ''
        });
        fetchCareers();
        setTimeout(() => {
          setShowAddModal(false);
          setAddSuccess('');
        }, 1500);
      } else {
        setAddError(res.data.message || 'Failed to create career pathway.');
      }
    } catch (err) {
      setAddError(err.response?.data?.message || 'Server error while creating career pathway.');
    } finally {
      setAdding(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (car) => {
    setEditForm({ ...car });
    setEditMsg({ type: '', text: '' });
    setShowEditModal(true);
  };

  // Edit Career Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditing(true);
    setEditMsg({ type: '', text: '' });
    try {
      const res = await API.post('/careers/index.php', { action: 'update', id: editForm.id, ...editForm });
      if (res.data.success) {
        setEditMsg({ type: 'success', text: 'Career pathway updated successfully!' });
        fetchCareers();
        setTimeout(() => {
          setShowEditModal(false);
        }, 1200);
      } else {
        setEditMsg({ type: 'error', text: res.data.message || 'Failed to update career pathway.' });
      }
    } catch (err) {
      setEditMsg({ type: 'error', text: 'Server error while saving updates.' });
    } finally {
      setEditing(false);
    }
  };

  // Delete Career
  const handleDeleteCareer = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete the career pathway "${title}"?`)) return;
    try {
      const res = await API.post('/careers/index.php', { action: 'delete', id });
      if (res.data.success) {
        fetchCareers();
      } else {
        alert(res.data.message);
      }
    } catch (err) {
      alert("Failed to delete career pathway.");
    }
  };

  // Filter careers by search and category
  const filteredCareers = careers.filter(car => {
    const q = search.toLowerCase();
    const matchesSearch = !search || (
      car.title?.toLowerCase().includes(q) ||
      car.required_skills?.toLowerCase().includes(q) ||
      car.job_roles?.toLowerCase().includes(q) ||
      car.career_id?.toLowerCase().includes(q)
    );
    const matchesCategory = categoryFilter === 'all' || (car.category && car.category.toLowerCase().includes(categoryFilter.toLowerCase()));
    return matchesSearch && matchesCategory;
  });

  const isAdminOrStaff = ['admin', 'staff'].includes(user?.role);
  const isStudent = user?.role === 'student';

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 text-indigo-600">
            <Compass size={24} className="p-1 bg-indigo-50 rounded-lg text-indigo-600 border border-indigo-200" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Career Pathways & Skill Mapping</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Identify suitable career domains, required technical skillsets, eligibility criteria, and target salary ranges.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isAdminOrStaff && (
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-indigo-500/20 transition active:scale-95 cursor-pointer"
            >
              <Plus size={16} /> Add Career Pathway
            </button>
          )}

          <button
            onClick={fetchCareers}
            className="p-2.5 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
            title="Refresh List"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Career Pathways</span>
            <Compass size={16} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{careers.length}</p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Domain Specializations</span>
            <Briefcase size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">
            {new Set(careers.map(c => c.category || 'IT')).size} Domains
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1 font-medium">
            <span>Target Salary Range</span>
            <DollarSign size={16} className="text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-600">₹6 LPA - ₹25 LPA</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Career Title, Skills, or Job Roles..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 transition"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={15} className="text-slate-400" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">All Domain Categories</option>
            <option value="IT">IT / Software Development</option>
            <option value="Data">Data & AI / Analytics</option>
            <option value="Cloud">Cloud & DevOps / Infra</option>
          </select>
        </div>
      </div>

      {/* Career Pathways Cards */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500 font-semibold space-y-2">
          <RefreshCw size={24} className="animate-spin text-indigo-600 mx-auto" />
          <p>Loading career pathways...</p>
        </div>
      ) : filteredCareers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto border border-indigo-200">
            <Compass size={32} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">No Career Pathways Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              {search ? "No career pathways match your search term." : "There are currently no career pathways configured in the system."}
            </p>
          </div>
          {isAdminOrStaff && (
            <div className="pt-2">
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 shadow-md shadow-indigo-500/20 transition cursor-pointer"
              >
                <Plus size={16} /> Add First Career Pathway
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCareers.map((car) => (
            <div 
              key={car.id} 
              className="bg-white border border-slate-200 hover:border-indigo-300 rounded-3xl p-6 shadow-xs hover:shadow-md transition space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-200">
                      {car.career_id}
                    </span>
                    <h3 className="font-extrabold text-slate-900 text-base mt-1.5">{car.title}</h3>
                  </div>

                  {isStudent ? (
                    car.match_percentage !== undefined && (
                      <div className="text-right">
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          {car.match_percentage}% Skill Match
                        </span>
                      </div>
                    )
                  ) : (
                    <div className="text-right">
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200 flex items-center gap-1">
                        <Users size={12} /> {car.enrolled_count || 0} Applied
                      </span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{car.description || 'Comprehensive career track with specialized industry skills and guidance.'}</p>

                <div className="bg-slate-50 p-3.5 rounded-2xl text-xs space-y-2.5 border border-slate-100">
                  <div>
                    <span className="font-bold text-slate-800 block mb-0.5">Required Skills:</span>
                    <p className="text-indigo-700 font-medium">{car.required_skills}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block mb-0.5">Eligibility:</span>
                    <p className="text-slate-600">{car.eligibility || 'Graduate Degree'}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block mb-0.5">Salary Range:</span>
                    <p className="text-emerald-700 font-bold">{car.min_salary || '₹6,00,000'} - {car.max_salary || '₹18,00,000'}</p>
                  </div>
                </div>

                <div className="text-xs text-slate-600 pt-1">
                  <strong className="text-slate-800">Target Roles:</strong> {car.job_roles || 'Software Engineer, Technical Specialist'}
                </div>
              </div>

              {/* STUDENT APPLY / ENROLL BUTTON */}
              {isStudent && (
                <div className="pt-3 border-t border-slate-100">
                  {car.is_enrolled ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                        <CheckCircle2 size={15} /> Applied & Enrolled
                      </span>
                      <button
                        onClick={() => handleUnenroll(car.id, car.title)}
                        disabled={actionLoading === car.id}
                        className="text-xs text-rose-600 hover:text-rose-800 font-bold hover:underline cursor-pointer"
                      >
                        Withdraw
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleEnroll(car.id, car.title)}
                      disabled={actionLoading === car.id}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-md shadow-indigo-500/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles size={15} /> {actionLoading === car.id ? 'Applying...' : 'Apply for Career Pathway'}
                    </button>
                  )}
                </div>
              )}

              {/* ADMIN / STAFF / COLLEGE / TRAINER ACTIONS */}
              {!isStudent && (
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenApplications(car)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2 px-3 rounded-xl border border-slate-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye size={14} /> View Applications ({car.enrolled_count || 0})
                  </button>

                  {isAdminOrStaff && (
                    <button
                      onClick={() => handleOpenEdit(car)}
                      className="p-2 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition border border-indigo-200 cursor-pointer"
                      title="Edit Pathway"
                    >
                      <Edit3 size={14} />
                    </button>
                  )}

                  {user?.role === 'admin' && (
                    <button
                      onClick={() => handleDeleteCareer(car.id, car.title)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition border border-rose-200 cursor-pointer"
                      title="Delete Career"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: ADD NEW CAREER PATHWAY */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-indigo-600">
                <Plus size={20} className="p-1 bg-indigo-50 rounded-lg text-indigo-600 border border-indigo-200" />
                <h3 className="text-base font-bold text-slate-900">Add New Career Pathway</h3>
              </div>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition cursor-pointer"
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
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Career Title *</label>
                <input
                  type="text"
                  required
                  value={addForm.title}
                  onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
                  placeholder="e.g. Data Scientist & AI Specialist"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 font-bold"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={addForm.description}
                  onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
                  placeholder="Brief summary of what this career pathway involves..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Required Skills (comma separated) *</label>
                <input
                  type="text"
                  required
                  value={addForm.required_skills}
                  onChange={(e) => setAddForm({ ...addForm, required_skills: e.target.value })}
                  placeholder="e.g. Python, SQL, PyTorch, Pandas, Scikit-learn"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 font-medium text-indigo-808"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Eligibility Criteria</label>
                <input
                  type="text"
                  value={addForm.eligibility}
                  onChange={(e) => setAddForm({ ...addForm, eligibility: e.target.value })}
                  placeholder="e.g. Degree in CS/IT/AI with strong Math background, CGPA > 7.5"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Minimum Salary</label>
                  <input
                    type="text"
                    value={addForm.min_salary}
                    onChange={(e) => setAddForm({ ...addForm, min_salary: e.target.value })}
                    placeholder="e.g. ₹6,00,000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 font-semibold"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Maximum Salary</label>
                  <input
                    type="text"
                    value={addForm.max_salary}
                    onChange={(e) => setAddForm({ ...addForm, max_salary: e.target.value })}
                    placeholder="e.g. ₹18,00,000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Job Roles (comma separated)</label>
                <input
                  type="text"
                  value={addForm.job_roles}
                  onChange={(e) => setAddForm({ ...addForm, job_roles: e.target.value })}
                  placeholder="e.g. Data Analyst, Machine Learning Engineer, AI Specialist"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-500/20 transition flex items-center gap-2 cursor-pointer"
                >
                  <Save size={14} /> {adding ? 'Creating...' : 'Save & Create Pathway'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT CAREER PATHWAY */}
      {showEditModal && editForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-indigo-600">
                <Edit3 size={20} className="p-1 bg-indigo-50 rounded-lg text-indigo-600 border border-indigo-200" />
                <h3 className="text-base font-bold text-slate-900">Edit Career Pathway</h3>
              </div>
              <button 
                onClick={() => setShowEditModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {editMsg.text && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                editMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {editMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {editMsg.text}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Career Title *</label>
                <input
                  type="text"
                  required
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Required Skills *</label>
                <input
                  type="text"
                  required
                  value={editForm.required_skills || ''}
                  onChange={(e) => setEditForm({ ...editForm, required_skills: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium text-indigo-800"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Eligibility Criteria</label>
                <input
                  type="text"
                  value={editForm.eligibility || ''}
                  onChange={(e) => setEditForm({ ...editForm, eligibility: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Minimum Salary</label>
                  <input
                    type="text"
                    value={editForm.min_salary || ''}
                    onChange={(e) => setEditForm({ ...editForm, min_salary: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Maximum Salary</label>
                  <input
                    type="text"
                    value={editForm.max_salary || ''}
                    onChange={(e) => setEditForm({ ...editForm, max_salary: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Job Roles</label>
                <input
                  type="text"
                  value={editForm.job_roles || ''}
                  onChange={(e) => setEditForm({ ...editForm, job_roles: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editing}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-500/20 transition flex items-center gap-2 cursor-pointer"
                >
                  <Save size={14} /> {editing ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: VIEW APPLICATIONS MODAL FOR ADMIN, STAFF, COLLEGE */}
      {selectedCareer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-6 flex items-start justify-between relative shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg border border-indigo-500/30">
                    {selectedCareer.career_id}
                  </span>
                  <span className="bg-emerald-500/20 text-emerald-300 text-xs font-bold px-2.5 py-0.5 rounded-lg border border-emerald-500/30">
                    {applications.length} Student Application{applications.length === 1 ? '' : 's'}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white mt-1">
                  {selectedCareer.title}
                </h3>
                <p className="text-xs text-slate-300">
                  Student career pathway applications and skill mapping records.
                </p>
              </div>

              <button 
                onClick={() => setSelectedCareer(null)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {/* Search Input inside Modal */}
              <div className="relative max-w-md">
                <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder="Search student name, code, department, college..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {appsLoading ? (
                <div className="text-center py-12 text-slate-500 text-xs font-medium space-y-2">
                  <RefreshCw size={24} className="animate-spin text-indigo-600 mx-auto" />
                  <p>Loading student applications...</p>
                </div>
              ) : applications.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 text-xs space-y-2">
                  <GraduationCap size={32} className="mx-auto text-slate-400" />
                  <p className="font-semibold text-slate-700 text-sm">No Student Applications Found</p>
                  <p className="text-slate-500">No students have applied for this career pathway yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  <div className="bg-slate-100 px-4 py-2.5 text-[11px] font-bold text-slate-600 grid grid-cols-12">
                    <span className="col-span-3">STUDENT NAME & ID</span>
                    <span className="col-span-3">COLLEGE / INSTITUTION</span>
                    <span className="col-span-3">DEPARTMENT & CGPA</span>
                    <span className="col-span-2">SKILL MATCH</span>
                    <span className="col-span-1 text-right">STATUS</span>
                  </div>

                  {applications
                    .filter(app => {
                      if (!appSearch) return true;
                      const q = appSearch.toLowerCase();
                      return (
                        app.student_name?.toLowerCase().includes(q) ||
                        app.student_code?.toLowerCase().includes(q) ||
                        app.college_name?.toLowerCase().includes(q) ||
                        app.department?.toLowerCase().includes(q)
                      );
                    })
                    .map((app) => (
                      <div key={app.application_id} className="p-4 grid grid-cols-12 items-center text-xs hover:bg-slate-50 transition">
                        <div className="col-span-3">
                          <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {app.student_code}
                          </span>
                          <h5 className="font-bold text-slate-900 mt-1">{app.student_name}</h5>
                          <p className="text-[11px] text-slate-500">{app.email}</p>
                        </div>

                        <div className="col-span-3">
                          <span className="font-semibold text-slate-800">{app.college_name}</span>
                          <p className="text-[10px] font-mono text-slate-500">{app.college_code}</p>
                        </div>

                        <div className="col-span-3">
                          <span className="font-semibold text-slate-800">{app.department || 'General'}</span>
                          <p className="text-[11px] text-slate-500">{app.degree || 'Degree'} • {app.cgpa ? `${app.cgpa} CGPA` : 'N/A'}</p>
                        </div>

                        <div className="col-span-2">
                          <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 text-[11px]">
                            {app.match_percentage}% Match
                          </span>
                        </div>

                        <div className="col-span-1 text-right">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800">
                            {app.app_status || 'Enrolled'}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end shrink-0">
              <button
                onClick={() => setSelectedCareer(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
