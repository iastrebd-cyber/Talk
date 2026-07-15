import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { Attendance } from '../types/db';

export interface AttendanceStats {
  total: number;
  attendedRate: number; // 0..100, present + late count as attended
  absencesThisMonth: number;
}

export function useAttendance(studentId: string | undefined) {
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!studentId) return;
    setError(null);
    const { data, error } = await supabase
      .from('attendance')
      .select('id, student_id, class_date, status')
      .eq('student_id', studentId)
      .order('class_date', { ascending: false });
    if (error) setError(error.message);
    setRecords((data as Attendance[]) ?? []);
    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length;

  const stats: AttendanceStats = {
    total: records.length,
    attendedRate: records.length ? Math.round((attended / records.length) * 100) : 0,
    absencesThisMonth: records.filter(
      (r) => r.status === 'absent' && r.class_date.startsWith(monthPrefix)
    ).length,
  };

  return { records, stats, loading, error, refetch };
}
