import { format, parseISO } from 'date-fns';

export const formatDate = (date) => {
  if (!date) return '';
  try {
    const parsedDate = typeof date === 'string' ? parseISO(date) : date;
    return format(parsedDate, 'MMM dd, yyyy');
  // eslint-disable-next-line no-unused-vars
  } catch (error) {
    return '';
  }
};

export const formatDateTime = (date) => {
  if (!date) return '';
  try {
    const parsedDate = typeof date === 'string' ? parseISO(date) : date;
    return format(parsedDate, 'MMM dd, yyyy HH:mm');
  // eslint-disable-next-line no-unused-vars
  } catch (error) {
    return '';
  }
};

export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export const calculatePercentage = (obtained, total) => {
  if (!total || total === 0) return 0;
  return ((obtained / total) * 100).toFixed(2);
};

export const getAttendancePercentage = (attendanceRecords) => {
  if (!attendanceRecords || attendanceRecords.length === 0) return 0;
  const presentCount = attendanceRecords.filter(
    (record) => record.status === 'PRESENT' || record.status === 'LATE'
  ).length;
  return ((presentCount / attendanceRecords.length) * 100).toFixed(2);
};

export const getGrade = (percentage) => {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
};

export const getStatusColor = (status) => {
  const colors = {
    ACTIVE: 'text-green-600 bg-green-50',
    INACTIVE: 'text-red-600 bg-red-50',
    GRADUATED: 'text-blue-600 bg-blue-50',
    ON_LEAVE: 'text-yellow-600 bg-yellow-50',
    PRESENT: 'text-green-600 bg-green-50',
    ABSENT: 'text-red-600 bg-red-50',
    LATE: 'text-yellow-600 bg-yellow-50',
    EXCUSED: 'text-blue-600 bg-blue-50',
    PAID: 'text-green-600 bg-green-50',
    PENDING: 'text-yellow-600 bg-yellow-50',
    PARTIAL: 'text-orange-600 bg-orange-50',
    OVERDUE: 'text-red-600 bg-red-50',
  };
  return colors[status] || 'text-slate-600 bg-slate-50';
};

export const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const generateAdmissionNo = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `STU${year}${random}`;
};

export const generateEmployeeId = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `EMP${year}${random}`;
};

export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validatePhone = (phone) => {
  const re = /^[0-9]{10}$/;
  return re.test(phone.replace(/\D/g, ''));
};