import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import API from '../services/api';

/**
 * Generates a PDF profile document for a trainer object using jsPDF.
 */
export const generateTrainerPDF = (tr) => {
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
  doc.text('TRAINER PROFESSIONAL PROFILE DIRECTORY', 14, 13);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Trainer ID: ${tr.trainer_id || 'N/A'} | Date: ${new Date().toLocaleDateString()}`, 14, 21);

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

  // 1. Personal & Account Credentials
  drawSectionHeader('1. Personal & Account Credentials');
  drawFieldRow('Full Name:', tr.full_name, 'Trainer ID:', tr.trainer_id);
  drawFieldRow('Email Address:', tr.email, 'Mobile Number:', tr.mobile || tr.phone);
  drawFieldRow('Account Password:', tr.plain_password || tr.password || 'trainer123', 'Gender / DOB:', `${tr.gender || 'N/A'} / ${tr.dob || 'N/A'}`);
  drawFieldRow('Assigned College:', tr.college_name, 'Staff Coordinator:', tr.staff_name);
  drawFieldRow('Residential Address:', tr.address || 'N/A');
  y += 4;

  // 2. Qualifications & Specialization
  drawSectionHeader('2. Qualifications & Experience');
  drawFieldRow('Qualification:', tr.qualification, 'Specialization:', tr.specialization);
  drawFieldRow('Total Experience:', tr.experience ? `${tr.experience} Year(s)` : 'N/A', 'Joining Date:', tr.joining_date || 'N/A');
  drawFieldRow('Technical Skills:', tr.skills || 'React, Node, SQL');
  y += 4;

  // 3. Assigned Students Performance Metrics
  drawSectionHeader('3. Assigned Students Metrics');
  const totalStu = tr.total_students || tr.students_count || 0;
  const placedStu = tr.placed_students || 0;
  const pendingKyc = tr.pending_kyc || 0;
  const placeRate = totalStu > 0 ? Math.round((placedStu / totalStu) * 100) : 0;
  drawFieldRow('Total Students:', `${totalStu} Student(s)`, 'Placed Students:', `${placedStu} Placed`);
  drawFieldRow('Placement Rate:', `${placeRate}% Success`, 'Pending KYC Students:', `${pendingKyc} Pending`);
  y += 4;

  // 4. Bank & Verification Details
  drawSectionHeader('4. Bank Account & KYC Status');
  drawFieldRow('Bank Account No:', tr.bank_account_no || tr.account_number || 'N/A', 'Bank IFSC Code:', tr.bank_ifsc || tr.ifsc_code || 'N/A');
  drawFieldRow('KYC Verification Status:', (tr.kyc_status || 'pending').toUpperCase());

  // Footer Line
  y = 280;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, pageWidth - 14, y);
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Confidential Trainer Record - Generated from Student Placement Management System', 14, y + 4);

  return doc;
};

/**
 * Downloads single or multiple selected trainers as a ZIP archive.
 * Inside the ZIP, each trainer gets a folder named after their full name & trainer ID.
 * Inside each trainer folder: PDF details report + uploaded KYC documents/photos/images.
 */
export const downloadSelectedTrainersPackage = async (selectedTrainers, onProgress) => {
  if (!selectedTrainers || selectedTrainers.length === 0) return;

  const zip = new JSZip();

  for (let i = 0; i < selectedTrainers.length; i++) {
    const trSummary = selectedTrainers[i];
    if (onProgress) onProgress(i + 1, selectedTrainers.length, trSummary.full_name);

    let trFull = trSummary;
    try {
      const res = await API.get(`/trainers/index.php?id=${trSummary.id}`);
      if (res.data && res.data.success && res.data.data) {
        trFull = res.data.data;
      }
    } catch (e) {
      console.warn(`Could not fetch deep details for trainer ${trSummary.full_name}`, e);
    }

    // Sanitize folder name: e.g. "Raj_TRN-00004"
    const safeName = (trFull.full_name || 'Trainer')
      .replace(/[^a-zA-Z0-9_\- ]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    const folderName = `${safeName}_${trFull.trainer_id || trFull.id}`;
    const trainerFolder = zip.folder(folderName);

    // 1. Generate PDF details report
    const pdfDoc = generateTrainerPDF(trFull);
    const pdfArrayBuffer = pdfDoc.output('arraybuffer');
    trainerFolder.file(`${safeName}_Profile_Details.pdf`, pdfArrayBuffer);

    // 2. Fetch & include attached KYC documents / images if available
    const kycDocs = trFull.kyc_documents || [];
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
            trainerFolder.file(`KYC_${docSafeName}.${ext}`, blob);
          }
        } catch (err) {
          console.warn(`Failed to fetch trainer document ${docItem.file_path}`, err);
        }
      }
    }

    // Direct document fields check
    const docFields = [
      { key: 'aadhar_front_doc', name: 'Aadhar_Front' },
      { key: 'aadhar_back_doc', name: 'Aadhar_Back' },
      { key: 'pan_doc', name: 'PAN_Card' },
      { key: 'passport_photo', name: 'Passport_Photo' },
      { key: 'qualification_doc', name: 'Qualification_Degree' },
      { key: 'experience_cert_doc', name: 'Experience_Certificate' },
      { key: 'resume_doc', name: 'Trainer_Resume' },
      { key: 'additional_cert_doc', name: 'Additional_Certificate' }
    ];

    for (const df of docFields) {
      const filePath = trFull[df.key];
      if (filePath && typeof filePath === 'string' && filePath.trim() !== '') {
        try {
          const fileRes = await fetch(filePath);
          if (fileRes.ok) {
            const blob = await fileRes.blob();
            const ext = filePath.split('.').pop() || 'png';
            trainerFolder.file(`Proof_${df.name}.${ext}`, blob);
          }
        } catch (err) {
          console.warn(`Failed to fetch document field ${df.key}`, err);
        }
      }
    }
  }

  // Generate & trigger download
  const content = await zip.generateAsync({ type: 'blob' });
  const downloadUrl = URL.createObjectURL(content);

  const a = document.createElement('a');
  a.href = downloadUrl;
  if (selectedTrainers.length === 1) {
    const singleName = (selectedTrainers[0].full_name || 'Trainer').replace(/[^a-zA-Z0-9_\- ]/g, '').trim().replace(/\s+/g, '_');
    a.download = `${singleName}_${selectedTrainers[0].trainer_id || 'Details'}.zip`;
  } else {
    a.download = `Selected_Trainers_Details_${new Date().toISOString().slice(0, 10)}.zip`;
  }
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
};
