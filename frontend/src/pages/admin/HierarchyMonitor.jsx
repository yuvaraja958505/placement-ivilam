import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import {
  GitFork, ChevronRight, ChevronDown, Building2, UserCheck, GraduationCap, Shield, Search,
  CheckCircle2, AlertCircle, Eye, Mail, Phone, MapPin, Award, Briefcase, X, User, BookOpen, Key, Copy
} from 'lucide-react';

export const HierarchyMonitor = () => {
  const [treeData, setTreeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedNodes, setExpandedNodes] = useState({ admin: true });
  const [selectedEntity, setSelectedEntity] = useState(null); // { type: 'staff'|'college'|'trainer'|'student', data: object }

  useEffect(() => {
    fetchHierarchy();
  }, []);

  const fetchHierarchy = async () => {
    try {
      const res = await API.get('/admin/hierarchy.php');
      if (res.data.success) {
        setTreeData(res.data.data);
        // Expand all staff nodes by default
        const initialExpand = { admin: true };
        res.data.data.staff_tree?.forEach(stf => {
          initialExpand[`staff_${stf.id}`] = true;
          stf.colleges?.forEach(col => {
            initialExpand[`college_${col.id}`] = true;
          });
        });
        setExpandedNodes(initialExpand);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleNode = (key) => {
    setExpandedNodes(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) return <div className="p-8 text-xs text-slate-500 font-semibold">Building organization tree...</div>;

  const rawStaffTree = treeData?.staff_tree || [];

  // Filter staff tree based on search query
  const searchLower = search.trim().toLowerCase();
  const staffTree = rawStaffTree.filter(staff => {
    if (!searchLower) return true;
    
    const staffMatch = staff.full_name?.toLowerCase().includes(searchLower) ||
                       staff.staff_id?.toLowerCase().includes(searchLower) ||
                       staff.email?.toLowerCase().includes(searchLower) ||
                       staff.department?.toLowerCase().includes(searchLower);

    const collegesMatch = staff.colleges?.some(college => {
      const colMatch = college.college_name?.toLowerCase().includes(searchLower) ||
                       college.college_id?.toLowerCase().includes(searchLower) ||
                       college.city?.toLowerCase().includes(searchLower);

      const trainersMatch = college.trainers?.some(trainer => {
        const trnMatch = trainer.full_name?.toLowerCase().includes(searchLower) ||
                         trainer.trainer_id?.toLowerCase().includes(searchLower) ||
                         trainer.specialization?.toLowerCase().includes(searchLower);

        const studentsMatch = trainer.students?.some(student => 
          student.full_name?.toLowerCase().includes(searchLower) ||
          student.student_id?.toLowerCase().includes(searchLower) ||
          student.placed_company?.toLowerCase().includes(searchLower)
        );

        return trnMatch || studentsMatch;
      });

      return colMatch || trainersMatch;
    });

    return staffMatch || collegesMatch;
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600">
            <GitFork size={22} />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Organization Hierarchy Visualizer</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete drill-down tree showing Staff → Colleges → Trainers → Students. Click any node to view full details.
          </p>
        </div>

        {/* Search Filter */}
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hierarchy..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Tree Visualization Container */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs font-mono">
        {/* ROOT: ADMIN */}
        <div className="mb-4">
          <div
            className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-xl cursor-pointer shadow-md hover:opacity-95 transition"
            onClick={() => toggleNode('admin')}
          >
            <div className="flex items-center gap-3">
              {expandedNodes['admin'] ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              <Shield size={18} className="text-blue-300" />
              <span className="font-bold text-xs">ADMINISTRATOR CENTRAL CONTROL</span>
            </div>
            <span className="text-[10px] bg-blue-700 text-blue-100 font-sans px-2.5 py-0.5 rounded-full font-semibold">
              {staffTree.length} Staff Sub-Admins
            </span>
          </div>

          {/* LEVEL 1: STAFF */}
          {expandedNodes['admin'] && (
            <div className="ml-6 pl-4 border-l-2 border-slate-200 mt-3 space-y-4 font-sans">
              {staffTree.length === 0 ? (
                <div className="p-4 text-xs text-slate-400 font-mono">No matching records found.</div>
              ) : (
                staffTree.map((staff) => {
                  const staffKey = `staff_${staff.id}`;
                  const isStaffExpanded = expandedNodes[staffKey];
                  
                  return (
                    <div key={staff.id} className="space-y-2">
                      <div
                        className="flex items-center justify-between p-3 bg-blue-50/80 border border-blue-200 rounded-xl cursor-pointer hover:bg-blue-100/60 transition group"
                        onClick={() => toggleNode(staffKey)}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleNode(staffKey);
                            }}
                            className="p-1 text-blue-700 hover:bg-blue-200 rounded-md transition"
                          >
                            {isStaffExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 flex-shrink-0" />
                          <div className="min-w-0" onClick={(e) => { e.stopPropagation(); setSelectedEntity({ type: 'staff', data: staff }); }}>
                            <span className="font-bold text-xs text-slate-900 group-hover:text-blue-700 underline-offset-2 hover:underline">{staff.full_name}</span>
                            <span className="text-[10px] font-mono text-slate-500 ml-2">({staff.staff_id})</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEntity({ type: 'staff', data: staff });
                            }}
                            className="flex items-center gap-1 text-[11px] font-semibold bg-white border border-blue-300 text-blue-700 hover:bg-blue-600 hover:text-white px-2.5 py-1 rounded-lg shadow-2xs transition"
                          >
                            <Eye size={13} />
                            Details
                          </button>
                          <span className="text-[11px] bg-blue-200 text-blue-800 font-bold px-2 py-0.5 rounded-full">
                            {staff.colleges?.length || 0} Colleges Assigned
                          </span>
                        </div>
                      </div>

                      {/* LEVEL 2: COLLEGES */}
                      {isStaffExpanded && (
                        <div className="ml-6 pl-4 border-l-2 border-blue-200 space-y-3">
                          {staff.colleges?.map((college) => {
                            const collegeKey = `college_${college.id}`;
                            const isCollegeExpanded = expandedNodes[collegeKey];

                            return (
                              <div key={college.id} className="space-y-2">
                                <div
                                  className="flex items-center justify-between p-2.5 bg-emerald-50/80 border border-emerald-200 rounded-xl cursor-pointer hover:bg-emerald-100/60 transition group"
                                  onClick={() => toggleNode(collegeKey)}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleNode(collegeKey);
                                      }}
                                      className="p-1 text-emerald-700 hover:bg-emerald-200 rounded-md transition"
                                    >
                                      {isCollegeExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                    </button>
                                    <Building2 size={16} className="text-emerald-700 flex-shrink-0" />
                                    <div className="min-w-0" onClick={(e) => { e.stopPropagation(); setSelectedEntity({ type: 'college', data: college }); }}>
                                      <span className="font-bold text-xs text-slate-900 group-hover:text-emerald-700 underline-offset-2 hover:underline">{college.college_name}</span>
                                      <span className="text-[10px] font-mono text-slate-500 ml-2">({college.college_id})</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedEntity({ type: 'college', data: college });
                                      }}
                                      className="flex items-center gap-1 text-[11px] font-semibold bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-600 hover:text-white px-2.5 py-1 rounded-lg shadow-2xs transition"
                                    >
                                      <Eye size={13} />
                                      Details
                                    </button>
                                    <span className="text-[10px] bg-emerald-200 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                                      {college.trainers?.length || 0} Trainers
                                    </span>
                                  </div>
                                </div>

                                {/* LEVEL 3: TRAINERS */}
                                {isCollegeExpanded && (
                                  <div className="ml-6 pl-4 border-l-2 border-emerald-200 space-y-2">
                                    {college.trainers?.map((trainer) => {
                                      const trainerKey = `trainer_${trainer.id}`;
                                      const isTrainerExpanded = expandedNodes[trainerKey];

                                      return (
                                        <div key={trainer.id} className="space-y-2">
                                          <div
                                            className="flex items-center justify-between p-2 bg-amber-50/80 border border-amber-200 rounded-lg cursor-pointer hover:bg-amber-100/60 transition group"
                                            onClick={() => toggleNode(trainerKey)}
                                          >
                                            <div className="flex items-center gap-3 min-w-0">
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  toggleNode(trainerKey);
                                                }}
                                                className="p-1 text-amber-700 hover:bg-amber-200 rounded-md transition"
                                              >
                                                {isTrainerExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                              </button>
                                              <UserCheck size={14} className="text-amber-700 flex-shrink-0" />
                                              <div className="min-w-0" onClick={(e) => { e.stopPropagation(); setSelectedEntity({ type: 'trainer', data: trainer }); }}>
                                                <span className="font-semibold text-xs text-slate-800 group-hover:text-amber-800 underline-offset-2 hover:underline">{trainer.full_name}</span>
                                                <span className="text-[10px] font-mono text-slate-500 ml-2">({trainer.trainer_id})</span>
                                              </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setSelectedEntity({ type: 'trainer', data: trainer });
                                                }}
                                                className="flex items-center gap-1 text-[10px] font-semibold bg-white border border-amber-300 text-amber-800 hover:bg-amber-600 hover:text-white px-2 py-0.5 rounded-md shadow-2xs transition"
                                              >
                                                <Eye size={12} />
                                                Details
                                              </button>
                                              <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                                                {trainer.students?.length || 0} Students
                                              </span>
                                            </div>
                                          </div>

                                          {/* LEVEL 4: STUDENTS */}
                                          {isTrainerExpanded && (
                                            <div className="ml-6 pl-4 border-l-2 border-amber-200 space-y-1.5">
                                              {trainer.students?.map((student) => (
                                                <div
                                                  key={student.id}
                                                  onClick={() => setSelectedEntity({ type: 'student', data: student })}
                                                  className="flex items-center justify-between p-2 bg-white border border-slate-200 rounded-lg hover:border-indigo-400 hover:bg-indigo-50/30 cursor-pointer shadow-2xs text-xs transition group"
                                                >
                                                  <div className="flex items-center gap-2 min-w-0">
                                                    <GraduationCap size={14} className="text-indigo-600 flex-shrink-0" />
                                                    <span className="font-medium text-slate-800 group-hover:text-indigo-700">{student.full_name}</span>
                                                    <span className="text-[10px] font-mono text-slate-400">({student.student_id})</span>
                                                  </div>
                                                  <div className="flex items-center gap-2">
                                                    <button
                                                      type="button"
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedEntity({ type: 'student', data: student });
                                                      }}
                                                      className="flex items-center gap-1 text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100 px-2 py-0.5 rounded-md transition"
                                                    >
                                                      <Eye size={12} />
                                                      View
                                                    </button>
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                      student.placement_status === 'placed' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                                                    }`}>
                                                      {student.placement_status}
                                                    </span>
                                                    {student.placed_company && (
                                                      <span className="text-[11px] font-bold text-emerald-700">
                                                        @{student.placed_company} ({student.placed_package})
                                                      </span>
                                                    )}
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Drill-down Rich Entity Details Modal */}
      {selectedEntity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className={`p-4 border-b flex items-center justify-between text-white ${
              selectedEntity.type === 'staff' ? 'bg-gradient-to-r from-blue-700 to-indigo-800' :
              selectedEntity.type === 'college' ? 'bg-gradient-to-r from-emerald-700 to-teal-800' :
              selectedEntity.type === 'trainer' ? 'bg-gradient-to-r from-amber-600 to-orange-700' :
              'bg-gradient-to-r from-indigo-700 to-purple-800'
            }`}>
              <div className="flex items-center gap-3">
                {selectedEntity.type === 'staff' && <Shield size={22} className="text-blue-200" />}
                {selectedEntity.type === 'college' && <Building2 size={22} className="text-emerald-200" />}
                {selectedEntity.type === 'trainer' && <UserCheck size={22} className="text-amber-200" />}
                {selectedEntity.type === 'student' && <GraduationCap size={22} className="text-indigo-200" />}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-80 block">
                    {selectedEntity.type === 'staff' ? 'Staff Sub-Admin Profile' :
                     selectedEntity.type === 'college' ? 'College Institution Details' :
                     selectedEntity.type === 'trainer' ? 'Trainer / Mentor Profile' : 'Student Candidate Profile'}
                  </span>
                  <h3 className="font-bold text-base leading-snug">
                    {selectedEntity.data.full_name || selectedEntity.data.college_name}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedEntity(null)}
                className="p-1 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition font-bold"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700 font-sans">
              
              {/* STAFF DETAILS */}
              {selectedEntity.type === 'staff' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Staff ID</span>
                      <span className="font-mono font-bold text-blue-700 text-xs">{selectedEntity.data.staff_id}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Account Status</span>
                      <span className="inline-block mt-0.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold uppercase text-[10px]">
                        {selectedEntity.data.status || 'Active'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Department</span>
                      <span className="font-semibold text-slate-800">{selectedEntity.data.department || 'Placement Cell'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Designation</span>
                      <span className="font-semibold text-slate-800">{selectedEntity.data.designation || 'Staff Admin'}</span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-3">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <Mail size={14} className="text-blue-600" /> Contact Information
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-slate-600">
                      <p><strong>Email:</strong> {selectedEntity.data.email}</p>
                      <p><strong>Mobile:</strong> {selectedEntity.data.mobile || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Associated Colleges */}
                  <div className="border-t pt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        <Building2 size={14} className="text-emerald-600" /> Assigned Colleges ({selectedEntity.data.colleges?.length || 0})
                      </h4>
                    </div>
                    {selectedEntity.data.colleges?.length > 0 ? (
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {selectedEntity.data.colleges.map(col => (
                          <div
                            key={col.id}
                            onClick={() => setSelectedEntity({ type: 'college', data: col })}
                            className="p-2.5 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between hover:bg-emerald-100/70 cursor-pointer transition"
                          >
                            <div>
                              <p className="font-bold text-slate-800">{col.college_name}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{col.college_id} • {col.city || 'N/A'}</p>
                            </div>
                            <span className="text-[10px] bg-emerald-200 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                              {col.trainers?.length || 0} Trainers
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 italic">No colleges assigned yet.</p>
                    )}
                  </div>
                </div>
              )}

              {/* COLLEGE DETAILS */}
              {selectedEntity.type === 'college' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">College ID & Code</span>
                      <span className="font-mono font-bold text-emerald-700 text-xs">{selectedEntity.data.college_id} ({selectedEntity.data.college_code || 'N/A'})</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">KYC Status</span>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                        selectedEntity.data.kyc_status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {selectedEntity.data.kyc_status || 'Verified'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">City / Location</span>
                      <span className="font-semibold text-slate-800">{selectedEntity.data.city || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Account Status</span>
                      <span className="font-semibold text-slate-800 uppercase">{selectedEntity.data.status || 'Active'}</span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-3">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <Mail size={14} className="text-emerald-600" /> College Contact Details
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-slate-600">
                      <p><strong>Email:</strong> {selectedEntity.data.email || 'N/A'}</p>
                      <p><strong>Contact Phone:</strong> {selectedEntity.data.contact_number || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Associated Trainers */}
                  <div className="border-t pt-3 space-y-2">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <UserCheck size={14} className="text-amber-600" /> Trainers ({selectedEntity.data.trainers?.length || 0})
                    </h4>
                    {selectedEntity.data.trainers?.length > 0 ? (
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {selectedEntity.data.trainers.map(trn => (
                          <div
                            key={trn.id}
                            onClick={() => setSelectedEntity({ type: 'trainer', data: trn })}
                            className="p-2.5 bg-amber-50/60 border border-amber-200 rounded-lg flex items-center justify-between hover:bg-amber-100/70 cursor-pointer transition"
                          >
                            <div>
                              <p className="font-bold text-slate-800">{trn.full_name}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{trn.trainer_id} • {trn.specialization || 'General'}</p>
                            </div>
                            <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                              {trn.students?.length || 0} Students
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 italic">No trainers registered under this college.</p>
                    )}
                  </div>
                </div>
              )}

              {/* TRAINER DETAILS */}
              {selectedEntity.type === 'trainer' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Trainer ID</span>
                      <span className="font-mono font-bold text-amber-700 text-xs">{selectedEntity.data.trainer_id}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Status</span>
                      <span className="inline-block mt-0.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold uppercase text-[10px]">
                        {selectedEntity.data.status || 'Active'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Qualification</span>
                      <span className="font-semibold text-slate-800">{selectedEntity.data.qualification || 'Master Trainer'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Specialization</span>
                      <span className="font-semibold text-slate-800">{selectedEntity.data.specialization || 'Full Stack'}</span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-3">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <Mail size={14} className="text-amber-600" /> Contact Info
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-slate-600">
                      <p><strong>Email:</strong> {selectedEntity.data.email}</p>
                      <p><strong>Mobile:</strong> {selectedEntity.data.mobile || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Account Login Password */}
                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 flex items-center justify-between">
                    <div>
                      <span className="text-amber-800 block text-[10px] font-bold uppercase flex items-center gap-1">
                        <Key size={12} className="text-amber-600" /> Account Login Password
                      </span>
                      <span className="font-mono font-bold text-amber-950 text-xs">
                        {selectedEntity.data.plain_password || 'trainer123'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedEntity.data.plain_password || 'trainer123');
                        alert("Trainer password copied to clipboard!");
                      }}
                      className="p-1.5 bg-white hover:bg-amber-100 text-amber-800 rounded-lg border border-amber-300 transition cursor-pointer"
                      title="Copy Password"
                    >
                      <Copy size={13} />
                    </button>
                  </div>

                  {/* Associated Students */}
                  <div className="border-t pt-3 space-y-2">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <GraduationCap size={14} className="text-indigo-600" /> Assigned Students ({selectedEntity.data.students?.length || 0})
                    </h4>
                    {selectedEntity.data.students?.length > 0 ? (
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {selectedEntity.data.students.map(stu => (
                          <div
                            key={stu.id}
                            onClick={() => setSelectedEntity({ type: 'student', data: stu })}
                            className="p-2 bg-indigo-50/50 border border-indigo-200 rounded-lg flex items-center justify-between hover:bg-indigo-100/60 cursor-pointer transition"
                          >
                            <div>
                              <p className="font-bold text-slate-800">{stu.full_name}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{stu.student_id} • CGPA: {stu.cgpa || 'N/A'}</p>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              stu.placement_status === 'placed' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {stu.placement_status}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 italic">No students assigned to this trainer.</p>
                    )}
                  </div>
                </div>
              )}

              {/* STUDENT DETAILS */}
              {selectedEntity.type === 'student' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Student ID</span>
                      <span className="font-mono font-bold text-indigo-700 text-xs">{selectedEntity.data.student_id}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Placement Status</span>
                      <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                        selectedEntity.data.placement_status === 'placed' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {selectedEntity.data.placement_status}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Department / Branch</span>
                      <span className="font-semibold text-slate-800">{selectedEntity.data.department || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Degree / Course</span>
                      <span className="font-semibold text-slate-800">{selectedEntity.data.degree || 'B.Tech'}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">CGPA Score</span>
                      <span className="font-mono font-bold text-slate-900 text-sm">{selectedEntity.data.cgpa || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">KYC Verification</span>
                      <span className="font-semibold text-emerald-600 uppercase text-xs">{selectedEntity.data.kyc_status || 'Verified'}</span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-3">
                    <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <Mail size={14} className="text-indigo-600" /> Contact Info
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-slate-600">
                      <p><strong>Email:</strong> {selectedEntity.data.email}</p>
                      <p><strong>Mobile:</strong> {selectedEntity.data.mobile || 'N/A'}</p>
                    </div>
                  </div>

                  {selectedEntity.data.placed_company && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                      <h4 className="font-bold text-emerald-900 text-xs flex items-center gap-1">
                        <Briefcase size={14} /> Placement Details
                      </h4>
                      <p className="text-xs text-emerald-800">
                        Placed at <strong>{selectedEntity.data.placed_company}</strong> with package of <strong>{selectedEntity.data.placed_package}</strong>
                      </p>
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t flex justify-end">
              <button
                onClick={() => setSelectedEntity(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs rounded-xl shadow-xs transition"
              >
                Close Details
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

