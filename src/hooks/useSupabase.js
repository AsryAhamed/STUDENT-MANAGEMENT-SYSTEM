import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';

export const useSupabase = (table, query = {}) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      let supabaseQuery = supabase.from(table).select(query.select || '*');

      // Apply filters
      if (query.eq) {
        Object.entries(query.eq).forEach(([key, value]) => {
          supabaseQuery = supabaseQuery.eq(key, value);
        });
      }

      if (query.order) {
        supabaseQuery = supabaseQuery.order(
          query.order.column,
          { ascending: query.order.ascending ?? true }
        );
      }

      if (query.limit) {
        supabaseQuery = supabaseQuery.limit(query.limit);
      }

      const { data: result, error: fetchError } = query.single
        ? await supabaseQuery.single()
        : await supabaseQuery;

      if (fetchError) throw fetchError;

      setData(result);
      setError(null);
    } catch (err) {
      setError(err);
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, JSON.stringify(query)]);

  const refetch = () => {
    fetchData();
  };

  return { data, loading, error, refetch };
};

// Custom hooks for specific tables
export const useClasses = () => {
  return useSupabase('classes', {
    select: '*, profiles:teacher_id(full_name)',
    order: { column: 'name', ascending: true },
  });
};

export const useAttendance = (studentId) => {
  return useSupabase('attendance', {
    select: '*, classes(name, section)',
    eq: { student_id: studentId },
    order: { column: 'date', ascending: false },
  });
};

export const useMarks = (studentId) => {
  return useSupabase('marks', {
    select: '*',
    eq: { student_id: studentId },
    order: { column: 'exam_date', ascending: false },
  });
};

export const useFees = (studentId) => {
  return useSupabase('fees', {
    select: '*',
    eq: { student_id: studentId },
    order: { column: 'due_date', ascending: false },
  });
};