import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../../components/LoadingSpinner';
import { EXAM_TYPES, CURRENT_ACADEMIC_YEAR } from '../../utils/constants';
import { calculatePercentage, getGrade } from '../../utils/helpers';

const EnterMarks = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    exam_type: 'ASSIGNMENT',
    max_marks: '',
    exam_date: new Date().toISOString().split('T')[0],
  });
  const [marks, setMarks] = useState({});

  useEffect(() => {
    fetchClasses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (selectedClass) {
      fetchStudents();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClass]);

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
      // Initialize marks
      const initialMarks = {};
      data.forEach(student => {
        initialMarks[student.id] = '';
      });
      setMarks(initialMarks);
    }
    setLoading(false);
  };

  const handleMarkChange = (studentId, value) => {
    const numValue = parseFloat(value);
    const maxMarks = parseFloat(formData.max_marks);
    
    if (value === '' || (numValue >= 0 && numValue <= maxMarks)) {
      setMarks(prev => ({
        ...prev,
        [studentId]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.subject || !formData.max_marks) {
      alert('Please fill in all required fields');
      return;
    }

    setSaving(true);

    try {
      const marksData = students
        .filter(student => marks[student.id] !== '')
        .map(student => ({
          student_id: student.id,
          class_id: selectedClass,
          subject: formData.subject,
          exam_type: formData.exam_type,
          max_marks: parseFloat(formData.max_marks),
          obtained_marks: parseFloat(marks[student.id]),
          exam_date: formData.exam_date,
          academic_year: CURRENT_ACADEMIC_YEAR,
          entered_by: user.id,
        }));

      if (marksData.length === 0) {
        alert('Please enter marks for at least one student');
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from('marks')
        .insert(marksData);

      if (error) throw error;

      alert('Marks saved successfully!');
      
      // Reset form
      setFormData({
        subject: '',
        exam_type: 'ASSIGNMENT',
        max_marks: '',
        exam_date: new Date().toISOString().split('T')[0],
      });
      const initialMarks = {};
      students.forEach(student => {
        initialMarks[student.id] = '';
      });
      setMarks(initialMarks);
    } catch (error) {
      console.error('Error saving marks:', error);
      alert('Error saving marks: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !students.length) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Enter Marks</h1>
        <p className="text-slate-600 mt-1">Record student examination marks</p>
      </div>

      {/* Exam Details */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Exam Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Select Class *
              </label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="input-field"
                required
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
                Subject *
              </label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="input-field"
                placeholder="e.g., Mathematics"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Exam Type *
              </label>
              <select
                value={formData.exam_type}
                onChange={(e) => setFormData({ ...formData, exam_type: e.target.value })}
                className="input-field"
                required
              >
                {Object.values(EXAM_TYPES).map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Maximum Marks *
              </label>
              <input
                type="number"
                value={formData.max_marks}
                onChange={(e) => setFormData({ ...formData, max_marks: e.target.value })}
                className="input-field"
                placeholder="100"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Exam Date *
              </label>
              <input
                type="date"
                value={formData.exam_date}
                onChange={(e) => setFormData({ ...formData, exam_date: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>
        </div>

        {/* Students Marks */}
        {students.length > 0 ? (
          <div className="card">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Enter Marks ({students.length} Students)
            </h2>
            <div className="overflow-x-auto">
              <table className="table-auto">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="table-header">S.No</th>
                    <th className="table-header">Admission No</th>
                    <th className="table-header">Student Name</th>
                    <th className="table-header">Marks Obtained</th>
                    <th className="table-header">Percentage</th>
                    <th className="table-header">Grade</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {students.map((student, index) => {
                    const obtainedMarks = marks[student.id];
                    const maxMarks = formData.max_marks;
                    const percentage = obtainedMarks && maxMarks 
                      ? calculatePercentage(obtainedMarks, maxMarks)
                      : '-';
                    const grade = obtainedMarks && maxMarks 
                      ? getGrade(percentage)
                      : '-';

                    return (
                      <tr key={student.id} className="hover:bg-slate-50">
                        <td className="table-cell">{index + 1}</td>
                        <td className="table-cell font-medium">{student.admission_no}</td>
                        <td className="table-cell">{student.profiles?.full_name}</td>
                        <td className="table-cell">
                          <input
                            type="number"
                            value={marks[student.id]}
                            onChange={(e) => handleMarkChange(student.id, e.target.value)}
                            className="w-24 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            placeholder="0"
                            min="0"
                            max={formData.max_marks}
                            step="0.01"
                          />
                          <span className="ml-2 text-slate-500">/ {formData.max_marks || '-'}</span>
                        </td>
                        <td className="table-cell">
                          <span className="font-medium">{percentage}%</span>
                        </td>
                        <td className="table-cell">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${
                            grade === 'A+' || grade === 'A' ? 'bg-green-50 text-green-700' :
                            grade === 'B+' || grade === 'B' ? 'bg-blue-50 text-blue-700' :
                            grade === 'C' ? 'bg-yellow-50 text-yellow-700' :
                            grade === 'D' || grade === 'F' ? 'bg-red-50 text-red-700' :
                            'bg-slate-50 text-slate-700'
                          }`}>
                            {grade}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary"
              >
                {saving ? 'Saving...' : 'Save Marks'}
              </button>
            </div>
          </div>
        ) : (
          <div className="card text-center py-12">
            <p className="text-slate-500">No students found in this class</p>
          </div>
        )}
      </form>
    </div>
  );
};

export default EnterMarks;