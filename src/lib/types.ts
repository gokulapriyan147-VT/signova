export type UserRole = "student" | "teacher" | "administrator";
export type LessonStatus = "draft" | "published" | "archived";
export type ProgressStatus = "not_started" | "in_progress" | "completed";
export type AnnouncementType = "info" | "class_starting" | "break_time" | "assignment" | "emergency";
export type SignCategory = "alphabet" | "numbers" | "classroom_words" | "greetings" | "phrases";
export type SessionStatus = "active" | "logged_out" | "failed" | "expired";

export interface Profile {
  id: string; username: string; full_name: string | null; email: string;
  role: UserRole; avatar_url: string | null; created_at: string; updated_at: string;
}
export interface Lesson {
  id: string; title: string; description: string | null; subject: string | null;
  content: string | null; video_url: string | null; image_url: string | null;
  subtitle_url: string | null; subtitle_language: string; status: LessonStatus;
  sort_order: number; created_by: string; published_at: string | null;
  created_at: string; updated_at: string;
}
export interface LessonProgress {
  id: string; student_id: string; lesson_id: string; status: ProgressStatus;
  progress_percent: number; last_accessed_at: string; completed_at: string | null;
  created_at: string; updated_at: string;
}
export interface Announcement {
  id: string; title: string; body: string | null; type: AnnouncementType;
  is_active: boolean; starts_at: string; expires_at: string | null;
  created_by: string; created_at: string; updated_at: string;
}
export interface AppNotification {
  id: string; user_id: string; title: string; body: string | null; type: string;
  related_lesson_id: string | null; related_announcement_id: string | null;
  is_read: boolean; read_at: string | null; created_at: string;
}
export interface SignEntry {
  id: string; term: string; category: SignCategory; sign_language: string;
  description: string | null; media_url: string | null; media_type: string | null;
  thumbnail_url: string | null; source_name: string | null; source_url: string | null;
  license: string | null; is_placeholder: boolean; sort_order: number;
  created_by: string | null; created_at: string; updated_at: string;
}
export interface LoginActivity {
  id: string; user_id: string | null; username: string | null; email: string;
  login_at: string; logout_at: string | null; session_status: SessionStatus;
  failure_reason: string | null; ip_address: string | null; user_agent: string | null;
  created_at: string;
}

export const roleHome: Record<UserRole, string> = {
  student: "/student", teacher: "/teacher", administrator: "/admin",
};
export const announcementLabels: Record<AnnouncementType, string> = {
  info: "Information", class_starting: "Class starting", break_time: "Break time",
  assignment: "Assignment reminder", emergency: "Emergency",
};
export const signCategoryLabels: Record<SignCategory, string> = {
  alphabet: "Alphabet", numbers: "Numbers", classroom_words: "Classroom words",
  greetings: "Greetings", phrases: "Basic phrases",
};
