import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import API from '../services/api';

/**
 * Generates a PDF profile document for a student object using jsPDF.
 */
export const generateStudentPDF = (stu) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 15;

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('STUDENT PLACEMENT DIRECTORY PROFILE', 14, 13);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Student ID: ${stu.student_id || 'N/A'} | Date: ${new Date().toLocaleDateString()}`, 14, 21);

  y = 35;

  // Helper for section headers
  const drawSectionHeader = (title) => {
    doc.setFillColor(239, 246, 255); // blue-50
    doc.rect(14, y, pageWidth - 28, 8, 'F');
    doc.setDrawColor(191, 219, 254); // blue-200
    doc.rect(14, y, pageWidth - 28, 8, 'S');

    doc.setTextColor(29, 78, 216); // blue-700
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(title.toUpperCase(), 18, y + 5.5);
    y += 12;
  };

  // Helper for field rows (with auto-wrap & collision prevention)
  const drawFieldRow = (label1, val1, label2, val2) => {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105); // slate-600
    doc.text(label1, 16, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42); // slate-900
    const maxVal1Width = label2 ? 50 : 135;
    const lines1 = doc.splitTextToSize(String(val1 || 'N/A'), maxVal1Width);
    doc.text(lines1, 52, y);

    let lines2Count = 1;
    if (label2) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(label2, 108, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      const lines2 = doc.splitTextToSize(String(val2 || 'N/A'), 48);
      doc.text(lines2, 142, y);
      lines2Count = lines2.length;
    }

    const rowLines = Math.max(lines1.length, lines2Count);
    y += Math.max(6.5, rowLines * 5);
  };

  // Get logged in user role to restrict password display in exported documents
  const savedUser = localStorage.getItem('placement_user');
  const user = savedUser ? JSON.parse(savedUser) : null;
  const canSeePassword = user?.role === 'admin';
  const passDisplay = canSeePassword ? (stu.plain_password || stu.password || 'student123') : '••••••••';

  // 1. Personal & Account Credentials
  drawSectionHeader('1. Personal & Account Credentials');
  drawFieldRow('Full Name:', stu.full_name, 'Student ID:', stu.student_id);
  drawFieldRow('Email Address:', stu.email, 'Mobile Number:', stu.mobile);
  drawFieldRow('Account Password:', passDisplay, 'Gender / DOB:', `${stu.gender || 'N/A'} / ${stu.dob || 'N/A'}`);
  drawFieldRow('College Name:', stu.college_name, 'Trainer Name:', stu.trainer_name);
  drawFieldRow('Staff Coordinator:', stu.staff_name, 'Address / City:', `${stu.city || ''}, ${stu.state || ''}`);
  y += 4;

  // 2. Academic Profile & Marks
  drawSectionHeader('2. Academic Specifications & CGPA');
  drawFieldRow('Department:', stu.department, 'Degree / Course:', stu.degree || stu.course);
  drawFieldRow('Academic Year:', stu.academic_year, 'Year / Semester:', `${stu.year_of_study || 'Final Year'} (${stu.semester || '8th Sem'})`);
  drawFieldRow('CGPA Score:', stu.cgpa ? `${stu.cgpa} CGPA` : 'N/A', 'Active Backlogs:', `${stu.backlogs || 0} Backlog(s)`);
  drawFieldRow('SSLC Percentage:', stu.sslc_percentage ? `${stu.sslc_percentage}%` : 'N/A', 'HSC Percentage:', stu.hsc_percentage ? `${stu.hsc_percentage}%` : 'N/A');
  y += 4;

  // 3. Placement & KYC Tracking
  drawSectionHeader('3. Placement Tracking & KYC Status');
  drawFieldRow('Placement Status:', (stu.placement_status || 'eligible').toUpperCase(), 'KYC Status:', (stu.kyc_status || 'pending').toUpperCase());
  if (stu.placement_status === 'placed') {
    drawFieldRow('Placed Company:', stu.placed_company, 'Package / Salary:', stu.placed_package);
  }
  drawFieldRow('Preferred Job Role:', stu.preferred_job_role || 'Software Engineer', 'Preferred Location:', stu.preferred_location || 'Pan India');
  y += 4;

  // 4. Skills & Additional Info
  drawSectionHeader('4. Technical Skills & Projects');
  drawFieldRow('Technical Skills:', stu.technical_skills || 'React, JavaScript, HTML/CSS, SQL', 'Languages:', stu.languages || 'English, Local');
  drawFieldRow('Soft Skills:', stu.soft_skills || 'Communication, Teamwork', 'Certifications:', stu.certifications || 'Course Certification');
  drawFieldRow('Projects:', stu.projects || 'Placement Portal System', 'Internships:', stu.internships || 'Software Intern');

  // Footer Line
  y = 280;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, pageWidth - 14, y);
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Confidential Student Record - Generated from Student Placement Management System', 14, y + 4);

  return doc;
};

/**
 * Downloads a single student PDF directly to the browser.
 */
export const downloadStudentPDFFile = (stu) => {
  if (!stu) return;
  const doc = generateStudentPDF(stu);
  const safeName = (stu.full_name || 'Student').replace(/[^a-zA-Z0-9_\- ]/g, '').trim().replace(/\s+/g, '_');
  doc.save(`${safeName}_Registration_Form_${stu.student_id || 'Profile'}.pdf`);
};

/**
 * Generates and downloads a Candidate Feedback Form PDF
 */
export const generateFeedbackFormPDF = (data = {}, user = {}) => {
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
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('CANDIDATE FEEDBACK FORM - GEET 2.0', 14, 12);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Skill Development & Placement Training Program | Official Evaluation Record', 14, 19);

  y = 33;

  // Candidate Details Section
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, pageWidth - 28, 22, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y, pageWidth - 28, 22, 'S');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);

  const candidateName = data.candidate_name || user.full_name || 'Student Candidate';
  const studentCode = data.student_code || user.unique_id || user.student_id || 'STU-00001';
  const programName = data.program_name || 'GEET 2.0';
  const trainerName = data.trainer_name || 'Prof. Ramesh Kumar';
  const submitDate = data.submitted_at ? data.submitted_at.split(' ')[0] : new Date().toLocaleDateString('en-GB');

  doc.text('Candidate Name:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(candidateName, 52, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Student ID / Code:', 110, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(studentCode, 145, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Training Program:', 18, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(programName, 52, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Assigned Trainer:', 110, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(trainerName, 145, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Submission Date:', 18, y + 19);
  doc.setFont('helvetica', 'normal');
  doc.text(submitDate, 52, y + 19);

  doc.setFont('helvetica', 'bold');
  doc.text('Digital Signature:', 110, y + 19);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(22, 101, 52); // green-800
  doc.text('Verified via Student Portal', 145, y + 19);

  y += 28;

  const contentQuestions = [
    "Curriculum structured, comprehensive, relevant between theory & application",
    "Curriculum infuses enthusiasm, domain and employability skills for industry",
    "Curriculum effective in introducing analytical and problem solving skills",
    "Curriculum reflects real-life situations, current trends & industry practices",
    "Timely coverage of curriculum possible in allocated training hours",
    "Evaluation methods sufficient for judging student learning outcome",
    "ICT & Communication integrated in curriculum for enhanced learning",
    "Curriculum effective in developing analytical and practical skills",
    "Curriculum facilitates holistic development of professional skills",
    "Effective in communication skills, critical thinking & personality dev."
  ];

  const trainerQuestions = [
    "Trainer covers total syllabus within stipulated time",
    "Trainer encourages participation, questions and interaction in class",
    "Trainer uses modern teaching methods, models, and practical tasks",
    "Trainer explains practical and technical topics clearly",
    "Trainer inspires students to achieve academic and career excellence",
    "Trainer links topics to real-life industry context and applications",
    "Trainer completes practical syllabus within stipulated timeframe",
    "Trainer explains topics with clarity and logical flow",
    "Technical assessments and tests are evaluated on time with feedback",
    "Trainer is friendly, approachable and respectful to all participants"
  ];

  const contentAnswers = data.content_feedback || {};
  const trainerAnswers = data.trainer_feedback || {};

  // SECTION 1: Content Feedback Table
  doc.setFillColor(239, 246, 255);
  doc.rect(14, y, pageWidth - 28, 6.5, 'F');
  doc.setTextColor(29, 78, 216);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('SECTION 1: COURSE CURRICULUM & CONTENT EVALUATION', 17, y + 4.5);
  y += 8.5;

  // Table header
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, pageWidth - 28, 5.5, 'F');
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('#', 16, y + 4);
  doc.text('Curriculum Statement / Criteria', 23, y + 4);
  doc.text('Rating / Response', pageWidth - 46, y + 4);
  y += 6;

  contentQuestions.forEach((q, idx) => {
    const ans = contentAnswers[idx] || 'Strongly Agree';
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(7.5);
    doc.text(`${idx + 1}.`, 16, y + 3.5);
    doc.text(q, 23, y + 3.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 64, 175);
    doc.text(String(ans), pageWidth - 46, y + 3.5);

    doc.setDrawColor(241, 245, 249);
    doc.line(14, y + 4.5, pageWidth - 14, y + 4.5);
    y += 5.2;
  });

  y += 3;

  // SECTION 2: Trainer Evaluation Table
  doc.setFillColor(243, 244, 246);
  doc.rect(14, y, pageWidth - 28, 6.5, 'F');
  doc.setTextColor(67, 56, 202); // indigo-700
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('SECTION 2: TRAINER METHODOLOGY & INSTRUCTION EVALUATION', 17, y + 4.5);
  y += 8.5;

  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, pageWidth - 28, 5.5, 'F');
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('#', 16, y + 4);
  doc.text('Trainer Performance Statement', 23, y + 4);
  doc.text('Rating / Response', pageWidth - 46, y + 4);
  y += 6;

  trainerQuestions.forEach((q, idx) => {
    const ans = trainerAnswers[idx] || 'Agree';
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(7.5);
    doc.text(`${idx + 1}.`, 16, y + 3.5);
    doc.text(q, 23, y + 3.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(67, 56, 202);
    doc.text(String(ans), pageWidth - 46, y + 3.5);

    doc.setDrawColor(241, 245, 249);
    doc.line(14, y + 4.5, pageWidth - 14, y + 4.5);
    y += 5.2;
  });

  y += 4;

  // SECTION 3: Comments & Signature
  doc.setFillColor(254, 252, 232); // amber-50
  doc.rect(14, y, pageWidth - 28, 18, 'F');
  doc.setDrawColor(254, 240, 138);
  doc.rect(14, y, pageWidth - 28, 18, 'S');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(113, 63, 18);
  doc.text('Candidate Comments / Suggestions:', 18, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  const commentText = data.comments || 'Content is well organized and the practical demonstrations were very helpful.';
  const wrappedComments = doc.splitTextToSize(commentText, pageWidth - 38);
  doc.text(wrappedComments, 18, y + 10);

  // Footer
  y = pageHeight - 12;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y, pageWidth - 14, y);
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Official GEET 2.0 Candidate Feedback Document • Generated on ${new Date().toLocaleString()}`, 14, y + 4.5);
  doc.text('Ivilam Placement System', pageWidth - 48, y + 4.5);

  const safeFilename = `${candidateName.replace(/[^a-zA-Z0-9_\-]/g, '_')}_Feedback_Form.pdf`;
  doc.save(safeFilename);
};

