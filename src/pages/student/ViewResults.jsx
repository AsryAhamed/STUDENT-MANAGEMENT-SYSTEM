import React, { useState, useEffect } from 'react';
import { Award, TrendingUp, BookOpen } from 'lucide-react';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import { studentService } from '../../services/studentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, calculatePercentage, getGrade } from '../../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const ViewResults = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedExamType, setSelectedExamType] = useState('ALL');

  useEffect(() => {
    if (user) {
      fetchStudentData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (student) {
      fetchMarks();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student, selectedExamType]);

  const fetchStudentData = async () => {
    const { data, error } = await studentService.getStudentByUserId(user.id);
    if (!error && data) {
      setStudent(data);
    }
  };

  const fetchMarks = async () => {
    setLoading(true);
    
    let query = supabase
      .from('marks')
      .select('*')
      .eq('student_id', student.id)
      .order('exam_date', { ascending: false });

    if (selectedExamType !== 'ALL') {
      query = query.eq('exam_type', selectedExamType);
    }

    const { data, error } = await query;

    if (!error && data) {
      setMarks(data);
    }
    
    setLoading(false);
  };

  if (loading && !marks.length) {
    return <LoadingSpinner fullScreen />;
  }

  // Group marks by subject
  const subjectWiseMarks = marks.reduce((acc, mark) => {
    if (!acc[mark.subject]) {
      acc[mark.subject] = [];
    }
    acc[mark.subject].push(mark);
    return acc;
  }, {});

  // Calculate subject-wise averages
  const subjectAverages = Object.keys(subjectWiseMarks).map(subject => {
    const subjectMarks = subjectWiseMarks[subject];
    const avgPercentage = subjectMarks.reduce((sum, mark) => 
      sum + (mark.obtained_marks / mark.max_marks * 100), 0
    ) / subjectMarks.length;
    
    return {
      subject,
      percentage: avgPercentage.toFixed(2),
      grade: getGrade(avgPercentage),
    };
  });

  // Calculate overall average
  const overallAverage = marks.length > 0
    ? marks.reduce((sum, mark) => sum + (mark.obtained_marks / mark.max_marks * 100), 0) / marks.length
    : 0;

  const chartData = subjectAverages.map(item => ({
    subject: item.subject,
    percentage: parseFloat(item.percentage),
  }));

  const examTypes = ['ALL', 'ASSIGNMENT', 'QUIZ', 'MID_TERM', 'FINAL', 'PRACTICAL'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">My Results</h1>
        <p className="text-slate-600 mt-1">View your academic performance</p>
      </div>

      {/* Filter */}
      <div className="card">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Filter by Exam Type
        </label>
        <select
          value={selectedExamType}
          onChange={(e) => setSelectedExamType(e.target.value)}
          className="input-field max-w-xs"
        >
          {examTypes.map((type) => (
            <option key={type} value={type}>
              {type === 'ALL' ? 'All Exams' : type}
            </option>
          ))}
        </select>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Overall Average</p>
              <p className="text-3xl font-bold text-slate-900">{overallAverage.toFixed(2)}%</p>
              <p className="text-sm text-slate-600 mt-1">Grade: {getGrade(overallAverage)}</p>
            </div>
            <Award className="w-12 h-12 text-primary-600" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Total Subjects</p>
              <p className="text-3xl font-bold text-slate-900">{Object.keys(subjectWiseMarks).length}</p>
            </div>
            <BookOpen className="w-12 h-12 text-green-600" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Total Exams</p>
              <p className="text-3xl font-bold text-slate-900">{marks.length}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Subject-wise Performance Chart */}
      {chartData.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Subject-wise Performance</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="subject" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Bar dataKey="percentage" fill="#3b82f6" name="Percentage %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Subject-wise Summary */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Subject-wise Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjectAverages.map((item) => (
            <div key={item.subject} className="p-4 bg-slate-50 rounded-lg">
              <h3 className="font-semibold text-slate-900 mb-2">{item.subject}</h3>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-primary-600">{item.percentage}%</span>
                <span className={`px-3 py-1 text-sm font-medium rounded ${
                  item.grade === 'A+' || item.grade === 'A' ? 'bg-green-50 text-green-700' :
                  item.grade === 'B+' || item.grade === 'B' ? 'bg-blue-50 text-blue-700' :
                  item.grade === 'C' ? 'bg-yellow-50 text-yellow-700' :
                  'bg-red-50 text-red-700'
                }`}>
                  Grade {item.grade}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Marks */}
      <div className="card">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Detailed Results</h2>
        
        {marks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="table-auto">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-header">Date</th>
                  <th className="table-header">Subject</th>
                  <th className="table-header">Exam Type</th>
                  <th className="table-header">Max Marks</th>
                  <th className="table-header">Obtained</th>
                  <th className="table-header">Percentage</th>
                  <th className="table-header">Grade</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {marks.map((mark) => {
                  const percentage = calculatePercentage(mark.obtained_marks, mark.max_marks);
                  const grade = getGrade(percentage);
                  
                  return (
                    <tr key={mark.id} className="hover:bg-slate-50">
                      <td className="table-cell">{formatDate(mark.exam_date)}</td>
                      <td className="table-cell font-medium">{mark.subject}</td>
                      <td className="table-cell">
                        <span className="px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded">
                          {mark.exam_type}
                        </span>
                      </td>
                      <td className="table-cell">{mark.max_marks}</td>
                      <td className="table-cell font-semibold">{mark.obtained_marks}</td>
                      <td className="table-cell">
                        <span className="font-semibold text-primary-600">{percentage}%</span>
                      </td>
                      <td className="table-cell">
                        <span className={`px-3 py-1 text-xs font-medium rounded ${
                          grade === 'A+' || grade === 'A' ? 'bg-green-50 text-green-700' :
                          grade === 'B+' || grade === 'B' ? 'bg-blue-50 text-blue-700' :
                          grade === 'C' ? 'bg-yellow-50 text-yellow-700' :
                          'bg-red-50 text-red-700'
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
        ) : (
          <p className="text-center text-slate-500 py-8">No results available</p>
        )}
      </div>
    </div>
  );
};

export default ViewResults;