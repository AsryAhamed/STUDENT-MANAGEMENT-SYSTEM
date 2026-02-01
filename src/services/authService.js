import { supabase } from './supabase';

export const authService = {
  // Sign up new user
  async signUp(email, password, userData) {
    try {
      // 1. Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;

      // 2. Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: authData.user.id,
            full_name: userData.full_name,
            role: userData.role,
            phone: userData.phone || null,
            address: userData.address || null,
          },
        ]);

      if (profileError) throw profileError;

      // 3. Create role-specific record
      if (userData.role === 'STUDENT') {
        const { error: studentError } = await supabase
          .from('students')
          .insert([
            {
              user_id: authData.user.id,
              admission_no: userData.admission_no,
              class_id: userData.class_id || null,
              date_of_birth: userData.date_of_birth || null,
              gender: userData.gender || null,
              blood_group: userData.blood_group || null,
              parent_name: userData.parent_name || null,
              parent_phone: userData.parent_phone || null,
              parent_email: userData.parent_email || null,
            },
          ]);

        if (studentError) throw studentError;
      } else if (userData.role === 'TEACHER') {
        const { error: teacherError } = await supabase
          .from('teachers')
          .insert([
            {
              user_id: authData.user.id,
              employee_id: userData.employee_id,
              subject_specialization: userData.subject_specialization || null,
              qualification: userData.qualification || null,
            },
          ]);

        if (teacherError) throw teacherError;
      }

      return { data: authData, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Sign in
  async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Sign out
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  },

  // Get current user
  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return { user, error: null };
    } catch (error) {
      return { user: null, error };
    }
  },

  // Get user profile with role
  async getUserProfile(userId) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get user with details (student or teacher)
  async getUserWithDetails(userId) {
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;

      let details = null;

      if (profile.role === 'STUDENT') {
        const { data: student, error: studentError } = await supabase
          .from('students')
          .select('*, classes(*)')
          .eq('user_id', userId)
          .single();

        if (studentError && studentError.code !== 'PGRST116') throw studentError;
        details = student;
      } else if (profile.role === 'TEACHER') {
        const { data: teacher, error: teacherError } = await supabase
          .from('teachers')
          .select('*')
          .eq('user_id', userId)
          .single();

        if (teacherError && teacherError.code !== 'PGRST116') throw teacherError;
        details = teacher;
      }

      return {
        data: { ...profile, details },
        error: null,
      };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Update profile
  async updateProfile(userId, updates) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};