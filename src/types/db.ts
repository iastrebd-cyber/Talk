export type Role = 'student' | 'admin';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface Group {
  id: string;
  name: string;
  level: string | null;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  level: string | null;
  group_id: string | null;
  groups?: Pick<Group, 'name' | 'level'> | null;
}

export interface Attendance {
  id: string;
  student_id: string;
  class_date: string; // YYYY-MM-DD
  status: AttendanceStatus;
}

export interface Promo {
  id: string;
  title: string;
  description: string | null;
  discount_code: string | null;
  partner_name: string | null;
  active: boolean;
}

export interface Invite {
  id: string;
  email: string;
  full_name: string | null;
  level: string | null;
  group_id: string | null;
  claimed_at: string | null;
}
