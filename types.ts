
export type UserRole = 'SUPER_ADMIN' | 'OWNER' | 'TEACHER' | 'PARENT';
export type InstituteStatus = 'ACTIVE' | 'SUSPENDED';

export interface UserProfile {
  user_id: string;
  role: UserRole;
  institute_id: string | null;
  full_name: string;
  phone?: string;
  status: string;
  institute?: Institute;
}

export interface Institute {
  id: string;
  name: string;
  status: InstituteStatus;
  trial_end_date?: string;
  subscription_end_date?: string;
  owner_user_id: string;
  created_at: string;
}

export interface Batch {
  id: string;
  institute_id: string;
  name: string;
  days: string[];
  start_time: string;
  end_time: string;
  created_at: string;
}

export interface Teacher {
  id: string;
  user_id: string;
  institute_id: string;
  subject?: string;
  status: string;
  full_name?: string; // joined
  email?: string;    // joined
}

export interface Student {
  id: string;
  institute_id: string;
  full_name: string;
  parent_name: string;
  parent_phone: string;
  parent_email?: string;
  parent_password?: string;
  parent_user_id: string;
  status: string;
  created_at: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  batch_id: string;
  date: string;
  status: 'P' | 'A';
  marked_by: string;
}

export interface Notice {
  id: string;
  institute_id: string;
  target_type: 'TEACHER' | 'PARENT';
  batch_id?: string;
  title: string;
  message: string;
  created_at: string;
}
