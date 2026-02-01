import React, { useState, useEffect } from 'react';
import { Users, ClipboardCheck, BookOpen, FileText } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [classes, setClasses] = useState([]);
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      // Get teacher's classes
      const { data: teacherClasses, error: classesError } = await supabase
        .from('classes')
        .select('id, name, section')
        .eq('teacher_id', user.id);

      if (classesError) throw classesError;
      setClasses(teacherClasses || []);

      if (teacherClasses && teacherClasses.length > 0) {
        const classIds = teacherClasses.map(c => c.id);

        // Get total students in teacher's classes
        // eslint-disable-next-line no-unused-vars
        const { data: students, error: studentsError } = await supabase
          .from('students')
          .select('id')
          .in('class_id', classIds);

        // Get today's attendance
        const today = new Date().toISOString().split('T')[0];
        // eslint-disable-next-line no-unused-vars
        const { data: todayAttendance, error: attendanceError } = await supabase
          .from('attendance')
          .select('*')
          .in('class_id', classIds)
          .eq('date', today);

        // Get recent attendance records
        const { data: recentRecords, error: recentError } = await supabase
          .from('attendance')
          .select(`
            *,
            students(admission_no, profiles:user_id(full_name)),
            classes(name, section)
          `)
          .in('class_id', classIds)
          .order('date', { ascending: false })
          .limit(10);

        if (!recentError && recentRecords) {
          setRecentAttendance(recentRecords);
        }

        const totalStudents = students?.length || 0;
        const attendanceMarked = todayAttendance?.length || 0;
        const presentToday = todayAttendance?.filter(a => a.status === 'PRESENT').length || 0;

        setStats({
          totalStudents,
          totalClasses: teacherClasses.length,
          attendanceMarked,
          presentToday,
          attendancePercentage: attendanceMarked > 0 
            ? ((presentToday / attendanceMarked) * 100).toFixed(1) 
            : 0,
        });
      } else {
        setStats({
          totalStudents: 0,
          totalClasses: 0,
          attendanceMarked: 0,
          presentToday: 0,
          attendancePercentage: 0,
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Teacher Dashboard</h1>
        <p className="text-slate-600 mt-1">Welcome back! Here's your overview.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="My Classes"
          value={stats.totalClasses}
          icon={BookOpen}
          color="primary"
        />
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          icon={Users}
          color="green"
        />
        <StatCard
          title="Today's Attendance"
          value={stats.attendanceMarked}
          icon={ClipboardCheck}
          color="blue"
        />
        <StatCard
          title="Attendance Rate"
          value={`${stats.attendancePercentage}%`}
          icon={FileText}
          color="purple"
        />
      </div>

      {/* My Classes */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">My Classes</h2>
        {classes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((classItem) => (
              <div
                key={classItem.id}
                className="p-4 border border-slate-200 rounded-lg hover:border-primary-500 transition-colors"
              >
                <h3 className="font-semibold text-slate-900">
                  {classItem.name} - {classItem.section}
                </h3>
                <p className="text-sm text-slate-600 mt-1">Class Code: {classItem.id.slice(0, 8)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 text-center py-8">No classes assigned yet</p>
        )}
      </div>

      {/* Recent Attendance */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Attendance Records</h2>
        {recentAttendance.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="table-auto">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-header">Date</th>
                  <th className="table-header">Student</th>
                  <th className="table-header">Class</th>
                  <th className="table-header">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {recentAttendance.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50">
                    <td className="table-cell">{formatDate(record.date)}</td>
                    <td className="table-cell">
                      <div>
                        <p className="font-medium">{record.students?.profiles?.full_name}</p>
                        <p className="text-xs text-slate-500">{record.students?.admission_no}</p>
                      </div>
                    </td>
                    <td className="table-cell">
                      {record.classes?.name} - {record.classes?.section}
                    </td>
                    <td className="table-cell">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        record.status === 'PRESENT' ? 'bg-green-50 text-green-700' :
                        record.status === 'ABSENT' ? 'bg-red-50 text-red-700' :
                        record.status === 'LATE' ? 'bg-yellow-50 text-yellow-700' :
                        'bg-blue-50 text-blue-700'
                      }`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-500 text-center py-8">No attendance records yet</p>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;