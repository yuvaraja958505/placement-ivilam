import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { User, FileText, Lock, Save, AlertCircle, CheckCircle2, Upload, Eye, EyeOff, CreditCard, ShieldCheck, Image as ImageIcon, Download } from 'lucide-react';
import { downloadStudentPDFFile } from '../../utils/exportStudentData';

export const StudentProfilePage = ({ activeSubTab = 'profile' }) => {
  const { user } = useAuth();
  const [tab, setTab] = useState(activeSubTab); // 'profile', 'kyc', 'password'
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Form State
  const [form, setForm] = useState({
    student_id: '',
    aadhar_number: '7894 5612 3014',
    first_name: 'David',
    last_name: 'Miller',
    full_name: 'David Miller',
    dob: '2002-05-14',
    age: 22,
    gender: 'Male',
    category: 'BC',
    pwd_status: 'No',
    email: '',
    mobile: '',
    country: 'India',
    state: 'Tamil Nadu',
    district: 'Coimbatore',
    city: 'Coimbatore',
    address: '12 Beach Road, Saravanampatti',
    zip_code: '641006',
    university: 'Anna University',
    department: 'Computer Science',
    course: 'B.E Computer Science',
    programme_duration: '4 Years',
    passing_year: '2026',
    father_name: 'Marimuthu',
    father_phone: '9876543210',
    annual_income: '₹1,50,000',
    mother_name: 'Meenakshi',
    family_employment: 'Unemployed',
    employee_check: 'No',
    experience: '0',
    preferred_job_role: 'Full Stack Developer',
    training_location: 'Saravanampatti',
    course_id: 'CRS-101',
    batch_id: 'BATCH-2026-A',
    training_status: 'Active Training',
    center_name: 'Ivilam Academy',
    bank_name: 'State Bank of India',
    branch_name: 'Ooty Main Branch',
    account_number: '38901234567',
    ifsc_code: 'SBIN0000890',
    account_holder_name: 'David Miller'
  });

  // Password Change State
  const [passForm, setPassForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState({ type: '', text: '' });
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Profile Image State
  const [profileImgFile, setProfileImgFile] = useState(null);
  const [profileImgPreview, setProfileImgPreview] = useState(null);
  const [imgUploading, setImgUploading] = useState(false);
  const [imgMsg, setImgMsg] = useState({ type: '', text: '' });

  // KYC File State
  const [kycFiles, setKycFiles] = useState({});
  const [uploadingKyc, setUploadingKyc] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassSaving(true);
    setPassMsg({ type: '', text: '' });
    try {
      const res = await API.post('/auth/change-password.php', passForm);
      if (res.data.success) {
        setPassMsg({ type: 'success', text: res.data.message || 'Password changed successfully!' });
        setPassForm({ current_password: '', new_password: '', confirm_password: '' });
      } else {
        setPassMsg({ type: 'error', text: res.data.message });
      }
    } catch (err) {
      setPassMsg({ type: 'error', text: err.response?.data?.message || 'Failed to change password. Check your current password.' });
    } finally {
      setPassSaving(false);
    }
  };

  const handleProfileImageUpload = async (e) => {
    e.preventDefault();
    if (!profileImgFile) {
      setImgMsg({ type: 'error', text: 'Please select an image file first.' });
      return;
    }
    setImgUploading(true);
    setImgMsg({ type: '', text: '' });
    try {
      const formData = new FormData();
      formData.append('profile_image', profileImgFile);
      const res = await API.post('/auth/upload-profile-image.php', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        setImgMsg({ type: 'success', text: res.data.message || 'Profile image updated successfully!' });
        if (res.data.data?.file_path) {
          setForm(prev => ({ ...prev, profile_image: res.data.data.file_path }));
        }
      } else {
        setImgMsg({ type: 'error', text: res.data.message });
      }
    } catch (err) {
      setImgMsg({ type: 'error', text: 'Failed to upload profile image.' });
    } finally {
      setImgUploading(false);
    }
  };

  useEffect(() => {
    setTab(activeSubTab);
  }, [activeSubTab]);

  useEffect(() => {
    fetchStudentProfile();
  }, []);

  const fetchStudentProfile = async () => {
    try {
      const endpoint = user?.role === 'trainer' ? '/trainers/index.php' : '/students/index.php';
      const res = await API.get(endpoint);
      if (res.data.success && res.data.data) {
        const data = Array.isArray(res.data.data) ? res.data.data[0] : res.data.data;
        setStudent(data);
        if (data) {
          setForm(prev => ({
            ...prev,
            ...data,
            student_id: data.student_id || data.trainer_id || prev.student_id,
            first_name: data.first_name || data.full_name?.split(' ')[0] || '',
            last_name: data.last_name || data.full_name?.split(' ').slice(1).join(' ') || ''
          }));
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const finalVal = (name === 'pan_number' || name === 'pan_no' || name === 'pan') ? value.toUpperCase() : value;
    setForm({ ...form, [name]: finalVal });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const isTrainer = user?.role === 'trainer';
      const endpoint = isTrainer ? '/trainers/index.php' : '/students/index.php';
      const payload = isTrainer ? { action: 'update', ...form } : { action: 'update_profile', ...form };
      const res = await API.post(endpoint, payload);
      if (res.data.success) {
        setMsg({ type: 'success', text: isTrainer ? 'Trainer profile details saved successfully!' : 'Profile & Bank details updated successfully!' });
      } else {
        setMsg({ type: 'error', text: res.data.message });
      }
    } catch (e) {
      setMsg({ type: 'error', text: 'Failed to update profile details.' });
    } finally {
      setSaving(false);
    }
  };

  const handleKycFileUpload = async (docTypeCode, docName, file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('document_file', file);
    formData.append('document_name', docName);
    formData.append('doc_type_code', docTypeCode);

    setUploadingKyc(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await API.post('/kyc/upload.php', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        // Auto-submit KYC verification request on file upload
        const isTrainer = user?.role === 'trainer';
        const endpoint = isTrainer ? '/trainers/index.php' : '/students/index.php';
        const actionName = isTrainer ? 'update' : 'update_profile';
        await API.post(endpoint, { action: actionName, kyc_status: 'pending' });

        setMsg({ type: 'success', text: `${docName} uploaded and KYC request auto-submitted for verification!` });
        fetchStudentProfile();
      } else {
        setMsg({ type: 'error', text: res.data.message });
      }
    } catch (e) {
      setMsg({ type: 'error', text: 'Upload failed.' });
    } finally {
      setUploadingKyc(false);
    }
  };

  const handleSaveKyc = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const isTrainer = user?.role === 'trainer';
      const endpoint = isTrainer ? '/trainers/index.php' : '/students/index.php';
      const actionName = isTrainer ? 'update' : 'update_profile';
      const payload = { action: actionName, kyc_status: 'pending', ...form };
      const res = await API.post(endpoint, payload);
      if (res.data.success) {
        setMsg({ type: 'success', text: 'KYC Details saved and submitted for verification successfully!' });
        fetchStudentProfile();
      } else {
        setMsg({ type: 'error', text: res.data.message });
      }
    } catch (err) {
      setMsg({ type: 'error', text: 'Failed to save KYC details.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-slate-500 font-semibold">Loading student profile...</div>;
  }

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-6xl mx-auto">
      
      {/* Top Banner Alert (Matching Screenshot 2) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs space-y-1">
          <p className="font-semibold text-rose-600">Kindly update your profile details</p>
          <p className="font-bold text-blue-600 flex items-center gap-1.5">
            <ShieldCheck size={14} /> KYC verification request is on processing ...
          </p>
        </div>

        {/* Sub Navigation Tabs (Profile Details, KYC Details, Password Change) */}
        <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-100 p-1 rounded-xl flex-wrap w-full sm:w-auto">
          <button
            onClick={() => setTab('profile')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition text-center cursor-pointer active:scale-95 ${
              tab === 'profile' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Profile Details
          </button>
          <button
            onClick={() => setTab('kyc')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition text-center cursor-pointer active:scale-95 ${
              tab === 'kyc' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            KYC Details
          </button>
          <button
            onClick={() => setTab('password')}
            className={`w-full sm:w-auto px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition text-center cursor-pointer active:scale-95 ${
              tab === 'password' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Password/Profile Change
          </button>
          <button
            type="button"
            onClick={() => downloadStudentPDFFile(student || form)}
            className="w-full sm:w-auto px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition text-center cursor-pointer active:scale-95 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center justify-center gap-1.5"
          >
            <Download size={14} /> Download Form (PDF)
          </button>
        </div>
      </div>

      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
          msg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {msg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {msg.text}
        </div>
      )}

      {/* TAB 1: PROFILE DETAILS FORM (Matching Screenshot 1) */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-8">
          
          {/* 1. Profile Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Profile Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1">{user?.role === 'trainer' ? 'Profile / Trainer ID' : 'Profile ID'}</label>
                <input
                  type="text"
                  disabled
                  value={form.trainer_id || form.student_id || ''}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono text-slate-700 font-bold"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Aadhar Number</label>
                <input
                  type="text"
                  name="aadhar_number"
                  value={form.aadhar_number}
                  onChange={handleChange}
                  placeholder="e.g. 7894 5612 3014"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">First Name</label>
                <input
                  type="text"
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Last Name</label>
                <input
                  type="text"
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">DOB</label>
                <input
                  type="date"
                  name="dob"
                  value={form.dob}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Age</label>
                <input
                  type="number"
                  name="age"
                  value={form.age}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Gender</label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Category (GC, BC, SC, OT, ST)</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                >
                  <option value="GC">GC (General)</option>
                  <option value="BC">BC (Backward Class)</option>
                  <option value="SC">SC (Scheduled Caste)</option>
                  <option value="ST">ST (Scheduled Tribe)</option>
                  <option value="OT">Others</option>
                </select>
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Person with Disability (Pwd)</label>
                <select
                  name="pwd_status"
                  value={form.pwd_status}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Contact Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Contact Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Mobile Number</label>
                <input
                  type="text"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Country</label>
                <input
                  type="text"
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">State</label>
                <input
                  type="text"
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">District</label>
                <input
                  type="text"
                  name="district"
                  value={form.district}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">City</label>
                <input
                  type="text"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-600 font-medium block mb-1">Full Address</label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">ZIP Code</label>
                <input
                  type="text"
                  name="zip_code"
                  value={form.zip_code}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Educational Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Educational Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1">University</label>
                <input
                  type="text"
                  name="university"
                  value={form.university}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Department</label>
                <input
                  type="text"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Course</label>
                <input
                  type="text"
                  name="course"
                  value={form.course}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Programme Duration</label>
                <input
                  type="text"
                  name="programme_duration"
                  value={form.programme_duration}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Passing Year / Completion Month</label>
                <input
                  type="text"
                  name="passing_year"
                  value={form.passing_year}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 4. Family Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Family Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1">Father / Guardian Name</label>
                <input
                  type="text"
                  name="father_name"
                  value={form.father_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Father Phone Number</label>
                <input
                  type="text"
                  name="father_phone"
                  value={form.father_phone}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Annual Income</label>
                <input
                  type="text"
                  name="annual_income"
                  value={form.annual_income}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Mother Name</label>
                <input
                  type="text"
                  name="mother_name"
                  value={form.mother_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Family Member Employment</label>
                <input
                  type="text"
                  name="family_employment"
                  value={form.family_employment}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Employee Check</label>
                <input
                  type="text"
                  name="employee_check"
                  value={form.employee_check}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 5. Training Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Training Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-slate-600 font-medium block mb-1">Preferred Role</label>
                <input
                  type="text"
                  name="preferred_job_role"
                  value={form.preferred_job_role}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Training Location</label>
                <input
                  type="text"
                  name="training_location"
                  value={form.training_location}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Course ID</label>
                <input
                  type="text"
                  name="course_id"
                  value={form.course_id}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Batch ID</label>
                <input
                  type="text"
                  name="batch_id"
                  value={form.batch_id}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Training Status</label>
                <input
                  type="text"
                  name="training_status"
                  value={form.training_status}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Trainer Name</label>
                <input
                  type="text"
                  disabled
                  value={form.trainer_name || (form.trainer_code ? `${form.trainer_code}` : 'Not Assigned')}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-bold"
                />
              </div>
              <div>
                <label className="text-slate-600 font-medium block mb-1">Center Name</label>
                <input
                  type="text"
                  name="center_name"
                  value={form.center_name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 6. Bank Details (Visible for Trainer and other non-student roles) */}
          {user?.role !== 'student' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Bank Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="text-slate-600 font-medium block mb-1">Bank Name</label>
                  <input
                    type="text"
                    name="bank_name"
                    value={form.bank_name || ''}
                    onChange={handleChange}
                    placeholder="Enter Bank Name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="text-slate-600 font-medium block mb-1">Branch</label>
                  <input
                    type="text"
                    name="branch_name"
                    value={form.branch_name || ''}
                    onChange={handleChange}
                    placeholder="Enter Branch Name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="text-slate-600 font-medium block mb-1">Account No</label>
                  <input
                    type="text"
                    name="account_number"
                    value={form.account_number || ''}
                    onChange={handleChange}
                    placeholder="Enter Your Account No"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="text-slate-600 font-medium block mb-1">IFSC</label>
                  <input
                    type="text"
                    name="ifsc_code"
                    value={form.ifsc_code || ''}
                    onChange={handleChange}
                    placeholder="Enter Your IFSC Code"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-slate-600 font-medium block mb-1">Account Holder</label>
                  <input
                    type="text"
                    name="account_holder_name"
                    value={form.account_holder_name || ''}
                    onChange={handleChange}
                    placeholder="Enter Account Holder Name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Action Save & Cancel Buttons */}
          <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition flex items-center gap-2"
            >
              <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => fetchStudentProfile()}
              className="px-5 py-2 bg-slate-500 hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: KYC DETAILS PAGE (Matching Screenshot 2) */}
      {tab === 'kyc' && (
        <form onSubmit={handleSaveKyc} className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">KYC Details & Verification Proofs</h3>
              <p className="text-xs text-slate-500 mt-0.5">Fill in identity proof details and upload required verification documents.</p>
            </div>
            <button 
              type="button" 
              onClick={() => alert("Please contact System Administrator or Placement Cell for urgent document changes.")} 
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Contact Admin
            </button>
          </div>

          {/* Document Uploads Grid */}
          <div className="space-y-4 text-xs">
            {[
              { label: 'Aadhar Number *', code: 'aadhar_number', type: 'text', field: 'aadhar_number' },
              { label: 'Aadhar Card Front *', code: 'gov_id_front', name: 'Aadhar Card Front' },
              { label: 'Aadhar Card Back *', code: 'gov_id_back', name: 'Aadhar Card Back' },
              { label: 'PAN Number', code: 'pan_number', type: 'text', field: 'pan_number' },
              { label: 'PAN Card', code: 'pan_card', name: 'PAN Card Document' },
              { label: 'Photo *', code: 'passport_photo', name: 'Passport Size Photo' },
              { label: '10th Marksheet', code: 'sslc_cert', name: '10th SSLC Marksheet' },
              { label: '12th Marksheet', code: 'hsc_cert', name: '12th HSC Marksheet' },
              { label: 'Semester Marksheet', code: 'degree_cert', name: 'Semester Consolidated Marksheet' },
              { label: 'Experience Certificate', code: 'experience_cert', name: 'Experience Certificate' },
              { label: 'Resume', code: 'resume', name: 'Student Resume (PDF)' },
              { label: 'Graduation Certificate', code: 'graduation_cert', name: 'Graduation Certificate' },
              { label: 'Signature *', code: 'signature', name: 'Digital Signature' }
            ].map((doc, idx) => {
              const uploadedDoc = student?.kyc_documents?.find(d => d.doc_type_code === doc.code);
              return (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center border-b border-slate-100 pb-3.5">
                  <span className="font-semibold text-slate-700">{doc.label}</span>
                  <span className="text-slate-400 font-mono hidden sm:inline">:</span>

                  <div className="sm:col-span-1 space-y-1">
                    {doc.type === 'text' ? (
                      <input
                        type="text"
                        name={doc.field}
                        value={form[doc.field] || ''}
                        onChange={handleChange}
                        placeholder={`Enter ${doc.label}`}
                        className={`w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 transition font-medium ${
                          doc.field === 'pan_number' ? 'uppercase font-mono tracking-wider font-bold text-blue-700' : ''
                        }`}
                        maxLength={doc.field === 'pan_number' ? 10 : undefined}
                      />
                    ) : (
                      <div className="space-y-1.5">
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => handleKycFileUpload(doc.code, doc.name, e.target.files[0])}
                          className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                        />

                        {uploadedDoc ? (
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 size={12} /> Uploaded ({uploadedDoc.status})
                            </span>
                            <a 
                              href={uploadedDoc.file_path} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-blue-600 hover:underline font-bold flex items-center gap-1"
                            >
                              <Eye size={12} /> View {doc.name}
                            </a>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-medium block">View {doc.name}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Save & Submit Button */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="submit"
              disabled={saving || uploadingKyc}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save size={15} /> {saving ? 'Saving KYC Details...' : 'Save & Submit KYC Details'}
            </button>
          </div>
        </form>
      )}
      {/* TAB 3: PASSWORD / PROFILE CHANGE (Matching User Screenshot) */}
      {tab === 'password' && (
        <div className="space-y-6 max-w-4xl">
          {/* Card 1: Change Password */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Change Password</h2>

            {passMsg.text && (
              <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                passMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {passMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {passMsg.text}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4 text-xs">
              {/* Current Password */}
              <div>
                <div className="relative">
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    value={passForm.current_password}
                    onChange={(e) => setPassForm({ ...passForm, current_password: e.target.value })}
                    placeholder="Current Password"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-700 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none pr-10 text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                  >
                    {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <div className="relative">
                  <input
                    type={showNewPass ? "text" : "password"}
                    value={passForm.new_password}
                    onChange={(e) => setPassForm({ ...passForm, new_password: e.target.value })}
                    placeholder="New Password *"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-700 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none pr-10 text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                  >
                    {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <div className="relative">
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    value={passForm.confirm_password}
                    onChange={(e) => setPassForm({ ...passForm, confirm_password: e.target.value })}
                    placeholder="Confirm Password *"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-slate-700 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none pr-10 text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                  >
                    {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={passSaving}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {passSaving ? 'Changing...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>

          {/* Card 2: Change Profile Image */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            <h3 className="text-sm font-bold text-slate-800">Change Profile Image</h3>

            {imgMsg.text && (
              <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                imgMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {imgMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {imgMsg.text}
              </div>
            )}

            <form onSubmit={handleProfileImageUpload} className="space-y-4">
              {/* Image Preview Box */}
              <div className="flex flex-col items-center justify-center p-8 border border-slate-200 rounded-xl bg-slate-50/50 min-h-[200px]">
                {profileImgPreview || form.profile_image ? (
                  <img
                    src={profileImgPreview || form.profile_image}
                    alt="Profile Preview"
                    className="w-36 h-36 object-cover rounded-xl border border-slate-300 shadow-sm"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 py-4 space-y-2">
                    <ImageIcon size={64} className="stroke-[1.2] text-slate-300" />
                    <span className="text-sm font-extrabold text-slate-400 tracking-wider">NO IMAGE</span>
                  </div>
                )}
              </div>

              {/* Choose File Input */}
              <div>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      setProfileImgFile(file);
                      setProfileImgPreview(URL.createObjectURL(file));
                    }
                  }}
                  className="w-full text-xs text-slate-600 border border-slate-300 rounded-lg p-1.5 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                />
              </div>

              {/* Note */}
              <p className="text-[11px] font-extrabold text-slate-800 tracking-tight">
                NOTE : Image accepted format jpg/jpeg/png/gif file with dimension 300X300.
              </p>

              {/* Submit Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={imgUploading}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {imgUploading ? 'Updating...' : 'Update Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
