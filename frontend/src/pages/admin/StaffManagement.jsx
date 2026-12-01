import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { Users, Plus, Search, Key, Trash2, Edit, Shield, CheckCircle, AlertCircle, Link2, Eye, X, Mail, Phone, Building2 } from 'lucide-react';
import { InviteLinkModal } from '../../components/common/InviteLinkModal';

export const StaffManagement = () => {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    mobile: '',
    department: 'Placement Cell',
    designation: 'Senior Placement Director',
    password: 'staff123'
  });

  useEffect(() => {
    fetchStaff();
  }, [search]);

  const fetchStaff = async () => {
    try {
      const res = await API.get(`/admin/staff.php?search=${encodeURIComponent(search)}`);
      if (res.data.success) {
        setStaffList(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/admin/staff.php', { action: 'create', ...formData });
      if (res.data.success) {
        alert(res.data.message);
        setShowAddModal(false);
        fetchStaff();
      } else {
        alert(res.data.message);
      }
    } catch (e) {
      alert("Failed to add staff account.");
    }
  };

  const handleResetPassword = async (id) => {
    const newPass = prompt("Enter new password for this Staff account:", "staff123");
    if (!newPass) return;
    try {
      const res = await API.post('/admin/staff.php', { action: 'reset_password', id, password: newPass });
      alert(res.data.message);
    } catch (e) {
      alert("Password reset failed.");
    }
  };

  const handleDeactivate = async (id) => {
    if (!confirm("Are you sure you want to deactivate this Staff account?")) return;
    try {
      await API.post('/admin/staff.php', { action: 'deactivate', id });
      fetchStaff();
    } catch (e) {}
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600">
            <Users size={22} />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Staff / Sub-Admin Management</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Admin can create staff accounts, generate staff registration tokens, assign permissions and monitor colleges.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowInviteModal(true)}
            className="flex-1 sm:flex-none justify-center bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer active:scale-95"
          >
            <Link2 size={14} /> Invite Link
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex-1 sm:flex-none justify-center bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer active:scale-95"
          >
            <Plus size={16} /> Add Staff Direct
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Staff ID, Name, Email..."
          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Staff Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="p-4">Staff ID & Name</th>
              <th className="p-4">Contact Info</th>
              <th className="p-4">Department & Designation</th>
              <th className="p-4">Colleges Assigned</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {staffList.length === 0 ? (
              <tr><td colSpan="6" className="p-6 text-center text-slate-400">No staff accounts found.</td></tr>
            ) : (
              staffList.map((stf) => (
                <tr key={stf.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4">
                    <p
                      onClick={() => setSelectedStaff(stf)}
                      className="font-bold text-slate-800 hover:text-blue-600 cursor-pointer underline-offset-2 hover:underline"
                    >
                      {stf.full_name}
                    </p>
                    <p className="font-mono text-[10px] text-blue-600">{stf.staff_id}</p>
                  </td>
                  <td className="p-4">
                    <p className="text-slate-700">{stf.email}</p>
                    <p className="text-slate-400 text-[10px]">{stf.mobile}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-slate-800">{stf.department}</p>
                    <p className="text-slate-500 text-[10px]">{stf.designation}</p>
                  </td>
                  <td className="p-4">
                    <span className="bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full text-[10px]">
                      {stf.college_count} Colleges
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      stf.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {stf.status}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => setSelectedStaff(stf)}
                      title="View Details"
                      className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => handleResetPassword(stf.id)}
                      title="Reset Password"
                      className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                    >
                      <Key size={16} />
                    </button>
                    <button
                      onClick={() => handleDeactivate(stf.id)}
                      title="Deactivate Account"
                      className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Staff Detail Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield size={20} className="text-blue-200" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-80 block">Staff Account Details</span>
                  <h3 className="font-bold text-base leading-tight">{selectedStaff.full_name}</h3>
                </div>
              </div>
              <button onClick={() => setSelectedStaff(null)} className="text-white/80 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border">
                <div>
                  <span className="text-slate-400 text-[10px] font-bold uppercase block">Staff ID</span>
                  <span className="font-mono font-bold text-blue-700">{selectedStaff.staff_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] font-bold uppercase block">Account Status</span>
                  <span className="inline-block mt-0.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold uppercase text-[10px]">
                    {selectedStaff.status}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] font-bold uppercase block">Department</span>
                  <span className="font-semibold text-slate-800">{selectedStaff.department}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] font-bold uppercase block">Designation</span>
                  <span className="font-semibold text-slate-800">{selectedStaff.designation}</span>
                </div>
              </div>
              <div className="space-y-1.5 border-t pt-3">
                <p><strong>Email:</strong> {selectedStaff.email}</p>
                <p><strong>Mobile:</strong> {selectedStaff.mobile || 'N/A'}</p>
                <p className="flex items-center gap-1 mt-2">
                  <Building2 size={14} className="text-blue-600" />
                  <strong>Assigned Colleges:</strong> {selectedStaff.college_count} institutions
                </p>
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end">
              <button onClick={() => setSelectedStaff(null)} className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-semibold text-xs">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-800 text-base mb-4">Add Staff Account</h3>
            <form onSubmit={handleAddStaff} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full p-2 bg-slate-50 border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2 bg-slate-50 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Mobile</label>
                  <input
                    type="text"
                    required
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full p-2 bg-slate-50 border rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Department</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full p-2 bg-slate-50 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Designation</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full p-2 bg-slate-50 border rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full p-2 bg-slate-50 border rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold"
                >
                  Create Staff Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <InviteLinkModal isOpen={showInviteModal} onClose={() => setShowInviteModal(false)} defaultRole="staff" />
    </div>
  );
};
