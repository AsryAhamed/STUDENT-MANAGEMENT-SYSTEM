import React, { useState, useEffect } from 'react';
import { Users, GraduationCap, BookOpen, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { supabase } from '../../services/supabase';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { formatCurrency } from '../../utils/helpers';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      // Get total students
      // eslint-disable-next-line no-unused-vars
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id, status');

      // Get total teachers
      // eslint-disable-next-line no-unused-vars
      const { data: teachers, error: teachersError } = await supabase
        .from('teachers')
        .select('id, status');

      // Get total classes
      // eslint-disable-next-line no-unused-vars
      const { data: classes, error: classesError } = await supabase
        .from('classes')
        .select('id');

      // Get attendance for today
      const today = new Date().toISOString().split('T')[0];
      // eslint-disable-next-line no-unused-vars
      const { data: todayAttendance, error: attendanceError } = await supabase
        .from('attendance')
        .select('status')
        .eq('date', today);

      // Get fees statistics
      // eslint-disable-next-line no-unused-vars
      const { data: fees, error: feesError } = await supabase
        .from('fees')
        .select('amount, paid_amount, status');

      const totalStudents = students?.length || 0;
      const activeStudents = students?.filter(s => s.status === 'ACTIVE').length || 0;
      const totalTeachers = teachers?.length || 0;
      const activeTeachers = teachers?.filter(t => t.status === 'ACTIVE').length || 0;
      const totalClasses = classes?.length || 0;

      const presentToday = todayAttendance?.filter(a => a.status === 'PRESENT').length || 0;
      const attendancePercentage = todayAttendance?.length > 0 
        ? ((presentToday / todayAttendance.length) * 100).toFixed(1)
        : 0;

      const totalFeeAmount = fees?.reduce((sum, fee) => sum + Number(fee.amount), 0) || 0;
      const totalPaidAmount = fees?.reduce((sum, fee) => sum + Number(fee.paid_amount), 0) || 0;
      const pendingFees = fees?.filter(f => f.status === 'PENDING' || f.status === 'OVERDUE').length || 0;

      setStats({
        totalStudents,
        activeStudents,
        totalTeachers,
        activeTeachers,
        totalClasses,
        attendancePercentage,
        presentToday,
        totalAttendanceToday: todayAttendance?.length || 0,
        totalFeeAmount,
        totalPaidAmount,
        pendingFees,
        feeCollectionRate: totalFeeAmount > 0 ? ((totalPaidAmount / totalFeeAmount) * 100).toFixed(1) : 0,
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const attendanceData = [
    { name: 'Present', value: stats.presentToday },
    { name: 'Absent', value: stats.totalAttendanceToday - stats.presentToday },
  ];

  const COLORS = ['#10b981', '#ef4444'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-1">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          icon={Users}
          color="primary"
          trend={{ value: `${stats.activeStudents} Active`, positive: true }}
        />
        <StatCard
          title="Total Teachers"
          value={stats.totalTeachers}
          icon={GraduationCap}
          color="green"
          trend={{ value: `${stats.activeTeachers} Active`, positive: true }}
        />
        <StatCard
          title="Total Classes"
          value={stats.totalClasses}
          icon={BookOpen}
          color="blue"
        />
        <StatCard
          title="Fee Collection"
          value={`${stats.feeCollectionRate}%`}
          icon={DollarSign}
          color="purple"
          trend={{ 
            value: formatCurrency(stats.totalPaidAmount), 
            positive: stats.feeCollectionRate > 70 
          }}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Chart */}
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Today's Attendance</h2>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-3xl font-bold text-slate-900">{stats.attendancePercentage}%</p>
              <p className="text-sm text-slate-600">
                {stats.presentToday} / {stats.totalAttendanceToday} Present
              </p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={attendanceData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {attendanceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Fee Summary */}
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Fee Summary</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <div>
                <p className="text-sm text-green-600 font-medium">Total Collected</p>
                <p className="text-2xl font-bold text-green-700">
                  {formatCurrency(stats.totalPaidAmount)}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
            <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
              <div>
                <p className="text-sm text-yellow-600 font-medium">Pending Amount</p>
                <p className="text-2xl font-bold text-yellow-700">
                  {formatCurrency(stats.totalFeeAmount - stats.totalPaidAmount)}
                </p>
              </div>
              <TrendingDown className="w-8 h-8 text-yellow-600" />
            </div>
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
              <div>
                <p className="text-sm text-blue-600 font-medium">Pending Invoices</p>
                <p className="text-2xl font-bold text-blue-700">{stats.pendingFees}</p>
              </div>
              <DollarSign className="w-8 h-8 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-dashed border-slate-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all text-left">
            <Users className="w-6 h-6 text-primary-600 mb-2" />
            <h3 className="font-medium text-slate-900">Add New Student</h3>
            <p className="text-sm text-slate-600">Register a new student</p>
          </button>
          <button className="p-4 border-2 border-dashed border-slate-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all text-left">
            <GraduationCap className="w-6 h-6 text-primary-600 mb-2" />
            <h3 className="font-medium text-slate-900">Add New Teacher</h3>
            <p className="text-sm text-slate-600">Register a new teacher</p>
          </button>
          <button className="p-4 border-2 border-dashed border-slate-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all text-left">
            <BookOpen className="w-6 h-6 text-primary-600 mb-2" />
            <h3 className="font-medium text-slate-900">Create New Class</h3>
            <p className="text-sm text-slate-600">Set up a new class</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;