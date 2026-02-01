import { supabase } from './supabase';

export const studentService = {
  // Get all students
  async getAllStudents() {
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          profiles:user_id (full_name, phone, address),
          classes (id, name, section)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get student by ID
  async getStudentById(id) {
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          profiles:user_id (full_name, phone, address),
          classes (id, name, section)
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get student by user ID
  async getStudentByUserId(userId) {
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          profiles:user_id (full_name, phone, address),
          classes (id, name, section)
        `)
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get students by class
  async getStudentsByClass(classId) {
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          profiles:user_id (full_name, phone, address)
        `)
        .eq('class_id', classId)
        .order('profiles(full_name)', { ascending: true });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Update student
  async updateStudent(id, updates) {
    try {
      const { data, error } = await supabase
        .from('students')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Delete student
  async deleteStudent(id) {
    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  },

  // Get student statistics
  async getStudentStats() {
    try {
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('status');

      if (studentsError) throw studentsError;

      const stats = {
        total: students.length,
        active: students.filter(s => s.status === 'ACTIVE').length,
        inactive: students.filter(s => s.status === 'INACTIVE').length,
        graduated: students.filter(s => s.status === 'GRADUATED').length,
      };

      return { data: stats, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};