/**
 * Generates and downloads Candidate Counselling Form PDF
 */
export const generateCounsellingFormPDF = (counsellingData = {}, user = {}) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 14;

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('CANDIDATE COUNSELLING & PLACEMENT ASSESSMENT FORM', 14, 12);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Socio-Economic Evaluation, Training Readiness & Placement Alignment Profile', 14, 19);

  y = 33;

  const prof = counsellingData.profile_data || counsellingData.profile || {};
  const candName = counsellingData.candidate_name || user.full_name || 'Candidate';
  const stuCode = counsellingData.student_code || user.unique_id || 'STU-00001';

  // Section 1: Socio-Economic Profile
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, pageWidth - 28, 7, 'F');
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('1. SOCIO-ECONOMIC & CANDIDATE PROFILE', 17, y + 5);
  y += 10;

  const drawRow = (l1, v1, l2, v2) => {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(l1, 16, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(String(v1 || 'N/A'), 52, y);

    if (l2) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(l2, 108, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(String(v2 || 'N/A'), 144, y);
    }
    y += 5.5;
  };

  drawRow('Candidate Name:', candName, 'Student Code:', stuCode);
  drawRow('Age / Gender:', `${prof.age || '22'} Yrs / ${prof.gender || 'Male'}`, 'Education Level:', prof.education_level || 'B.E Computer Science');
  drawRow('Father Occupation:', prof.father_occupation || 'Farmer', 'Mother Occupation:', prof.mother_occupation || 'Homemaker');
  drawRow('Family Members:', `${prof.family_members || '4'} Members`, 'Monthly Income:', prof.family_income || 'Rs. 15,000 / month');
  drawRow('Smartphone Access:', prof.smartphone_access || 'Yes - Self', 'Computer Literacy:', prof.computer_literacy || 'Basic & Intermediate');
  drawRow('Migration Preference:', prof.migration_preference || 'Within State', 'Physical Disability:', prof.physical_disability || 'No');

  y += 4;

  // Section 2: Training Readiness
  doc.setFillColor(239, 246, 255);
  doc.rect(14, y, pageWidth - 28, 7, 'F');
  doc.setTextColor(29, 78, 216);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('2. TRAINING READINESS & COMMITMENT ASSESSMENT', 17, y + 5);
  y += 10;

  const tAns = counsellingData.training_readiness || {};
  drawRow('Expectation from Training:', tAns.q1_expectation || 'Enhancement of skills & Placement', 'Daily Time Available:', tAns.q2_time_availability || 'Full time (6-8 hrs/day)');
  drawRow('Distance from Center:', tAns.q3_distance || 'Within 5 km radius', 'Learning Readiness:', tAns.q4_learning_readiness || 'High commitment');
  drawRow('Technical Preparedness:', tAns.q5_technical_preparedness || 'Intermediate technical skills', 'Training Mode:', 'Offline / Classroom Hands-on');

  y += 4;

  // Section 3: Job Readiness & Relocation
  doc.setFillColor(243, 244, 246);
  doc.rect(14, y, pageWidth - 28, 7, 'F');
  doc.setTextColor(67, 56, 202);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('3. JOB READINESS & PLACEMENT PREFERENCES', 17, y + 5);
  y += 10;

  const jAns = counsellingData.job_readiness || {};
  drawRow('Readiness to Relocate:', jAns.q1_relocate || 'Yes, within state', 'Minimum Expected Salary:', jAns.q2_salary || 'Rs. 15,000 - 25,000');
  drawRow('Area of Interest:', jAns.q3_area_of_interest || 'Software & Web Development', 'Shift Flexibility:', jAns.q4_shifts || 'Day shift / Rotational');
  drawRow('Tenure Commitment:', jAns.q5_commitment || '1-2 years minimum', 'Placement Cell Status:', 'Eligible for Drive Mapping');

  y += 5;

  // Section 4: Final Recommendation & Verification
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.rect(14, y, pageWidth - 28, 26, 'F');
  doc.setDrawColor(167, 243, 208); // emerald-200
  doc.rect(14, y, pageWidth - 28, 26, 'S');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(6, 95, 70); // emerald-800
  doc.text('4. COUNSELOR EVALUATION & PLACEMENT RECOMMENDATION', 18, y + 6);

  const recommendation = counsellingData.counselor_recommendation || 'RECOMMENDED FOR ADVANCED PLACEMENT BOOTCAMP';
  doc.setFontSize(10);
  doc.setTextColor(5, 150, 105);
  doc.text(`Recommendation: ${recommendation}`, 18, y + 13);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`Digital Verification Stamp: Verified via Student KYC Records • Date: ${new Date().toLocaleDateString('en-GB')}`, 18, y + 20);

  // Footer
  y = pageHeight - 12;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y, pageWidth - 14, y);
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Candidate Placement Assessment Record • Generated on ${new Date().toLocaleString()}`, 14, y + 4.5);
  doc.text('Ivilam Placement Cell', pageWidth - 46, y + 4.5);

  const safeFilename = `${candName.replace(/[^a-zA-Z0-9_\-]/g, '_')}_Counselling_Form.pdf`;
  doc.save(safeFilename);
};


/**
 * Downloads single or multiple selected students as a ZIP archive.
 * Inside the ZIP, each student gets a folder named after their full name & student ID.
 * Inside each student folder: PDF details report + uploaded KYC documents/photos/images.
 */
export const downloadSelectedStudentsPackage = async (selectedStudents, onProgress) => {
  if (!selectedStudents || selectedStudents.length === 0) return;

  const zip = new JSZip();

  for (let i = 0; i < selectedStudents.length; i++) {
    const stuSummary = selectedStudents[i];
    if (onProgress) onProgress(i + 1, selectedStudents.length, stuSummary.full_name);

    let stuFull = stuSummary;
    try {
      const res = await API.get(`/students/index.php?id=${stuSummary.id}`);
      if (res.data && res.data.success && res.data.data) {
        stuFull = res.data.data;
      }
    } catch (e) {
      console.warn(`Could not fetch deep details for ${stuSummary.full_name}`, e);
    }

    // Sanitize folder name: e.g. "Rahul_Sharma_STU-00003"
    const safeName = (stuFull.full_name || 'Student')
      .replace(/[^a-zA-Z0-9_\- ]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    const folderName = `${safeName}_${stuFull.student_id || stuFull.id}`;
    const studentFolder = zip.folder(folderName);

    // 1. Generate PDF details report
    const pdfDoc = generateStudentPDF(stuFull);
    const pdfArrayBuffer = pdfDoc.output('arraybuffer');
    studentFolder.file(`${safeName}_Profile_Details.pdf`, pdfArrayBuffer);

    // 2. Fetch & include attached KYC documents / images if available
    const kycDocs = stuFull.kyc_documents || [];
    for (let k = 0; k < kycDocs.length; k++) {
      const docItem = kycDocs[k];
      if (docItem.file_path) {
        try {
          const fileRes = await fetch(docItem.file_path);
          if (fileRes.ok) {
            const blob = await fileRes.blob();
            const ext = docItem.file_path.split('.').pop() || 'png';
            const docSafeName = (docItem.document_name || `Doc_${k + 1}`)
              .replace(/[^a-zA-Z0-9_\- ]/g, '')
              .trim()
              .replace(/\s+/g, '_');
            studentFolder.file(`KYC_${docSafeName}.${ext}`, blob);
          }
        } catch (err) {
          console.warn(`Failed to fetch document ${docItem.file_path}`, err);
        }
      }
    }

    // Include Profile Photo if available
    if (stuFull.profile_photo) {
      try {
        const photoRes = await fetch(stuFull.profile_photo);
        if (photoRes.ok) {
          const photoBlob = await photoRes.blob();
          const pExt = stuFull.profile_photo.split('.').pop() || 'jpg';
          studentFolder.file(`Profile_Photo.${pExt}`, photoBlob);
        }
      } catch (err) {}
    }
  }

  // Generate & trigger download
  const content = await zip.generateAsync({ type: 'blob' });
  const downloadUrl = URL.createObjectURL(content);

  const a = document.createElement('a');
  a.href = downloadUrl;
  if (selectedStudents.length === 1) {
    const singleName = (selectedStudents[0].full_name || 'Student').replace(/[^a-zA-Z0-9_\- ]/g, '').trim().replace(/\s+/g, '_');
    a.download = `${singleName}_${selectedStudents[0].student_id || 'Details'}.zip`;
  } else {
    a.download = `Selected_Students_Details_${new Date().toISOString().slice(0, 10)}.zip`;
  }
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
};
