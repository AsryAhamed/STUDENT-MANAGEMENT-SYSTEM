import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../../components/LoadingSpinner';
import { ATTENDANCE_STATUS } from '../../utils/constants';

const MarkAttendance = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [students, setStudents] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingAttendance, setExistingAttendance] = useState([]);

  useEffect(() => {
    fetchClasses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (selectedClass) {
      fetchStudents();
      fetchExistingAttendance();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClass, attendanceDate]);

  const fetchClasses = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('classes')
      .select('id, name, section')
      .eq('teacher_id', user.id)
      .order('name');

    if (!error && data) {
      setClasses(data);
      if (data.length > 0) {
        setSelectedClass(data[0].id);
      }
    }
    setLoading(false);
  };

  const fetchStudents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('students')
      .select(`
        id,
        admission_no,
        profiles:user_id(full_name)
      `)
      .eq('class_id', selectedClass)
      .eq('status', 'ACTIVE')
      .order('admission_no');

    if (!error && data) {
      setStudents(data);
      // Initialize attendance records
      const records = {};
      data.forEach(student => {
        records[student.id] = 'PRESENT';
      });
      setAttendanceRecords(records);
    }
    setLoading(false);
  };

  const fetchExistingAttendance = async () => {
    const { data, error } = await supabase
      .from('attendance')
      .select('student_id, status, remarks')
      .eq('class_id', selectedClass)
      .eq('date', attendanceDate);

    if (!error && data) {
      setExistingAttendance(data);
      // Update attendance records with existing data
      const records = { ...attendanceRecords };
      data.forEach(record => {
        records[record.student_id] = record.status;
      });
      setAttendanceRecords(records);
    }
  };

  const handleStatusChange = (studentId, status) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAll = (status) => {
    const records = {};
    students.forEach(student => {
      records[student.id] = status;
    });
    setAttendanceRecords(records);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Delete existing attendance for this class and date
      await supabase
        .from('attendance')
        .delete()
        .eq('class_id', selectedClass)
        .eq('date', attendanceDate);

      // Insert new attendance records
      const attendanceData = students.map(student => ({
        student_id: student.id,
        class_id: selectedClass,
        date: attendanceDate,
        status: attendanceRecords[student.id],
        marked_by: user.id,
      }));

      const { error } = await supabase
        .from('attendance')
        .insert(attendanceData);

      if (error) throw error;

      alert('Attendance marked successfully!');
      fetchExistingAttendance();
    } catch (error) {
      console.error('Error saving attendance:', error);
      alert('Error saving attendance: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PRESENT':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'ABSENT':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'LATE':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'EXCUSED':
        return <AlertCircle className="w-5 h-5 text-blue-600" />;
      default:
        return null;
    }
  };

  if (loading && !students.length) {
    return <LoadingSpinner fullScreen />;
  }

  const presentCount = Object.values(attendanceRecords).filter(s => s === 'PRESENT').length;
  const absentCount = Object.values(attendanceRecords).filter(s => s === 'ABSENT').length;
  const totalStudents = students.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Mark Attendance</h1>
        <p className="text-slate-600 mt-1">Record student attendance for your classes</p>
      </div>

      {/* Class and Date Selection */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Class
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input-field"
            >
              {classes.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.name} - {classItem.section}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Date
            </label>
            <input
              type="date"
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleMarkAll('PRESENT')}
            className="px-4 py-2 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg font-medium transition-colors"
          >
            Mark All Present
          </button>
          <button
            onClick={() => handleMarkAll('ABSENT')}
            className="px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-medium transition-colors"
          >
            Mark All Absent
          </button>
        </div>
      </div>

      {/* Attendance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Students</p>
              <p className="text-2xl font-bold text-slate-900">{totalStudents}</p>
            </div>
            <Calendar className="w-8 h-8 text-slate-400" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Present</p>
              <p className="text-2xl font-bold text-green-600">{presentCount}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Absent</p>
              <p className="text-2xl font-bold text-red-600">{absentCount}</p>
            </div>
            <XCircle className="w-8 h-8 text-red-600" />
          </div>
        </div>
      </div>

      {/* Attendance Form */}
      {students.length > 0 ? (
        <form onSubmit={handleSubmit} className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Student List</h2>
          <div className="space-y-3">
            {students.map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  {getStatusIcon(attendanceRecords[student.id])}
                  <div>
                    <p className="font-medium text-slate-900">
                      {student.profiles?.full_name}
                    </p>
                    <p className="text-sm text-slate-500">{student.admission_no}</p>
                  </div>
                </div>

                <div className="flex space-x-2">
                  {Object.values(ATTENDANCE_STATUS).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleStatusChange(student.id, status)}
                      className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                        attendanceRecords[student.id] === status
                          ? status === 'PRESENT'
                            ? 'bg-green-600 text-white'
                            : status === 'ABSENT'
                            ? 'bg-red-600 text-white'
                            : status === 'LATE'
                            ? 'bg-yellow-600 text-white'
                            : 'bg-blue-600 text-white'
                          : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Saving...' : existingAttendance.length > 0 ? 'Update Attendance' : 'Save Attendance'}
            </button>
          </div>
        </form>
      ) : (
        <div className="card text-center py-12">
          <p className="text-slate-500">No students found in this class</p>
        </div>
      )}
    </div>
  );
};

export default MarkAttendance;