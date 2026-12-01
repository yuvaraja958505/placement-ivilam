import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import API from '../../services/api';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet, Upload, Download, CheckCircle2, AlertTriangle, XCircle,
  RefreshCw, GraduationCap, UserCheck, Building2, HelpCircle, ArrowRight,
  Info, Filter, Check, FileText
} from 'lucide-react';

export const ImportExcelPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('students'); // 'students' | 'trainers'
  const [meta, setMeta] = useState({
    colleges: [],
    trainers: [],
    staff: [],
    existing_emails: {},
    existing_mobiles: {}
  });
  const [loadingMeta, setLoadingMeta] = useState(true);

  // Default selection fallbacks
  const [selectedCollegeId, setSelectedCollegeId] = useState('');
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  // Uploaded file state
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [parsedData, setParsedData] = useState([]);
  const [validationFilter, setValidationFilter] = useState('all'); // 'all' | 'valid' | 'duplicate' | 'error'

  // Processing state
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch metadata on mount
  useEffect(() => {
    fetchMeta();
  }, []);

  const fetchMeta = async () => {
    try {
      setLoadingMeta(true);
      const res = await API.get('/admin/import_meta.php');
      if (res.data.success) {
        const data = res.data.data;
        setMeta(data);
        if (data.colleges && data.colleges.length > 0) {
          setSelectedCollegeId(data.colleges[0].id.toString());
        }
        if (data.trainers && data.trainers.length > 0) {
          setSelectedTrainerId(data.trainers[0].id.toString());
        }
      }
    } catch (err) {
      console.error('Failed to load import metadata:', err);
      setErrorMessage('Failed to load system metadata. Please refresh page.');
    } finally {
      setLoadingMeta(false);
    }
  };

  // Switch Tab Handler
  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    resetUploadState();
  };

  const resetUploadState = () => {
    setFileName('');
    setFileSize(0);
    setParsedData([]);
    setImportResult(null);
    setErrorMessage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Download Template Handler
  const downloadTemplate = () => {
    if (activeTab === 'students') {
      const studentHeaders = [
        {
          'Full Name *': 'Aravind Swamy',
          'Email *': 'aravind.student@example.com',
          'Mobile *': '9876543210',
          'Alt Mobile': '9876543211',
          'Aadhaar Card Number': '789456123014',
          'Address': '123 Anna Salai, Guindy',
          'Password': 'student123',
          'College Code/Name': meta.colleges[0]?.college_code || 'COL-00001',
          'Trainer Code/Name': meta.trainers[0]?.trainer_id || 'TRN-00001',
          'Gender': 'Male',
          'DOB (YYYY-MM-DD)': '2002-05-15',
          'Blood Group': 'O+',
          'City': 'Chennai',
          'State': 'Tamil Nadu',
          'Pincode': '600032',
          'Department': 'Computer Science Engineering',
          'Course': 'B.E.',
          'Degree': 'Undergraduate',
          'Specialization': 'Artificial Intelligence',
          'Register Number': 'REG2024001',
          'Admission Number': 'ADM2024001',
          'Academic Year': '2024-2025',
          'Year of Study': '4th Year',
          'Semester': '8th Semester',
          'CGPA': '8.75',
          'Percentage': '87.50',
          'SSLC Percentage': '92.00',
          'HSC Percentage': '89.50',
          'Backlogs': '0',
          'Technical Skills': 'React, Node.js, Python, SQL',
          'Soft Skills': 'Communication, Problem Solving',
          'Languages': 'English, Tamil',
          'Tools': 'VS Code, Git, Docker',
          'Certifications': 'AWS Cloud Practitioner',
          'Projects': 'Placement Portal System',
          'Internships': 'Software Intern at Tech Corp (3 months)',
          'Preferred Job Role': 'Full Stack Developer',
          'Preferred Location': 'Chennai, Bengaluru',
          'Expected Salary': '600000'
        },
        {
          'Full Name *': 'Priya Sundaram',
          'Email *': 'priya.sundaram@example.com',
          'Mobile *': '9876543222',
          'Alt Mobile': '9876543223',
          'Aadhaar Card Number': '456789012345',
          'Address': '45 Gandhi Road',
          'Password': 'student123',
          'College Code/Name': meta.colleges[0]?.college_name || 'Oxford Engineering College',
          'Trainer Code/Name': meta.trainers[0]?.full_name || 'Prof. Ramesh Kumar',
          'Gender': 'Female',
          'DOB (YYYY-MM-DD)': '2003-01-20',
          'Blood Group': 'B+',
          'City': 'Coimbatore',
          'State': 'Tamil Nadu',
          'Pincode': '641001',
          'Department': 'Information Technology',
          'Course': 'B.Tech',
          'Degree': 'Undergraduate',
          'Specialization': 'Data Science',
          'Register Number': 'REG2024002',
          'Admission Number': 'ADM2024002',
          'Academic Year': '2024-2025',
          'Year of Study': '3rd Year',
          'Semester': '6th Semester',
          'CGPA': '9.10',
          'Percentage': '91.00',
          'SSLC Percentage': '95.00',
          'HSC Percentage': '93.00',
          'Backlogs': '0',
          'Technical Skills': 'Python, Machine Learning, SQL',
          'Soft Skills': 'Leadership, Analytical Skills',
          'Languages': 'English, Tamil, Hindi',
          'Tools': 'Jupyter, Git',
          'Certifications': 'Google Data Analytics',
          'Projects': 'AI Resume Screening Tool',
          'Internships': 'Data Analyst Intern at Analytics Pro',
          'Preferred Job Role': 'Data Engineer',
          'Preferred Location': 'Bengaluru, Hyderabad',
          'Expected Salary': '750000'
        }
      ];

      const ws = XLSX.utils.json_to_sheet(studentHeaders);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Student_Import_Template');
      XLSX.writeFile(wb, 'Student_Import_Template.xlsx');
    } else {
      const trainerHeaders = [
        {
          'Full Name *': 'Dr. Rajesh Kannan',
          'Email *': 'rajesh.kannan@example.com',
          'Mobile *': '9840123456',
          'Password': 'trainer123',
          'College Code/Name': meta.colleges[0]?.college_code || 'COL-00001',
          'Gender': 'Male',
          'DOB (YYYY-MM-DD)': '1985-08-12',
          'Address': '12 Anna Nagar, Chennai',
          'Qualification': 'Ph.D in Computer Science',
          'Specialization': 'Cloud Computing & Cyber Security',
          'Experience': '10 Years',
          'Joining Date (YYYY-MM-DD)': '2022-06-01',
          'Skills': 'AWS, DevOps, Kubernetes, Python, Security',
          'Certifications': 'AWS Solutions Architect, CISSP'
        },
        {
          'Full Name *': 'Meenakshi Sundari',
          'Email *': 'meenakshi.s@example.com',
          'Mobile *': '9840987654',
          'Password': 'trainer123',
          'College Code/Name': meta.colleges[0]?.college_name || 'Oxford Engineering College',
          'Gender': 'Female',
          'DOB (YYYY-MM-DD)': '1990-03-25',
          'Address': '88 DB Road, R.S. Puram, Coimbatore',
          'Qualification': 'M.E. Software Engineering',
          'Specialization': 'Full Stack Web Development',
          'Experience': '6 Years',
          'Joining Date (YYYY-MM-DD)': '2023-01-15',
          'Skills': 'React, Next.js, Node.js, TypeScript, PostgreSQL',
          'Certifications': 'Meta Certified Frontend Developer'
        }
      ];

      const ws = XLSX.utils.json_to_sheet(trainerHeaders);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Trainer_Import_Template');
      XLSX.writeFile(wb, 'Trainer_Import_Template.xlsx');
    }
  };

  // Helper to normalize keys from Excel header names
  const normalizeKey = (rawKey) => {
    let key = rawKey.toString().trim().toLowerCase();
    key = key.replace(/\*/g, '').trim(); // Remove asterisk

    if (key.includes('full name') || key === 'name' || key === 'student name' || key === 'candidate name') return 'full_name';
    if (key.includes('first name')) return 'first_name';
    if (key.includes('last name')) return 'last_name';
    if (key.includes('email')) return 'email';
    // Alternate Mobile must be matched BEFORE general mobile/phone/contact
    if (
      key.includes('alt mobile') ||
      key.includes('alternate mobile') ||
      key.includes('alt_mobile') ||
      key.includes('alt phone') ||
      key.includes('alternate phone') ||
      key.includes('alt contact') ||
      key.includes('alternate contact') ||
      key.includes('secondary mobile') ||
      key.includes('secondary phone') ||
      key.includes('alternate') ||
      key.startsWith('alt')
    ) return 'alt_mobile';

    // Primary Mobile
    if (key.includes('mobile') || key.includes('phone') || key.includes('contact')) return 'mobile';

    // Aadhaar / UIDAI Card Number
    if (
      key.includes('aadhar') ||
      key.includes('aadhaar') ||
      key.includes('uidai') ||
      key.includes('adhar')
    ) return 'aadhar_number';

    if (key.includes('password')) return 'password';
    if (key.includes('college')) return 'college_id';
    if (key.includes('trainer')) return 'trainer_id';
    if (key.includes('gender')) return 'gender';
    if (key.includes('dob') || key.includes('date of birth') || key.includes('birth')) return 'dob';
    if (key.includes('blood')) return 'blood_group';
    if (key.includes('address') || key === 'addr') return 'address';
    if (key.includes('city')) return 'city';
    if (key.includes('state')) return 'state';
    if (key.includes('pincode') || key.includes('zip')) return 'pincode';
    if (key.includes('department') || key.includes('dept')) return 'department';
    if (key.includes('course')) return 'course';
    if (key.includes('degree')) return 'degree';
    if (key.includes('specialization') || key.includes('branch')) return 'specialization';
    if (key.includes('register') || key.includes('reg no')) return 'register_number';
    if (key.includes('admission') || key.includes('adm no')) return 'admission_number';
    if (key.includes('academic year') || key.includes('batch')) return 'academic_year';
    if (key.includes('year of study') || key.includes('year')) return 'year_of_study';
    if (key.includes('semester') || key.includes('sem')) return 'semester';
    if (key.includes('cgpa')) return 'cgpa';
    if (key.includes('percentage') && !key.includes('sslc') && !key.includes('hsc')) return 'percentage';
    if (key.includes('sslc')) return 'sslc_percentage';
    if (key.includes('hsc') || key.includes('12th')) return 'hsc_percentage';
    if (key.includes('backlog')) return 'backlogs';
    if (key.includes('technical skill') || key.includes('tech skill')) return 'technical_skills';
    if (key.includes('soft skill')) return 'soft_skills';
    if (key.includes('language')) return 'languages';
    if (key.includes('tool')) return 'tools';
    if (key.includes('certificat')) return 'certifications';
    if (key.includes('project')) return 'projects';
    if (key.includes('intern')) return 'internships';
    if (key.includes('job role') || key.includes('role')) return 'preferred_job_role';
    if (key.includes('location')) return 'preferred_location';
    if (key.includes('salary') || key.includes('ctc')) return 'expected_salary';
    if (key.includes('qualification')) return 'qualification';
    if (key.includes('experience')) return 'experience';
    if (key.includes('joining')) return 'joining_date';
    if (key.includes('skills')) return 'skills';

    return key.replace(/[^a-z0-9_]/g, '_');
  };

  // Handle File Upload
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize(file.size);
    setErrorMessage('');
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!json || json.length === 0) {
          setErrorMessage('The uploaded Excel file appears to be empty.');
          setParsedData([]);
          return;
        }

        // Validate and format rows
        const emailSeenInFile = new Set();
        const mobileSeenInFile = new Set();

        const formattedRows = json.map((rawRow, idx) => {
          const rowNum = idx + 1;
          const cleanRow = {};
          
          Object.keys(rawRow).forEach(k => {
            const normKey = normalizeKey(k);
            let val = rawRow[k];
            if (val instanceof Date) {
              val = val.toISOString().split('T')[0];
            } else if (typeof val === 'number') {
              val = val.toString();
            } else if (typeof val === 'string') {
              val = val.trim();
            }
            cleanRow[normKey] = val;
          });

          // Ensure full_name
          let fullName = cleanRow.full_name || '';
          if (!fullName && (cleanRow.first_name || cleanRow.last_name)) {
            fullName = `${cleanRow.first_name || ''} ${cleanRow.last_name || ''}`.trim();
          }

          const email = (cleanRow.email || '').toLowerCase().trim();
          let mobile = (cleanRow.mobile || '').toString().trim();
          let altMobile = (cleanRow.alt_mobile || '').toString().trim();
          const address = (cleanRow.address || '').toString().trim();
          let aadharNumber = (cleanRow.aadhar_number || '').toString().trim();

          // If primary mobile is empty but alt mobile is provided, use alt mobile as primary
          if (!mobile && altMobile) {
            mobile = altMobile;
            altMobile = '';
          }

          // Status & Issue classification
          let status = 'valid'; // 'valid' | 'duplicate' | 'error'
          let issues = [];

          if (!fullName) issues.push('Missing Full Name');
          if (!email) issues.push('Missing Email');
          if (!mobile) issues.push('Missing Mobile Number');

          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            issues.push('Invalid Email Format');
          }

          // Clean Aadhaar representation
          const cleanAadhar = aadharNumber.replace(/[\s\-]/g, '');
          if (cleanAadhar && !/^\d{12}$/.test(cleanAadhar)) {
            issues.push('Aadhaar should be 12 digits');
          }

          // Duplicate in file check
          if (email) {
            if (emailSeenInFile.has(email)) {
              issues.push('Duplicate Email in File');
              status = 'duplicate';
            } else {
              emailSeenInFile.add(email);
            }
          }

          if (mobile) {
            if (mobileSeenInFile.has(mobile)) {
              issues.push('Duplicate Mobile in File');
              status = 'duplicate';
            } else {
              mobileSeenInFile.add(mobile);
            }
          }

          // Duplicate in system check
          if (email && meta.existing_emails[email]) {
            const exInfo = meta.existing_emails[email];
            issues.push(`Already registered in DB (${exInfo.unique_id} - ${exInfo.role})`);
            if (status !== 'error') status = 'duplicate';
          }

          if (issues.some(i => i.includes('Missing') || i.includes('Invalid Email Format'))) {
            status = 'error';
          }

          return {
            rowNum,
            cleanRow: {
              ...cleanRow,
              full_name: fullName,
              email,
              mobile,
              alt_mobile: altMobile,
              address,
              aadhar_number: cleanAadhar || aadharNumber
            },
            status,
            issues
          };
        });

        setParsedData(formattedRows);
      } catch (err) {
        console.error('File parsing error:', err);
        setErrorMessage('Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.');
        setParsedData([]);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // Run Bulk Import API Call
  const handleExecuteImport = async () => {
    if (parsedData.length === 0) return;

    const validRowsToSubmit = parsedData
      .filter(item => {
        if (skipDuplicates) {
          return item.status === 'valid';
        }
        return item.status !== 'error';
      })
      .map(item => item.cleanRow);

    if (validRowsToSubmit.length === 0) {
      setErrorMessage('No valid records available to import.');
      return;
    }

    try {
      setIsImporting(true);
      setErrorMessage('');

      const endpoint = activeTab === 'students' ? '/admin/import_students.php' : '/admin/import_trainers.php';
      const payload = {
        records: validRowsToSubmit,
        default_college_id: selectedCollegeId,
        default_trainer_id: selectedTrainerId,
        skip_duplicates: skipDuplicates
      };

      const response = await API.post(endpoint, payload);

      if (response.data.success) {
        setImportResult(response.data.data);
        fetchMeta(); // Refresh system existing emails list
      } else {
        setErrorMessage(response.data.message || 'Import failed');
      }
    } catch (err) {
      console.error('Import execution error:', err);
      setErrorMessage(err.response?.data?.message || 'Server error occurred during import.');
    } finally {
      setIsImporting(false);
    }
  };

  // Filtered rows for data table
  const filteredData = parsedData.filter(item => {
    if (validationFilter === 'valid') return item.status === 'valid';
    if (validationFilter === 'duplicate') return item.status === 'duplicate';
    if (validationFilter === 'error') return item.status === 'error';
    return true;
  });

  // Summary counts
  const totalCount = parsedData.length;
  const validCount = parsedData.filter(d => d.status === 'valid').length;
  const duplicateCount = parsedData.filter(d => d.status === 'duplicate').length;
  const errorCount = parsedData.filter(d => d.status === 'error').length;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-4 -bottom-10 opacity-10 pointer-events-none">
          <FileSpreadsheet size={220} />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-blue-500/20 backdrop-blur-md px-3 py-1 rounded-full text-blue-200 text-xs font-semibold mb-2 border border-blue-400/30">
              <FileSpreadsheet size={14} />
              <span>Bulk Data Ingestion Engine</span>
            </div>
            <h1 className="text-xl md:text-3xl font-black tracking-tight">
              Excel Import Center
            </h1>
            <p className="text-blue-100/80 text-xs md:text-sm mt-1 max-w-2xl leading-relaxed">
              Seamlessly register student cohorts and trainer rosters in bulk using standardized Excel spreadsheets with automated validation and duplicate prevention.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
            <button
              onClick={downloadTemplate}
              className="w-full md:w-auto justify-center flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-bold px-4 py-2.5 rounded-xl text-xs shadow-lg transition-all duration-200 transform active:scale-95 cursor-pointer"
            >
              <Download size={16} />
              <span>Download {activeTab === 'students' ? 'Student' : 'Trainer'} Template</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-200 pb-2">
        <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => handleTabSwitch('students')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'students'
                ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap size={16} className={activeTab === 'students' ? 'text-blue-600' : 'text-slate-400'} />
            <span>Student Import</span>
          </button>

          <button
            onClick={() => handleTabSwitch('trainers')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'trainers'
                ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck size={16} className={activeTab === 'trainers' ? 'text-blue-600' : 'text-slate-400'} />
            <span>Trainer Import</span>
          </button>
        </div>

        {/* Action button if file parsed */}
        {parsedData.length > 0 && !importResult && (
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              onClick={resetUploadState}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition border border-slate-200 cursor-pointer"
            >
              Clear Upload
            </button>
            <button
              onClick={handleExecuteImport}
              disabled={isImporting || (validCount === 0 && (!skipDuplicates || duplicateCount === 0))}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              {isImporting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Processing Import...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Import {validCount} Valid Records</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-xs font-medium flex items-start gap-3 shadow-xs">
          <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">Import Error:</span> {errorMessage}
          </div>
        </div>
      )}

      {/* SUCCESS CONFIRMATION MODAL / BANNER */}
      {importResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-black shadow-md shrink-0">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Import Process Completed Successfully!
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  The uploaded Excel data has been validated and committed to the database.
                </p>
              </div>
            </div>

            <button
              onClick={resetUploadState}
              className="text-xs font-semibold text-emerald-700 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition"
            >
              Import Another File
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-white border border-emerald-200 rounded-xl p-3 text-center">
              <span className="text-2xl font-black text-emerald-600">{importResult.imported_count}</span>
              <p className="text-[11px] font-bold text-slate-500 uppercase mt-0.5">Successfully Registered</p>
            </div>
            <div className="bg-white border border-amber-200 rounded-xl p-3 text-center">
              <span className="text-2xl font-black text-amber-600">{importResult.skipped_count}</span>
              <p className="text-[11px] font-bold text-slate-500 uppercase mt-0.5">Duplicates Skipped</p>
            </div>
            <div className="bg-white border border-rose-200 rounded-xl p-3 text-center">
              <span className="text-2xl font-black text-rose-600">{importResult.failed_count}</span>
              <p className="text-[11px] font-bold text-slate-500 uppercase mt-0.5">Failed Records</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
              <span className="text-2xl font-black text-slate-700">{importResult.total_processed}</span>
              <p className="text-[11px] font-bold text-slate-500 uppercase mt-0.5">Total Processed</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-emerald-200/60">
            <button
              onClick={() => navigate(activeTab === 'students' ? '/admin/students' : '/admin/trainers')}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition shadow-xs cursor-pointer"
            >
              <span>View {activeTab === 'students' ? 'Students' : 'Trainers'} Roster</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* FILE UPLOAD & CONFIGURATION CARD (If no parsed file yet) */}
      {parsedData.length === 0 && !importResult && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Step 1: Default Hierarchy Controls */}
          <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-200">
                <Building2 size={18} className="text-blue-600" />
                <span>Step 1: Default Hierarchy Controls</span>
              </h2>

              <p className="text-xs text-slate-500 leading-relaxed">
                If any record in your Excel file does not specify a college or trainer code, the system will automatically assign them to the fallbacks below.
              </p>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target College / Vendor
                  </label>
                  <select
                    value={selectedCollegeId}
                    onChange={(e) => setSelectedCollegeId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {meta.colleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.college_name} ({c.college_code || c.college_id})
                      </option>
                    ))}
                  </select>
                </div>

                {activeTab === 'students' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Assigned Trainer
                    </label>
                    <select
                      value={selectedTrainerId}
                      onChange={(e) => setSelectedTrainerId(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      {meta.trainers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} ({t.trainer_id})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <span className="text-xs font-semibold text-slate-700">
                      Auto-skip existing registered emails/mobiles
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Upload Completed Spreadsheet */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Upload size={18} className="text-blue-600" />
                  <span>Step 2: Upload Completed Spreadsheet</span>
                </h2>
                <span className="text-[11px] text-slate-400 font-semibold">Supports .xlsx, .xls, .csv</span>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-blue-200 hover:border-blue-500 bg-blue-50/40 hover:bg-blue-50 rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 group"
              >
                <div className="w-14 h-14 bg-white rounded-2xl shadow-sm text-blue-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <FileSpreadsheet size={28} />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Click to select Excel file or drag & drop here
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Upload completed {activeTab === 'students' ? 'Student' : 'Trainer'} template file
                </p>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />
              </div>
            </div>

            {/* Template Download Prompt */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-500">
                <Info size={16} className="text-blue-500" />
                <span>Don't have the template yet?</span>
              </div>
              <button
                onClick={downloadTemplate}
                className="text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Download size={14} />
                <span>Download Sample Sheet</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PARSED DATA PREVIEW & VALIDATION DASHBOARD */}
      {parsedData.length > 0 && !importResult && (
        <div className="space-y-4">
          {/* Summary Badges & Filter Tabs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div
              onClick={() => setValidationFilter('all')}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                validationFilter === 'all'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider opacity-80">Total Parsed</span>
                <FileText size={18} />
              </div>
              <p className="text-2xl font-black mt-2">{totalCount}</p>
            </div>

            <div
              onClick={() => setValidationFilter('valid')}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                validationFilter === 'valid'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider opacity-80">Ready to Import</span>
                <CheckCircle2 size={18} className={validationFilter === 'valid' ? 'text-white' : 'text-emerald-500'} />
              </div>
              <p className="text-2xl font-black mt-2">{validCount}</p>
            </div>

            <div
              onClick={() => setValidationFilter('duplicate')}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                validationFilter === 'duplicate'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider opacity-80">Duplicates / Warnings</span>
                <AlertTriangle size={18} className={validationFilter === 'duplicate' ? 'text-white' : 'text-amber-500'} />
              </div>
              <p className="text-2xl font-black mt-2">{duplicateCount}</p>
            </div>

            <div
              onClick={() => setValidationFilter('error')}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                validationFilter === 'error'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider opacity-80">Invalid / Errors</span>
                <XCircle size={18} className={validationFilter === 'error' ? 'text-white' : 'text-rose-500'} />
              </div>
              <p className="text-2xl font-black mt-2">{errorCount}</p>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-bold text-slate-700">Filter View:</span>
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setValidationFilter('all')}
                  className={`px-3 py-1 rounded-md font-bold text-[11px] transition ${validationFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                >
                  All ({totalCount})
                </button>
                <button
                  onClick={() => setValidationFilter('valid')}
                  className={`px-3 py-1 rounded-md font-bold text-[11px] transition ${validationFilter === 'valid' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-500'}`}
                >
                  Valid ({validCount})
                </button>
                <button
                  onClick={() => setValidationFilter('duplicate')}
                  className={`px-3 py-1 rounded-md font-bold text-[11px] transition ${validationFilter === 'duplicate' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-500'}`}
                >
                  Duplicates ({duplicateCount})
                </button>
                <button
                  onClick={() => setValidationFilter('error')}
                  className={`px-3 py-1 rounded-md font-bold text-[11px] transition ${validationFilter === 'error' ? 'bg-rose-500 text-white shadow-xs' : 'text-slate-500'}`}
                >
                  Errors ({errorCount})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span className="text-slate-700">Skip Duplicates During Import</span>
              </label>

              <button
                onClick={handleExecuteImport}
                disabled={isImporting || (validCount === 0 && (!skipDuplicates || duplicateCount === 0))}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                {isImporting ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={16} />}
                <span>Import ({validCount}) Records</span>
              </button>
            </div>
          </div>

          {/* Interactive Data Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[500px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 sticky top-0 z-10 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3.5 text-center w-12">#</th>
                    <th className="p-3.5">Full Name</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Mobile</th>
                    {activeTab === 'students' ? (
                      <>
                        <th className="p-3.5">Alt Mobile</th>
                        <th className="p-3.5">Aadhaar No</th>
                        <th className="p-3.5">Address</th>
                        <th className="p-3.5">Department / Course</th>
                        <th className="p-3.5">Target College/Trainer</th>
                      </>
                    ) : (
                      <>
                        <th className="p-3.5">Specialization / Qualification</th>
                        <th className="p-3.5">Target College</th>
                      </>
                    )}
                    <th className="p-3.5">Validation Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredData.map((item) => {
                    const row = item.cleanRow;
                    return (
                      <tr
                        key={item.rowNum}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          item.status === 'error'
                            ? 'bg-rose-50/30'
                            : item.status === 'duplicate'
                            ? 'bg-amber-50/30'
                            : ''
                        }`}
                      >
                        <td className="p-3.5 text-center font-bold text-slate-400">
                          {item.rowNum}
                        </td>
                        <td className="p-3.5 font-bold text-slate-900">
                          {row.full_name || <span className="text-rose-500 italic">Missing</span>}
                        </td>
                        <td className="p-3.5 font-mono text-slate-600">
                          {row.email || <span className="text-rose-500 italic">Missing</span>}
                        </td>
                        <td className="p-3.5 font-mono text-slate-600">
                          {row.mobile || <span className="text-rose-500 italic">Missing</span>}
                        </td>
                        {activeTab === 'students' ? (
                          <>
                            <td className="p-3.5 font-mono text-slate-600">
                              {row.alt_mobile || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-3.5 font-mono text-slate-600">
                              {row.aadhar_number || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-3.5 text-slate-600 max-w-[150px] truncate" title={row.address || ''}>
                              {row.address || <span className="text-slate-400">-</span>}
                            </td>
                            <td className="p-3.5">
                              {row.department || row.course || '-'}
                            </td>
                            <td className="p-3.5 text-slate-500 text-[11px]">
                              {row.college_id || row.trainer_id ? (
                                <span>{row.college_id || 'Default'} / {row.trainer_id || 'Default'}</span>
                              ) : (
                                <span className="italic text-slate-400">System Default</span>
                              )}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="p-3.5">
                              {row.specialization || row.qualification || '-'}
                            </td>
                            <td className="p-3.5 text-slate-500 text-[11px]">
                              {row.college_id || <span className="italic text-slate-400">System Default</span>}
                            </td>
                          </>
                        )}
                        <td className="p-3.5">
                          {item.status === 'valid' && (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold">
                              <CheckCircle2 size={12} /> Valid
                            </span>
                          )}

                          {item.status === 'duplicate' && (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full text-[11px] font-bold">
                                <AlertTriangle size={12} /> Duplicate Warning
                              </span>
                              <p className="text-[10px] text-amber-600 leading-tight">
                                {item.issues.join(', ')}
                              </p>
                            </div>
                          )}

                          {item.status === 'error' && (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-full text-[11px] font-bold">
                                <XCircle size={12} /> Error
                              </span>
                              <p className="text-[10px] text-rose-600 leading-tight">
                                {item.issues.join(', ')}
                              </p>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImportExcelPage;
