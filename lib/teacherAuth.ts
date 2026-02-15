
import { supabase } from './supabaseClient';

export interface TeacherSession {
  teacher_id: string;
  institute_id: string;
  full_name: string;
  email: string;
  subject?: string;
}

const SESSION_KEY = 'teacher_session';
const ROLE_KEY = 'cm_role';

export const teacherAuth = {
  /**
   * Custom login for teachers using plain email/password check against the teachers table.
   */
  async login(email: string, password: string): Promise<TeacherSession | null> {
    if (!supabase) return null;

    try {
      const { data, error } = await supabase
        .from('teachers')
        .select('id, institute_id, full_name, email, login_password, subject')
        .eq('email', email.trim())
        .maybeSingle();

      if (error || !data) {
        console.error("TEACHER_AUTH_ERROR: User not found or DB error", error);
        return null;
      }

      // In a real app, we would hash passwords. 
      // For this implementation, we use the provided plain-text login_password.
      if (data.login_password === password) {
        const session: TeacherSession = {
          teacher_id: data.id,
          institute_id: data.institute_id,
          full_name: data.full_name,
          email: data.email,
          subject: data.subject
        };
        
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        localStorage.setItem(ROLE_KEY, 'TEACHER');
        
        // Legacy keys for compatibility with older App.tsx logic
        localStorage.setItem('cm_teacher_id', session.teacher_id);
        localStorage.setItem('cm_institute_id', session.institute_id);
        localStorage.setItem('cm_teacher_name', session.full_name);
        localStorage.setItem('cm_teacher_email', session.email);
        
        return session;
      }
    } catch (err) {
      console.error("TEACHER_AUTH_CRITICAL:", err);
    }

    return null;
  },

  /**
   * Clears all session related data from localStorage.
   */
  logout() {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem('cm_role');
    localStorage.removeItem('cm_teacher_id');
    localStorage.removeItem('cm_institute_id');
    localStorage.removeItem('cm_teacher_name');
    localStorage.removeItem('cm_teacher_email');
  },

  /**
   * Retrieves the current teacher session if it exists.
   */
  getSession(): TeacherSession | null {
    const saved = localStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch (e) {
      this.logout();
      return null;
    }
  }
};
