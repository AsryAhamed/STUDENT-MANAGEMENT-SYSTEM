import React, { useState, useEffect } from 'react';
import { Calendar, TrendingUp, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import { studentService } from '../../services/studentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, getStatusColor, getAttendancePercentage } from '../../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const ViewAttendance = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (user) {
      fetchStudentData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (student) {
      fetchAttendance();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student, selectedMonth, selectedYear]);

  const fetchStudentData = async () => {
    const { data, error } = await studentService.getStudentByUserId(user.id);
    if (!error && data) {
      setStudent(data);
    }
  };

  const fetchAttendance = async () => {
    setLoading(true);
    
    // Get attendance for selected month
    const startDate = new Date(selectedYear, selectedMonth, 1).toISOString().split('T')[0];
    const endDate = new Date(selectedYear, selectedMonth + 1, 0).toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('attendance')
      .select('*, classes(name, section)')
      .eq('student_id', student.id)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });

    if (!error && data) {
      setAttendance(data);
      
      // Calculate stats
      const total = data.length;
      const present = data.filter(a => a.status === 'PRESENT').length;
      const absent = data.filter(a => a.status === 'ABSENT').length;
      const late = data.filter(a => a.status === 'LATE').length;
      const excused = data.filter(a => a.status === 'EXCUSED').length;
      
      setStats({
        total,
        present,
        absent,
        late,
        excused,
        percentage: getAttendancePercentage(data),
      });
    }
    
    setLoading(false);
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  if (loading && !attendance.length) {
    return <LoadingSpinner fullScreen />;
  }

  const chartData = stats ? [
    { name: 'Present', value: stats.present, fill: '#10b981' },
    { name: 'Absent', value: stats.absent, fill: '#ef4444' },
    { name: 'Late', value: stats.late, fill: '#f59e0b' },
    { name: 'Excused', value: stats.excused, fill: '#3b82f6' },
  ] : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">My Attendance</h1>
        <p className="text-slate-600 mt-1">Track your attendance record</p>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Month
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="input-field"
            >
              {months.map((month, index) => (
                <option key={index} value={index}>
                  {month}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Year
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="input-field"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="card">
              <p className="text-sm text-slate-600 mb-1">Total Classes</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-600 mb-1">Present</p>
              <p className="text-2xl font-bold text-green-600">{stats.present}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-600 mb-1">Absent</p>
              <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-600 mb-1">Late</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.late}</p>
            </div>
            <div className="card">
              <p className="text-sm text-slate-600 mb-1">Attendance %</p>
              <p className="text-2xl font-bold text-primary-600">{stats.percentage}%</p>
            </div>
          </div>

          {/* Chart */}
          <div className="card">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Attendance Distribution - {months[selectedMonth]} {selectedYear}
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* Attendance Records */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Attendance Records</h2>
        
        {attendance.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="table-auto">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-header">Date</th>
                  <th className="table-header">Class</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Remarks</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {attendance.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50">
                    <td className="table-cell font-medium">
                      {formatDate(record.date)}
                    </td>
                    <td className="table-cell">
                      {record.classes?.name} - {record.classes?.section}
                    </td>
                    <td className="table-cell">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="table-cell text-slate-600">
                      {record.remarks || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-slate-500 py-8">
            No attendance records for {months[selectedMonth]} {selectedYear}
          </p>
        )}
      </div>
    </div>
  );
};

export default ViewAttendance;