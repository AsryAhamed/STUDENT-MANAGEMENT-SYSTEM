import React, { useState, useEffect } from 'react';
import { Calendar, Award, DollarSign, FileText, TrendingUp } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import { studentService } from '../../services/studentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatCurrency, getAttendancePercentage, calculatePercentage, getGrade } from '../../utils/helpers';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentMarks, setRecentMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      // Get student profile
      const { data: studentData, error: studentError } = await studentService.getStudentByUserId(user.id);
      if (studentError) throw studentError;
      setStudent(studentData);

      if (!studentData) {
        setLoading(false);
        return;
      }

      // Get attendance records
      // eslint-disable-next-line no-unused-vars
      const { data: attendance, error: attendanceError } = await supabase
        .from('attendance')
        .select('status, date')
        .eq('student_id', studentData.id)
        .order('date', { ascending: false })
        .limit(30);

      // Get marks
      const { data: marks, error: marksError } = await supabase
        .from('marks')
        .select('*')
        .eq('student_id', studentData.id)
        .order('exam_date', { ascending: false })
        .limit(5);

      if (!marksError && marks) {
        setRecentMarks(marks);
      }

      // Get fees
      // eslint-disable-next-line no-unused-vars
      const { data: fees, error: feesError } = await supabase
        .from('fees')
        .select('amount, paid_amount, status')
        .eq('student_id', studentData.id);

      const attendancePercentage = attendance ? getAttendancePercentage(attendance) : 0;
      const presentCount = attendance?.filter(a => a.status === 'PRESENT').length || 0;
      const absentCount = attendance?.filter(a => a.status === 'ABSENT').length || 0;

      const totalFees = fees?.reduce((sum, fee) => sum + Number(fee.amount), 0) || 0;
      const paidFees = fees?.reduce((sum, fee) => sum + Number(fee.paid_amount || 0), 0) || 0;
      const pendingFees = totalFees - paidFees;

      // Calculate average marks
      const avgPercentage = marks && marks.length > 0
        ? marks.reduce((sum, mark) => sum + (mark.obtained_marks / mark.max_marks * 100), 0) / marks.length
        : 0;

      setStats({
        attendancePercentage,
        presentCount,
        absentCount,
        totalClasses: attendance?.length || 0,
        avgPercentage: avgPercentage.toFixed(2),
        totalFees,
        paidFees,
        pendingFees,
        totalMarks: marks?.length || 0,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  if (!student) {
    return (
      <div className="card text-center py-12">
        <p className="text-slate-500">No student profile found</p>
      </div>
    );
  }

  const attendanceData = [
    { name: 'Present', value: stats.presentCount, color: '#10b981' },
    { name: 'Absent', value: stats.absentCount, color: '#ef4444' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Student Dashboard</h1>
        <p className="text-slate-600 mt-1">Welcome back, {student.profiles?.full_name}!</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Attendance"
          value={`${stats.attendancePercentage}%`}
          icon={Calendar}
          color="primary"
          trend={{ 
            value: `${stats.presentCount}/${stats.totalClasses}`, 
            positive: parseFloat(stats.attendancePercentage) >= 75 
          }}
        />
        <StatCard
          title="Average Score"
          value={`${stats.avgPercentage}%`}
          icon={Award}
          color="green"
          trend={{ 
            value: getGrade(stats.avgPercentage), 
            positive: parseFloat(stats.avgPercentage) >= 60 
          }}
        />
        <StatCard
          title="Pending Fees"
          value={formatCurrency(stats.pendingFees)}
          icon={DollarSign}
          color={stats.pendingFees > 0 ? 'red' : 'green'}
        />
        <StatCard
          title="Assignments"
          value={stats.totalMarks}
          icon={FileText}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Chart */}
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Attendance Overview</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={attendanceData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {attendanceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="text-center mt-4">
            <p className="text-2xl font-bold text-slate-900">{stats.attendancePercentage}%</p>
            <p className="text-sm text-slate-600">Overall Attendance</p>
          </div>
        </div>

        {/* Recent Performance */}
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Performance</h2>
          {recentMarks.length > 0 ? (
            <div className="space-y-3">
              {recentMarks.map((mark) => {
                const percentage = calculatePercentage(mark.obtained_marks, mark.max_marks);
                const grade = getGrade(percentage);
                
                return (
                  <div key={mark.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{mark.subject}</p>
                      <p className="text-sm text-slate-600">{mark.exam_type}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">
                        {mark.obtained_marks}/{mark.max_marks}
                      </p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-sm text-slate-600">{percentage}%</span>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                          grade === 'A+' || grade === 'A' ? 'bg-green-50 text-green-700' :
                          grade === 'B+' || grade === 'B' ? 'bg-blue-50 text-blue-700' :
                          grade === 'C' ? 'bg-yellow-50 text-yellow-700' :
                          'bg-red-50 text-red-700'
                        }`}>
                          {grade}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-slate-500 py-8">No marks recorded yet</p>
          )}
        </div>
      </div>

      {/* Student Info */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">My Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-slate-600">Admission Number</p>
            <p className="font-medium text-slate-900">{student.admission_no}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Class</p>
            <p className="font-medium text-slate-900">
              {student.classes ? `${student.classes.name} - ${student.classes.section}` : 'Not Assigned'}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Gender</p>
            <p className="font-medium text-slate-900">{student.gender || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Blood Group</p>
            <p className="font-medium text-slate-900">{student.blood_group || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Parent Name</p>
            <p className="font-medium text-slate-900">{student.parent_name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-slate-600">Parent Contact</p>
            <p className="font-medium text-slate-900">{student.parent_phone || 'N/A'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;