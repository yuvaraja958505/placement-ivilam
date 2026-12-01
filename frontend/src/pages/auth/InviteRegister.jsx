import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { UserCheck, ShieldCheck, CheckCircle2, Lock, AlertCircle, Sparkles, Building2, Phone, Mail, MapPin, User, Globe, Award, Briefcase } from 'lucide-react';

export const InviteRegister = () => {
  const { role, token } = useParams();
  const navigate = useNavigate();

  const [tokenInfo, setTokenInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Single Form Fields
  const [formData, setFormData] = useState({
    token: token,
    password: '',
    full_name: '',
    email: '',
    mobile: '',
    department: 'Placement Cell',
    designation: 'Placement Coordinator',
    // College profile fields
    college_name: '',
    college_code: '',
    affiliation: 'AICTE Approved',
    university: 'State Technological University',
    establishment_year: '2005',
    website: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    contact_person: '',
    contact_number: '',
    principal_name: '',
    placement_officer: '',
    placement_officer_phone: '',
    placement_officer_email: '',
    gst_number: '',
    pan_number: '',
    // Trainer fields
    qualification: 'M.Tech / Ph.D',
    specialization: 'Full Stack Web & Cloud Development',
    experience: '5 Years',
    skills: 'React, PHP, MySQL, Python, Node.js',
    college_id: '',
    trainer_id: '',
    // Student fields
    gender: 'Male',
    dob: '2002-05-14',
    blood_group: 'O+',
    course: 'B.E Computer Science',
    degree: 'Bachelor of Engineering',
    register_number: '',
    cgpa: '8.50',
    backlogs: '0',
    technical_skills: 'React, PHP, MySQL, JavaScript',
    preferred_job_role: 'Full Stack Developer',
    preferred_location: 'Bangalore / Remote',
    expected_salary: '$10,000 / annum'
  });

  useEffect(() => {
    verifyTokenInfo();
  }, [token]);

  const verifyTokenInfo = async () => {
    try {
      const res = await API.get(`/auth/registration-info.php?token=${token}`);
      if (res.data.success) {
        setTokenInfo(res.data.data);
      } else {
        setError(res.data.message);
      }
    } catch (e) {
      setError('Failed to validate invitation link.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const finalVal = (name === 'pan_number' || name === 'pan_no' || name === 'pan') ? value.toUpperCase() : value;
    setFormData({ ...formData, [name]: finalVal });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await API.post('/auth/register.php', formData);
      if (res.data.success) {
        alert(`Account created successfully! Your Unique Login ID is: ${res.data.data.unique_id}`);
        navigate('/login');
      } else {
        setError(res.data.message);
      }
    } catch (e) {
      setError('Registration failed. Please verify input details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-xs font-semibold">
        Validating registration token...
      </div>
    );
  }

  if (error && !tokenInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center border border-slate-200">
          <AlertCircle size={40} className="text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800">Invalid Registration Link</h2>
          <p className="text-xs text-slate-500 mt-2">{error}</p>
          <button onClick={() => navigate('/login')} className="mt-4 bg-blue-600 text-white text-xs px-4 py-2 rounded-lg font-semibold">
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  const targetRole = tokenInfo?.target_role || role;

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-3 sm:p-4 py-4 sm:py-8">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full p-4 sm:p-8 relative overflow-hidden">
        
        {/* Creator Onboarding Header Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 -mx-4 -mt-4 sm:-mx-8 sm:-mt-8 p-5 sm:p-6 text-white mb-6">
          <div className="flex items-center gap-2 text-blue-200 text-xs font-semibold uppercase tracking-wider">
            <Sparkles size={14} /> Official Invitation Onboarding
          </div>
          <h2 className="text-xl font-bold mt-1 uppercase">Register as {targetRole}</h2>
          <p className="text-xs text-blue-100 mt-1">
            Invited by: <span className="font-semibold text-white">{tokenInfo?.creator_name}</span> ({tokenInfo?.creator_role.toUpperCase()})
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* SECTION 1: ACCOUNT CREDENTIALS & CONTACT */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 border-b border-blue-100 pb-2 flex items-center gap-2">
              <User size={16} /> 1. Contact & Credentials
            </h3>
            
            {targetRole !== 'college' ? (
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  name="full_name"
                  required
                  value={formData.full_name}
                  onChange={handleChange}
                  placeholder="Enter full legal name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">College Name <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    name="college_name"
                    required
                    value={formData.college_name}
                    onChange={(e) => {
                      const name = e.target.value;
                      const code = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0,6);
                      setFormData(prev => ({
                        ...prev,
                        college_name: name,
                        college_code: prev.college_code || (code ? code + '-01' : '')
                      }));
                    }}
                    placeholder="e.g. CMS College of Science"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">College Code (Auto Generated)</label>
                  <input
                    type="text"
                    name="college_code"
                    value={formData.college_code}
                    onChange={handleChange}
                    placeholder="e.g. CMS-01"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address <span className="text-rose-500">*</span></label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="official@domain.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Mobile / Phone Number</label>
                <input
                  type="text"
                  name="mobile"
                  required
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="+91 9876543210"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Set Account Password <span className="text-rose-500">*</span></label>
              <input
                type="password"
                name="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 6 characters"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* SECTION 2 FOR COLLEGE: CAMPUS & AFFILIATION PROFILE */}
          {targetRole === 'college' && (
            <>
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 border-b border-emerald-100 pb-2 flex items-center gap-2">
                  <Building2 size={16} /> 2. Campus & Affiliation Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Affiliation</label>
                    <input
                      type="text"
                      name="affiliation"
                      value={formData.affiliation}
                      onChange={handleChange}
                      placeholder="e.g. AICTE Approved / UGC Autonomous"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Affiliated University</label>
                    <input
                      type="text"
                      name="university"
                      value={formData.university}
                      onChange={handleChange}
                      placeholder="e.g. Anna University / VTU"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Establishment Year</label>
                    <input
                      type="number"
                      name="establishment_year"
                      value={formData.establishment_year}
                      onChange={handleChange}
                      placeholder="e.g. 2005"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Official Website URL</label>
                    <input
                      type="text"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      placeholder="https://cms.edu"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">City</label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Coimbatore"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">State</label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="Tamil Nadu"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Pincode</label>
                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="641006"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Full Campus Address</label>
                  <textarea
                    rows="2"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Street name, landmark, campus area..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              {/* SECTION 3 FOR COLLEGE: ADMINISTRATION & PLACEMENT OFFICER */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-indigo-100 pb-2 flex items-center gap-2">
                  <Award size={16} /> 3. Administration & Placement Officers
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Principal / Director Name</label>
                    <input
                      type="text"
                      name="principal_name"
                      value={formData.principal_name}
                      onChange={handleChange}
                      placeholder="Dr. M. Sundaram"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Contact Person</label>
                    <input
                      type="text"
                      name="contact_person"
                      value={formData.contact_person}
                      onChange={handleChange}
                      placeholder="Admin Coordinator"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-blue-50 border border-blue-200 p-4 rounded-xl">
                  <div>
                    <label className="text-[11px] font-bold text-blue-900 block mb-1">Placement Officer</label>
                    <input
                      type="text"
                      name="placement_officer"
                      value={formData.placement_officer}
                      onChange={handleChange}
                      placeholder="Prof. K. Venkatesh"
                      className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs text-slate-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-blue-900 block mb-1">Officer Phone</label>
                    <input
                      type="text"
                      name="placement_officer_phone"
                      value={formData.placement_officer_phone}
                      onChange={handleChange}
                      placeholder="+91 9876543301"
                      className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs text-slate-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-blue-900 block mb-1">Officer Email</label>
                    <input
                      type="email"
                      name="placement_officer_email"
                      value={formData.placement_officer_email}
                      onChange={handleChange}
                      placeholder="placement@cms.edu"
                      className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs text-slate-800 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">GST Number (Optional)</label>
                    <input
                      type="text"
                      name="gst_number"
                      value={formData.gst_number}
                      onChange={handleChange}
                      placeholder="33AAAAA0000A1Z5"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">PAN Number (Optional)</label>
                    <input
                      type="text"
                      name="pan_number"
                      value={formData.pan_number}
                      onChange={handleChange}
                      placeholder="ABCDE1234F"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none uppercase font-mono tracking-wider font-bold text-blue-700"
                      maxLength={10}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* SECTION FOR TRAINER: PROFESSIONAL & PROFILE DETAILS */}
          {targetRole === 'trainer' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-indigo-100 pb-2 flex items-center gap-2">
                <Briefcase size={16} /> 2. Trainer Professional Profile
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Highest Qualification</label>
                  <input
                    type="text"
                    name="qualification"
                    value={formData.qualification}
                    onChange={handleChange}
                    placeholder="e.g. M.Tech / Ph.D"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Specialization / Core Domain</label>
                  <input
                    type="text"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    placeholder="e.g. Full Stack Web & Cloud Development"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Total Experience</label>
                  <input
                    type="text"
                    name="experience"
                    value={formData.experience}
                    onChange={handleChange}
                    placeholder="e.g. 5 Years"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Gender</label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Technical Skills & Expertise (Comma Separated)</label>
                <input
                  type="text"
                  name="skills"
                  value={formData.skills}
                  onChange={handleChange}
                  placeholder="React, PHP, MySQL, Python, Node.js"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Contact Address</label>
                <textarea
                  rows="2"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter full address"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          )}

          {/* SECTION FOR STUDENT: ACADEMICS & SKILLS */}
          {targetRole === 'student' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-indigo-100 pb-2 flex items-center gap-2">
                <Briefcase size={16} /> 2. Academics & Career Preferences
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Course / Branch</label>
                  <input
                    type="text"
                    name="course"
                    value={formData.course}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">CGPA / Percentage</label>
                  <input
                    type="text"
                    name="cgpa"
                    value={formData.cgpa}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Technical Skills (Comma Separated)</label>
                <input
                  type="text"
                  name="technical_skills"
                  value={formData.technical_skills}
                  onChange={handleChange}
                  placeholder="React, PHP, MySQL, Python"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Preferred Role</label>
                  <input
                    type="text"
                    name="preferred_job_role"
                    value={formData.preferred_job_role}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Expected Salary</label>
                  <input
                    type="text"
                    name="expected_salary"
                    value={formData.expected_salary}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Submit Action */}
          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition"
            >
              {submitting ? 'Registering Account...' : 'Complete Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
