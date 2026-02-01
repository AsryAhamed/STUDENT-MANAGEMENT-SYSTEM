import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import DataTable from '../../components/DataTable';
import LoadingSpinner from '../../components/LoadingSpinner';
import { supabase } from '../../services/supabase';
import { authService } from '../../services/authService';
import { teacherService } from '../../services/teacherService';
import { getStatusColor, generateEmployeeId } from '../../utils/helpers';

const ManageTeachers = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    employee_id: generateEmployeeId(),
    subject_specialization: '',
    qualification: '',
  });

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    setLoading(true);
    const { data, error } = await teacherService.getAllTeachers();
    if (!error && data) {
      setTeachers(data);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingTeacher) {
        // Update existing teacher
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            full_name: formData.full_name,
            phone: formData.phone,
          })
          .eq('id', editingTeacher.user_id);

        if (profileError) throw profileError;

        const { error: teacherError } = await teacherService.updateTeacher(
          editingTeacher.id,
          {
            subject_specialization: formData.subject_specialization || null,
            qualification: formData.qualification || null,
          }
        );

        if (teacherError) throw teacherError;
      } else {
        // Create new teacher
        const { error } = await authService.signUp(
          formData.email,
          formData.password,
          {
            full_name: formData.full_name,
            role: 'TEACHER',
            phone: formData.phone,
            employee_id: formData.employee_id,
            subject_specialization: formData.subject_specialization || null,
            qualification: formData.qualification || null,
          }
        );

        if (error) throw error;
      }

      setShowModal(false);
      setEditingTeacher(null);
      resetForm();
      fetchTeachers();
    } catch (error) {
      console.error('Error saving teacher:', error);
      alert('Error saving teacher: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      full_name: teacher.profiles?.full_name || '',
      email: '',
      password: '',
      phone: teacher.profiles?.phone || '',
      employee_id: teacher.employee_id,
      subject_specialization: teacher.subject_specialization || '',
      qualification: teacher.qualification || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (teacher) => {
    if (!confirm('Are you sure you want to delete this teacher?')) return;

    setLoading(true);
    const { error } = await teacherService.deleteTeacher(teacher.id);
    if (!error) {
      fetchTeachers();
    } else {
      alert('Error deleting teacher: ' + error.message);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      password: '',
      phone: '',
      employee_id: generateEmployeeId(),
      subject_specialization: '',
      qualification: '',
    });
  };

  const columns = [
    {
      header: 'Employee ID',
      accessor: 'employee_id',
      render: (row) => (
        <span className="font-medium text-slate-900">{row.employee_id}</span>
      ),
    },
    {
      header: 'Name',
      accessor: 'full_name',
      render: (row) => row.profiles?.full_name || 'N/A',
    },
    {
      header: 'Specialization',
      accessor: 'subject_specialization',
      render: (row) => row.subject_specialization || 'N/A',
    },
    {
      header: 'Qualification',
      accessor: 'qualification',
      render: (row) => row.qualification || 'N/A',
    },
    {
      header: 'Phone',
      accessor: 'phone',
      render: (row) => row.profiles?.phone || 'N/A',
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(row.status)}`}>
          {row.status}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: 'actions',
      render: (row) => (
        <div className="flex space-x-2">
          <button
            onClick={() => handleEdit(row)}
            className="p-1 hover:bg-blue-50 rounded text-blue-600"
            title="Edit"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(row)}
            className="p-1 hover:bg-red-50 rounded text-red-600"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const filteredTeachers = teachers.filter(teacher =>
    teacher.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    teacher.employee_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Manage Teachers</h1>
          <p className="text-slate-600 mt-1">Add, edit, or remove teachers</p>
        </div>
        <button
          onClick={() => {
            setEditingTeacher(null);
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Teacher</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="card">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name or employee ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>
        </div>
      </div>

      {/* Teachers Table */}
      <DataTable
        columns={columns}
        data={filteredTeachers}
        loading={loading}
        emptyMessage="No teachers found"
      />

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">
                {editingTeacher ? 'Edit Teacher' : 'Add New Teacher'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Employee ID *
                  </label>
                  <input
                    type="text"
                    value={formData.employee_id}
                    onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    className="input-field"
                    required
                    disabled={editingTeacher}
                  />
                </div>

                {!editingTeacher && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Email *
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="input-field"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Password *
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="input-field"
                        required
                        minLength="6"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Subject Specialization
                  </label>
                  <input
                    type="text"
                    value={formData.subject_specialization}
                    onChange={(e) => setFormData({ ...formData, subject_specialization: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Mathematics, Science"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Qualification
                  </label>
                  <input
                    type="text"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="input-field"
                    placeholder="e.g., B.Ed, M.Sc"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingTeacher(null);
                    resetForm();
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : editingTeacher ? 'Update Teacher' : 'Add Teacher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageTeachers;