export type UserRole = 'admin' | 'coordinator' | 'advisor' | 'student';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName?: string;
  photoURL?: string;
  carnet?: string;
  dui?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  faculty?: string;
  career?: string;
  titles?: string;
  isActive?: boolean;
}

export type GraduationType = 'Investigación' | 'Pasantía' | 'Proyecto';
export type TopicStatus = 'pending' | 'approved' | 'rejected';

export interface Topic {
  id: string;
  studentId: string;
  studentName: string;
  advisorId?: string;
  advisorName?: string;
  faculty: string;
  company?: string;
  themeName: string;
  description: string;
  objective: string;
  status: TopicStatus;
  graduationType: GraduationType;
  createdAt: any;
  updatedAt?: any;
}

export interface TopicDocument {
  id: string;
  topicId: string;
  name: string;
  url: string;
  type: string;
  uploadedBy: string;
  uploadedByName: string;
  createdAt: any;
  comment?: string;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: 'approval' | 'assignment' | 'submission' | 'comment';
  read: boolean;
  createdAt: any;
}
