/**
 * Utility functions and templates for WhatsApp messaging across the Placement Portal.
 */

export const cleanPhoneNumber = (phone) => {
  if (!phone) return '';
  // Remove all non-digits
  let digits = String(phone).replace(/\D/g, '');
  // If 10 digits (standard Indian mobile), prepend 91
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits;
};

export const getWhatsAppLink = (phone, message = '') => {
  const cleaned = cleanPhoneNumber(phone);
  const encoded = encodeURIComponent(message);
  if (!cleaned) {
    return `https://api.whatsapp.com/send?text=${encoded}`;
  }
  return `https://wa.me/${cleaned}?text=${encoded}`;
};

export const openWhatsApp = (phone, message = '') => {
  const url = getWhatsAppLink(phone, message);
  window.open(url, '_blank', 'noopener,noreferrer');
};

export const WhatsAppTemplates = {
  placementDriveAlert: (student, drive) => 
`Hello ${student?.full_name || 'Student'},
Exciting Placement Update! A new campus placement drive is now open for applications:

🏢 Company: ${drive?.company_name || 'Top Recruiter'}
💼 Role: ${drive?.job_role || 'Software Engineer'}
💰 Package: ${drive?.salary_ctc || 'Competitive CTC'}
📍 Location: ${drive?.job_location || 'Pan India'}

Login to your placement portal now to apply:
${window.location.origin}/student/placements

Best regards,
Placement Cell`,

  kycReminder: (student) => 
`Hello ${student?.full_name || 'Student'},
This is a gentle reminder from the Placement Administration. Your profile KYC documents are currently pending verification.

Student ID: ${student?.student_id || student?.unique_id || 'N/A'}
Action: Please login and upload your identity proofs and academic marksheets to ensure eligibility for upcoming campus recruitment drives:
${window.location.origin}/student/kyc

Placement Department`,

  trainingBatchUpdate: (student) => 
`Dear ${student?.full_name || 'Student'},
Your placement readiness and practical skill development batch session has been scheduled.

Student ID: ${student?.student_id || student?.unique_id || 'N/A'}
Trainer: ${student?.trainer_name || 'Assigned Instructor'}
Location / Mode: ${student?.training_location || 'Campus Tech Lab'}

Please be present on time with your training material.

Best regards,
Training Coordination Cell`,

  portalCredentials: (student) => 
`Hello ${student?.full_name || 'Student'},
Welcome to the Student Placement Management Portal! Here are your account details:

👤 Student ID: ${student?.student_id || student?.unique_id || 'N/A'}
📧 Registered Email: ${student?.email || 'N/A'}
🔐 Default Password: ${student?.plain_password || 'student123'}
🔗 Portal Login Link: ${window.location.origin}/login

Please login and update your password and student profile.

Placement Support Team`,

  studentQueryToTrainer: (student, recipientName = 'Trainer / Coordinator') => 
`Hello ${recipientName},
I am ${student?.full_name || 'a student'} (ID: ${student?.student_id || student?.unique_id || 'N/A'}), enrolled in the placement training program from ${student?.college_name || 'College'}.

I have a query regarding: `,

  inviteRegistration: (role, inviteUrl) => 
`Hello,
You are invited to register on the Student Placement Management System as ${role.toUpperCase()}.

Please click the secure registration link below to complete your onboarding:
${inviteUrl}

Placement Administration Team`
};
