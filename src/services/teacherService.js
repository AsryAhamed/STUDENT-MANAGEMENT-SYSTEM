import { supabase } from './supabase';

export const teacherService = {
  // Get all teachers
  async getAllTeachers() {
    try {
      const { data, error } = await supabase
        .from('teachers')
        .select(`
          *,
          profiles:user_id (full_name, phone, address)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get teacher by ID
  async getTeacherById(id) {
    try {
      const { data, error } = await supabase
        .from('teachers')
        .select(`
          *,
          profiles:user_id (full_name, phone, address)
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get teacher by user ID
  async getTeacherByUserId(userId) {
    try {
      const { data, error } = await supabase
        .from('teachers')
        .select(`
          *,
          profiles:user_id (full_name, phone, address)
        `)
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Update teacher
  async updateTeacher(id, updates) {
    try {
      const { data, error } = await supabase
        .from('teachers')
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

  // Delete teacher
  async deleteTeacher(id) {
    try {
      const { error } = await supabase
        .from('teachers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  },

  // Get teacher's assigned classes
  async getTeacherClasses(userId) {
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('teacher_id', userId)
        .order('name', { ascending: true });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};