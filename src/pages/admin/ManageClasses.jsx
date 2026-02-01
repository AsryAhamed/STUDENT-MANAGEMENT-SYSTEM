import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Users } from 'lucide-react';
import DataTable from '../../components/DataTable';
import { supabase } from '../../services/supabase';
import { CURRENT_ACADEMIC_YEAR } from '../../utils/constants';

const ManageClasses = () => {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    section: '',
    teacher_id: '',
    academic_year: CURRENT_ACADEMIC_YEAR,
  });

  useEffect(() => {
    fetchClasses();
    fetchTeachers();
  }, []);

  const fetchClasses = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('classes')
      .select(`
        *,
        profiles:teacher_id(full_name),
        students(count)
      `)
      .order('name');

    if (!error && data) {
      setClasses(data);
    }
    setLoading(false);
  };

  const fetchTeachers = async () => {
    const { data, error } = await supabase
      .from('teachers')
      .select('id, user_id, profiles:user_id(full_name)')
      .eq('status', 'ACTIVE');

    if (!error && data) {
      setTeachers(data);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingClass) {
        const { error } = await supabase
          .from('classes')
          .update({
            name: formData.name,
            section: formData.section,
            teacher_id: formData.teacher_id || null,
            academic_year: formData.academic_year,
          })
          .eq('id', editingClass.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('classes')
          .insert([{
            name: formData.name,
            section: formData.section,
            teacher_id: formData.teacher_id || null,
            academic_year: formData.academic_year,
          }]);

        if (error) throw error;
      }

      setShowModal(false);
      setEditingClass(null);
      resetForm();
      fetchClasses();
    } catch (error) {
      console.error('Error saving class:', error);
      alert('Error saving class: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (classItem) => {
    setEditingClass(classItem);
    setFormData({
      name: classItem.name,
      section: classItem.section,
      teacher_id: classItem.teacher_id || '',
      academic_year: classItem.academic_year,
    });
    setShowModal(true);
  };

  const handleDelete = async (classItem) => {
    if (!confirm('Are you sure you want to delete this class?')) return;

    setLoading(true);
    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', classItem.id);

    if (!error) {
      fetchClasses();
    } else {
      alert('Error deleting class: ' + error.message);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      section: '',
      teacher_id: '',
      academic_year: CURRENT_ACADEMIC_YEAR,
    });
  };

  const columns = [
    {
      header: 'Class Name',
      accessor: 'name',
      render: (row) => (
        <span className="font-medium text-slate-900">{row.name}</span>
      ),
    },
    {
      header: 'Section',
      accessor: 'section',
    },
    {
      header: 'Class Teacher',
      accessor: 'teacher',
      render: (row) => row.profiles?.full_name || 'Not Assigned',
    },
    {
      header: 'Academic Year',
      accessor: 'academic_year',
    },
    {
      header: 'Students',
      accessor: 'student_count',
      render: (row) => (
        <div className="flex items-center space-x-2">
          <Users className="w-4 h-4 text-slate-500" />
          <span>{row.students?.[0]?.count || 0}</span>
        </div>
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Manage Classes</h1>
          <p className="text-slate-600 mt-1">Create and manage classes</p>
        </div>
        <button
          onClick={() => {
            setEditingClass(null);
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Add Class</span>
        </button>
      </div>

      {/* Classes Table */}
      <DataTable
        columns={columns}
        data={classes}
        loading={loading}
        emptyMessage="No classes found"
      />

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">
                {editingClass ? 'Edit Class' : 'Add New Class'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Class Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Grade 1, Class 10"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Section *
                </label>
                <input
                  type="text"
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  className="input-field"
                  placeholder="e.g., A, B, C"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Class Teacher
                </label>
                <select
                  value={formData.teacher_id}
                  onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.user_id}>
                      {teacher.profiles?.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Academic Year *
                </label>
                <input
                  type="text"
                  value={formData.academic_year}
                  onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                  className="input-field"
                  placeholder="e.g., 2024-2025"
                  required
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingClass(null);
                    resetForm();
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : editingClass ? 'Update Class' : 'Add Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageClasses;