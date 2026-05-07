export type ClassEntry = {
  id: string;
  dept: string;
  subject: string;
  time: string; // HH:MM format
  duration: number; // minutes
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, ... 6 = Saturday
};
export type Schedule = ClassEntry[];