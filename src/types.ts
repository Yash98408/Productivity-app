export type Mood = "Focused" | "Okay" | "Low energy" | "Stressed" | null;

export type Urgency = "Urgent" | "Later Today" | "Done";

export interface Task {
  id: string;
  name: string;
  completed: boolean;
  urgency: "Urgent" | "Later Today";
  time: string; // HH:MM
  date: string; // YYYY-MM-DD
  pushedCount: number; // procrastination detector tracking
  category: "Deep focus" | "Shallow" | "General";
}

export interface Habit {
  id: string;
  name: string;
  // Map of YYYY-MM-DD to boolean completion status
  history: Record<string, boolean>;
}

export interface AutopilotSuggestion {
  id: string;
  type: "Focus block" | "Reschedule" | "Draft";
  title: string;
  desc: string;
  actionLabel: string;
  approved?: boolean;
  rejected?: boolean;
}

export interface AppState {
  tasks: Task[];
  habits: Habit[];
  currentMood: Mood;
  autopilotEnabled: boolean;
  procrastinationGuardEnabled: boolean;
  deadlinePlannerEnabled: boolean;
  streak: number;
  completedFocusSessions: number; // Pomodoro count (0-4)
}
