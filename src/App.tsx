import React, { useState, useEffect, useRef } from "react";
import {
  Menu,
  X,
  Plus,
  Brain,
  Zap,
  Calendar,
  Mic,
  MicOff,
  Clock,
  ArrowRight,
  RotateCcw,
  Play,
  Pause,
  SkipForward,
  Trash2,
  History,
  TrendingUp,
  Wifi,
  WifiOff,
  Sparkles,
  ChevronRight,
  AlertTriangle,
  RotateCw,
  CheckCircle,
  Award,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Task, Habit, AutopilotSuggestion, Mood, AppState } from "./types";

// Default initial tasks if none exist in localStorage
const DEFAULT_TASKS: Task[] = [
  {
    id: "t1",
    name: "Refine user onboarding flow",
    completed: false,
    urgency: "Urgent",
    time: "10:30",
    date: new Date().toISOString().split("T")[0],
    pushedCount: 3, // Pushed 3 times to trigger procrastination alert
    category: "Deep focus"
  },
  {
    id: "t2",
    name: "Clear unread inbox emails",
    completed: false,
    urgency: "Later Today",
    time: "15:00",
    date: new Date().toISOString().split("T")[0],
    pushedCount: 0,
    category: "Shallow"
  },
  {
    id: "t3",
    name: "Draft monthly marketing brief",
    completed: false,
    urgency: "Urgent",
    time: "12:00",
    date: new Date().toISOString().split("T")[0],
    pushedCount: 1,
    category: "Deep focus"
  },
  {
    id: "t4",
    name: "Review server analytics charts",
    completed: true,
    urgency: "Later Today",
    time: "09:00",
    date: new Date().toISOString().split("T")[0],
    pushedCount: 0,
    category: "General"
  }
];

const DEFAULT_HABITS: Habit[] = [
  { id: "h1", name: "Morning Meditation", history: {} },
  { id: "h2", name: "Read 10 Pages", history: {} },
  { id: "h3", name: "Drink 2L Water", history: {} }
];

export default function App() {
  // Navigation & UI States
  const [currentScreen, setCurrentScreen] = useState<"home" | "tasks" | "autopilot" | "focus" | "habits" | "report">("home");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);

  // Core Data State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [currentMood, setCurrentMood] = useState<Mood>(null);
  const [autopilotEnabled, setAutopilotEnabled] = useState(false);
  const [procrastinationGuardEnabled, setProcrastinationGuardEnabled] = useState(true);
  const [deadlinePlannerEnabled, setDeadlinePlannerEnabled] = useState(false);
  const [streak, setStreak] = useState(3); // Mock initial streak

  // AI & Extra States
  const [aiInsight, setAiInsight] = useState<string>("Loading productivity recommendation...");
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [autopilotSuggestions, setAutopilotSuggestions] = useState<AutopilotSuggestion[]>([]);
  const [loadingAutopilot, setLoadingAutopilot] = useState(false);
  const [weeklyReportText, setWeeklyReportText] = useState<string>("");
  const [loadingReport, setLoadingReport] = useState(false);

  // Reverse Planner state
  const [reverseGoal, setReverseGoal] = useState("");
  const [reverseDeadline, setReverseDeadline] = useState("");
  const [generatingReverseTasks, setGeneratingReverseTasks] = useState(false);

  // Connectivity state
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [forceOffline, setForceOffline] = useState(false);

  // Focus Mode State (Pomodoro)
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerPhase, setTimerPhase] = useState<"focus" | "break">("focus");
  const [completedSessions, setCompletedSessions] = useState(0); // Max 4 dots
  const [fastTimerMode, setFastTimerMode] = useState(false);

  // Voice Speech Recognition
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  // New task form state
  const [newTaskName, setNewTaskName] = useState("");
  const [newTaskUrgency, setNewTaskUrgency] = useState<"Urgent" | "Later Today">("Later Today");
  const [newTaskTime, setNewTaskTime] = useState("12:00");
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [newTaskDate, setNewTaskDate] = useState(new Date().toISOString().split("T")[0]);
  const [newTaskCategory, setNewTaskCategory] = useState<"Deep focus" | "Shallow" | "General">("General");

  // Track if mood-based reorder tagline is active
  const [moodSortedReason, setMoodSortedReason] = useState<string | null>(null);

  // Task detail description sheet states
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [selectedTaskForDetail, setSelectedTaskForDetail] = useState<Task | null>(null);
  const [taskTips, setTaskTips] = useState<{ explanation: string; tips: string[] } | null>(null);
  const [loadingTips, setLoadingTips] = useState(false);

  // AI Feature explanations state
  const [aiFeatureSheetOpen, setAiFeatureSheetOpen] = useState(false);
  const [selectedAIFeature, setSelectedAIFeature] = useState<{
    id: string;
    name: string;
    tagline: string;
    description: string;
    howItWorks: string;
    benefits: string[];
  } | null>(null);

  const AI_FEATURES = {
    autopilot: {
      id: "autopilot",
      name: "Autopilot Companion",
      tagline: "Intelligent delegation & planning recommendations",
      description: "Autopilot acts as your intelligent co-pilot. It scans your pending and high-priority tasks to identify opportunities where you can delegate, reschedule, or bundle activities to optimize your day.",
      howItWorks: "Using the Gemini LLM with your real-time schedule context, it suggests concrete focus blocks, messaging ideas, or time-saving adjustments that you can approve and schedule with a single tap.",
      benefits: [
        "Eliminates decision fatigue during peak productivity blocks.",
        "Converts passive planning lists into active, time-bound tasks.",
        "Reduces manual scheduling overhead."
      ]
    },
    procrastination: {
      id: "procrastination",
      name: "Procrastination Guard",
      tagline: "Combat and break chronic postponement",
      description: "When tasks are repeatedly postponed, they create cognitive debt. Procrastination Guard automatically intercepts tasks that you've rescheduled or pushed 3 or more times, highlighting them to break the avoidance loop.",
      howItWorks: "Every time you click 'Push Tomorrow', the system increments the task's pushed counter. When this counter hits 3+, Procrastination Guard triggers a safety banner and adds visual warnings on your task lists.",
      benefits: [
        "Calls direct, non-judgmental attention to task avoidance behavior.",
        "Prompts specialized micro-commitments to lower the barrier to entry.",
        "Helps you decide whether to aggressively tackle, simplify, or delete stale items."
      ]
    },
    reversePlanner: {
      id: "reversePlanner",
      name: "Deadline Reverse-Planner",
      tagline: "Deconstruct intimidating goals into micro-milestones",
      description: "Large projects with vague deadlines often lead to freeze responses. The reverse-planner breaks down high-level, scary final objectives into exactly 3 low-friction micro-actions to start immediately.",
      howItWorks: "Input your ultimate goal. The AI-powered reverse-planner consults Gemini to generate a highly sequenced, manageable 3-step action roadmap, inserting the items directly into today's timeline.",
      benefits: [
        "Replaces progress paralysis with immediate momentum.",
        "Produces highly realistic, bite-sized tasks tailored to your specific goal.",
        "Ensures you make daily headway on major projects without burning out."
      ]
    },
    moodReordering: {
      id: "moodReordering",
      name: "Mood-Based Reordering",
      tagline: "Sync task complexity with your biological energy state",
      description: "Rigid calendars fail when your human energy fluctuates. Mood-Based Reordering is an dynamic sorting system that reorganizes your tasks to complement how you feel at this exact moment.",
      howItWorks: "Select a check-in mood. The AI or heuristic categorizes and prioritizes tasks accordingly:\n• Low Energy: Bubbles up lightweight, administrative, or shallow tasks (like checking emails) so you build momentum without exhaustion.\n• Focused: Prioritizes deep-work blocks, writing tasks, and complex problem solving.\n• Stressed: Pinpoints quick wins and schedules mandatory calming focus segments.\n• Okay: Standard, balanced view of your urgent and standard tasks.",
      benefits: [
        "Minimizes biological friction and energy mismatch.",
        "Fosters sustainable productivity without forcing cognitive overload.",
        "Ensures low-energy days are still highly organized and productive."
      ]
    },
    nudges: {
      id: "nudges",
      name: "AI Insight Nudges",
      tagline: "Context-aware personal motivation & coaching",
      description: "A dynamic coaching banner on your home dashboard providing timely advice and highly customized encouragement based on your active workload and emotional check-in.",
      howItWorks: "Whenever your schedule or mood changes, Gemini synthesizes your current metadata (active mood, pending tasks, rescheduling history) to generate a customized, single-sentence coaching insight.",
      benefits: [
        "Offers continuous, empathetic workspace motivation.",
        "Provides personalized coaching instead of static, pre-written quotes.",
        "Shifts organically to reflect how your actual day is unfolding."
      ]
    },
    focusReport: {
      id: "focusReport",
      name: "Focus Report & Analytics",
      tagline: "Weekly performance analysis & focus scores",
      description: "Get a comprehensive breakdown of your productivity patterns, completed tasks, habit consistency, and areas for improvement compiled by your AI Coach.",
      howItWorks: "The tool aggregates task statuses, habit completion rates, and focus timer durations to generate a high-level summary and actionable performance recommendations.",
      benefits: [
        "Provides clear visibility into your weekly accomplishment rate.",
        "Delivers personalized insights based on your actual focus hours.",
        "Helps you set and track sustainable productivity goals."
      ]
    }
  };

  const handleOpenAIFeatureDetail = (featureKey: keyof typeof AI_FEATURES) => {
    setSelectedAIFeature(AI_FEATURES[featureKey]);
    setAiFeatureSheetOpen(true);
  };

  // Sync newTaskDate when add sheet is opened or selectedDate changes
  useEffect(() => {
    if (addSheetOpen) {
      setNewTaskDate(selectedDate);
    }
  }, [addSheetOpen, selectedDate]);

  // --- LOCAL STORAGE & SYNC ---
  useEffect(() => {
    // Load tasks
    const storedTasks = localStorage.getItem("lifesaver_tasks");
    if (storedTasks) {
      setTasks(JSON.parse(storedTasks));
    } else {
      setTasks(DEFAULT_TASKS);
      localStorage.setItem("lifesaver_tasks", JSON.stringify(DEFAULT_TASKS));
    }

    // Load habits
    const storedHabits = localStorage.getItem("lifesaver_habits");
    if (storedHabits) {
      setHabits(JSON.parse(storedHabits));
    } else {
      // Pre-populate last week with some random completion to show the gorgeous grid
      const initialHabits = DEFAULT_HABITS.map((h, index) => {
        const history: Record<string, boolean> = {};
        const today = new Date();
        for (let i = 1; i <= 7; i++) {
          const date = new Date();
          date.setDate(today.getDate() - i);
          const dateStr = date.toISOString().split("T")[0];
          history[dateStr] = Math.random() > 0.4;
        }
        return { ...h, history };
      });
      setHabits(initialHabits);
      localStorage.setItem("lifesaver_habits", JSON.stringify(initialHabits));
    }

    // Load extra states
    const storedMood = localStorage.getItem("lifesaver_mood");
    if (storedMood) setCurrentMood(JSON.parse(storedMood) as Mood);

    const storedAutopilot = localStorage.getItem("lifesaver_autopilot");
    if (storedAutopilot) setAutopilotEnabled(JSON.parse(storedAutopilot));

    const storedStreak = localStorage.getItem("lifesaver_streak");
    if (storedStreak) setStreak(JSON.parse(storedStreak));

    const storedProcGuard = localStorage.getItem("lifesaver_procguard");
    if (storedProcGuard) setProcrastinationGuardEnabled(JSON.parse(storedProcGuard));

    const storedDeadlinePlan = localStorage.getItem("lifesaver_deadlineplan");
    if (storedDeadlinePlan) setDeadlinePlannerEnabled(JSON.parse(storedDeadlinePlan));
  }, []);

  // Sync to localStorage
  const saveTasksToStorage = (updatedTasks: Task[]) => {
    setTasks(updatedTasks);
    localStorage.setItem("lifesaver_tasks", JSON.stringify(updatedTasks));
    calculateStreak(updatedTasks);
  };

  const saveHabitsToStorage = (updatedHabits: Habit[]) => {
    setHabits(updatedHabits);
    localStorage.setItem("lifesaver_habits", JSON.stringify(updatedHabits));
  };

  // Listen to network status changes
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Compute actual online status (factoring simulated offline toggle)
  const appOnline = isOnline && !forceOffline;

  // AI Insight fetching
  useEffect(() => {
    fetchAiInsight();
  }, [currentMood, appOnline]);

  const fetchAiInsight = async () => {
    setLoadingInsight(true);
    const pendingCount = tasks.filter((t) => !t.completed).length;
    const dateStr = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

    try {
      const res = await fetch("/api/gemini/insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mood: currentMood || "neutral",
          pendingCount,
          date: dateStr
        })
      });
      const data = await res.json();
      setAiInsight(data.insight);
    } catch (e) {
      // Offline fallback
      setAiInsight(
        currentMood === "Low energy"
          ? "Energy is low today. Tackle the small, light items to build your momentum slowly."
          : currentMood === "Stressed"
          ? "Take a deep breath. Focus strictly on your top 3 Urgent tasks right now."
          : `Tackle today with clarity. You have ${pendingCount} pending items waiting.`
      );
    } finally {
      setLoadingInsight(false);
    }
  };

  // Fetch Autopilot recommendations
  useEffect(() => {
    if (autopilotEnabled && appOnline) {
      fetchAutopilotSuggestions();
    }
  }, [autopilotEnabled, appOnline, tasks.length]);

  const fetchAutopilotSuggestions = async () => {
    setLoadingAutopilot(true);
    try {
      const res = await fetch("/api/gemini/autopilot-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks })
      });
      const data = await res.json();
      setAutopilotSuggestions(data.suggestions || []);
    } catch (e) {
      // offline/error fallback
      setAutopilotSuggestions([
        { id: "1", type: "Focus block", title: "Schedule 45m deep focus", desc: "Block calendar from 2 PM - 2:45 PM for critical tasks.", actionLabel: "Approve" },
        { id: "2", type: "Reschedule", title: "Defer non-urgent task", desc: "Push 'Review archives' to tomorrow to protect your energy.", actionLabel: "Approve" },
        { id: "3", type: "Draft", title: "Slack check-in draft", desc: "Drafted: 'Hi team, currently focusing on deliverables, will update soon.'", actionLabel: "Send" }
      ]);
    } finally {
      setLoadingAutopilot(false);
    }
  };

  // Generate Weekly Report
  const generateWeeklyReport = async () => {
    setLoadingReport(true);
    const completedTasks = tasks.filter((t) => t.completed);
    const pendingTasks = tasks.filter((t) => !t.completed);

    try {
      const res = await fetch("/api/gemini/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completedCount: completedTasks.length,
          pendingCount: pendingTasks.length,
          habitsStreak: streak,
          completedTaskNames: completedTasks.map((t) => t.name)
        })
      });
      const data = await res.json();
      setWeeklyReportText(data.report);
      setCurrentScreen("report");
    } catch (e) {
      setWeeklyReportText(`### Weekly Focus Report (Offline Cache)
      
      Excellent progress! This week you have checked off **${completedTasks.length}** tasks with **${pendingTasks.length}** remaining items.
      
      * **Mood Insights:** Sorting tasks by mood has helped you balance your energy peaks and troughs.
      * **Streak maintained:** Your current streak is **${streak} days**.
      
      *Actionable Tip:* Start tomorrow with one Deep Focus task before reading messages to keep your focus intact.`);
      setCurrentScreen("report");
    } finally {
      setLoadingReport(false);
    }
  };

  // Fetch AI task tips & explanation
  const fetchTaskTips = async (task: Task) => {
    setLoadingTips(true);
    setTaskTips(null);
    try {
      const res = await fetch("/api/gemini/task-tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskName: task.name,
          category: task.category,
          urgency: task.urgency,
          pushedCount: task.pushedCount || 0
        })
      });
      const data = await res.json();
      setTaskTips({
        explanation: data.explanation,
        tips: data.tips || []
      });
    } catch (e) {
      setTaskTips({
        explanation: `This task is classified under "${task.category || "General"}". Completing it will help keep your schedule clear.`,
        tips: [
          "Minimize external friction: Close unrelated tabs and put your phone on 'Do Not Disturb' mode.",
          "Micro-commit: Promise yourself to work on it for just 5 minutes. Often, getting started is the hardest barrier.",
          (task.pushedCount || 0) > 0 ? "You've postponed this task before. Try doing a very minor 1-minute subtask first to build momentum." : "Align your focus blocks with your natural peak energy times today."
        ]
      });
    } finally {
      setLoadingTips(false);
    }
  };

  const handleOpenTaskDetail = (task: Task) => {
    setSelectedTaskForDetail(task);
    setDetailSheetOpen(true);
    fetchTaskTips(task);
  };

  // Handle Mood reordering logic
  const handleMoodSelect = async (mood: Mood) => {
    setCurrentMood(mood);
    localStorage.setItem("lifesaver_mood", JSON.stringify(mood));

    if (!mood) {
      setMoodSortedReason(null);
      // Sort tasks normally: Urgent first, then Later Today
      const sorted = [...tasks].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.urgency === b.urgency) return a.time.localeCompare(b.time);
        return a.urgency === "Urgent" ? -1 : 1;
      });
      setTasks(sorted);
      return;
    }

    if (appOnline) {
      // Call Gemini for smart mood-based reorder
      try {
        const res = await fetch("/api/gemini/mood-reorder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tasks, mood })
        });
        const data = await res.json();

        if (data.success && data.taskIds) {
          // Reorder tasks based on taskIds array returned by Gemini
          const taskMap = new Map<string, Task>(tasks.map((t) => [t.id, t]));
          const reordered: Task[] = [];
          
          data.taskIds.forEach((id: string) => {
            const t = taskMap.get(id);
            if (t) {
              reordered.push(t);
              taskMap.delete(id);
            }
          });

          // Append any remaining tasks that Gemini missed
          taskMap.forEach((t) => reordered.push(t));

          setTasks(reordered);
          setMoodSortedReason(data.reason || `Task list adjusted for your ${mood} state.`);
          return;
        }
      } catch (e) {
        console.warn("Gemini mood sort failed, falling back to local sort logic.", e);
      }
    }

    // Local fallback/offline logic for mood-based reordering:
    // Low energy moves shallow tasks to top; Stressed reduces visible list to 3 must-dos only
    let sorted = [...tasks];
    if (mood === "Low energy") {
      sorted.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        // Move "Shallow" category to the absolute top
        const aVal = a.category === "Shallow" ? 0 : 1;
        const bVal = b.category === "Shallow" ? 0 : 1;
        if (aVal !== bVal) return aVal - bVal;
        return a.time.localeCompare(b.time);
      });
      setMoodSortedReason("Low energy mode: Shallow chores boosted to help you start simple.");
    } else if (mood === "Stressed") {
      // Move 3 must-dos/Urgent tasks to the top, others remain but we'll mark them as "hidden" or lower priority
      sorted.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const aVal = a.urgency === "Urgent" ? 0 : 1;
        const bVal = b.urgency === "Urgent" ? 0 : 1;
        if (aVal !== bVal) return aVal - bVal;
        return a.time.localeCompare(b.time);
      });
      setMoodSortedReason("Stressed mode: Streamlined to your top 3 must-do deliverables.");
    } else {
      // Focused / Okay: Sort Urgent -> Later Today
      sorted.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.urgency === b.urgency) return a.time.localeCompare(b.time);
        return a.urgency === "Urgent" ? -1 : 1;
      });
      setMoodSortedReason(null);
    }
    setTasks(sorted);
  };

  // Generate reverse planner micro-tasks
  const runReversePlanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseGoal.trim()) return;

    setGeneratingReverseTasks(true);
    try {
      const res = await fetch("/api/gemini/reverse-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: reverseGoal, deadline: reverseDeadline || "upcoming" })
      });
      const data = await res.json();
      
      if (data.tasks && data.tasks.length > 0) {
        // Add the generated tasks to today's list
        const newTasks: Task[] = data.tasks.map((t: any, idx: number) => ({
          id: `rev-${Date.now()}-${idx}`,
          name: t.name,
          completed: false,
          urgency: t.urgency || "Later Today",
          time: t.time || "10:00",
          date: new Date().toISOString().split("T")[0],
          pushedCount: 0,
          category: "Deep focus"
        }));

        const updated = [...newTasks, ...tasks];
        saveTasksToStorage(updated);
        setReverseGoal("");
        setReverseDeadline("");
        setCurrentScreen("tasks");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGeneratingReverseTasks(false);
    }
  };

  // --- TASK ACTIONS ---
  const handleAddTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTaskName.trim()) return;

    const newTask: Task = {
      id: `task-${Date.now()}`,
      name: newTaskName,
      completed: false,
      urgency: newTaskUrgency,
      time: newTaskTime,
      date: newTaskDate,
      pushedCount: 0,
      category: newTaskCategory
    };

    const updated = [newTask, ...tasks];
    saveTasksToStorage(updated);
    setNewTaskName("");
    setNewTaskCategory("General");
    setAddSheetOpen(false);
    setCurrentScreen("tasks");
  };

  const toggleTaskCompleted = (id: string) => {
    const todayStr = new Date().toISOString().split("T")[0];
    const updated = tasks.map((t) => {
      if (t.id === id) {
        const nextCompleted = !t.completed;
        const shouldUpdateDate = nextCompleted && t.date < todayStr;
        return {
          ...t,
          completed: nextCompleted,
          date: shouldUpdateDate ? todayStr : t.date
        };
      }
      return t;
    });
    saveTasksToStorage(updated);
  };

  const pushTaskTomorrow = (id: string) => {
    // Increment pushedCount and update date to tomorrow
    const updated = tasks.map((t) => {
      if (t.id === id) {
        const nextDay = new Date();
        nextDay.setDate(nextDay.getDate() + 1);
        return {
          ...t,
          pushedCount: t.pushedCount + 1,
          date: nextDay.toISOString().split("T")[0]
        };
      }
      return t;
    });
    saveTasksToStorage(updated);
  };

  const deleteTask = (id: string) => {
    const updated = tasks.filter((t) => t.id !== id);
    saveTasksToStorage(updated);
  };

  // Streak tracker logic
  const calculateStreak = (taskList: Task[]) => {
    // Simply check if at least one task is completed today. If yes, preserve/add to streak
    const hasCompletedToday = taskList.some(
      (t) => t.completed && t.date === new Date().toISOString().split("T")[0]
    );
    let currentStreak = streak;
    if (hasCompletedToday && streak < 4) {
      currentStreak = streak + 1;
    }
    setStreak(currentStreak);
    localStorage.setItem("lifesaver_streak", JSON.stringify(currentStreak));
  };

  // --- HABIT GRID LOGIC ---
  const toggleHabitDay = (habitId: string, dateStr: string) => {
    const updated = habits.map((h) => {
      if (h.id === habitId) {
        const history = { ...h.history };
        history[dateStr] = !history[dateStr];
        return { ...h, history };
      }
      return h;
    });
    saveHabitsToStorage(updated);
  };

  // Add new habit
  const handleAddHabit = (name: string) => {
    if (!name.trim()) return;
    const newHabit: Habit = {
      id: `habit-${Date.now()}`,
      name,
      history: {}
    };
    const updated = [...habits, newHabit];
    saveHabitsToStorage(updated);
  };

  // --- POMODORO TIMER LOGIC ---
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            // Timer expired
            handleTimerComplete();
            return 0;
          }
          return prev - (fastTimerMode ? 40 : 1); // Speed up in fast-mode
        });
      }, 1000);
    } else {
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerPhase, fastTimerMode]);

  const handleTimerComplete = () => {
    setIsTimerRunning(false);
    if (timerPhase === "focus") {
      // Completed focus session
      setCompletedSessions((prev) => {
        const next = Math.min(prev + 1, 4);
        if (next === 4) {
          // Play complete sound or trigger streak achievement
        }
        return next;
      });
      // Switch to break
      setTimerPhase("break");
      setTimerSeconds(5 * 60);
      alert("Great job! Focus session completed. Take a 5-minute break.");
    } else {
      // Completed break
      setTimerPhase("focus");
      setTimerSeconds(25 * 60);
      alert("Break is over. Ready to focus again?");
    }
  };

  const skipTimer = () => {
    if (timerPhase === "focus") {
      setTimerPhase("break");
      setTimerSeconds(5 * 60);
    } else {
      setTimerPhase("focus");
      setTimerSeconds(25 * 60);
    }
    setIsTimerRunning(false);
  };

  const resetTimer = () => {
    setIsTimerRunning(false);
    setTimerPhase("focus");
    setTimerSeconds(25 * 60);
  };

  // --- SPEECH RECOGNITION (Web Speech API) ---
  const startVoiceInput = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError("Speech recognition not supported on this browser.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
      setSpeechError(null);
    };

    rec.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setNewTaskName(text);
    };

    rec.onerror = (e: any) => {
      console.error(e);
      setSpeechError("Failed to recognize voice. Try speaking again.");
    };

    rec.onend = () => {
      setIsListening(false);
    };

    rec.start();
  };

  // Get date helper for rendering
  const getTodayDateString = () => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric"
    });
  };

  // Get past 7 dates helper
  const getPast7Days = () => {
    const list = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      list.push({
        dateStr: d.toISOString().split("T")[0],
        label: d.toLocaleDateString("en-US", { weekday: "narrow" })
      });
    }
    return list;
  };

  // Get next 7 dates for the calendar strip starting from today
  const getCalendarDays = () => {
    const list = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      list.push({
        dateStr: d.toISOString().split("T")[0],
        dayLabel: d.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: d.getDate()
      });
    }
    return list;
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 antialiased">
      {/* 360px Mobile-first view frame container */}
      <div className="w-full max-w-[360px] h-[720px] bg-slate-50 text-slate-800 rounded-[32px] shadow-2xl relative overflow-hidden border border-slate-200/50 flex flex-col font-sans">
        
        {/* Offline Banner Indicator */}
        {!appOnline && (
          <div className="bg-amber-100 text-amber-800 text-xs py-1 px-3 flex items-center justify-center gap-1.5 font-medium border-b border-amber-200 animate-pulse z-40">
            <WifiOff size={13} className="text-amber-700" />
            <span>Offline mode. AI suggestions disabled.</span>
          </div>
        )}

        {/* Status Bar Mockup */}
        <div className="px-5 pt-3 pb-1 flex justify-between items-center text-[11px] font-medium text-slate-400 select-none bg-slate-50">
          <span>9:41 AM</span>
          <div className="flex items-center gap-1.5">
            {appOnline ? <Wifi size={12} className="text-emerald-500" /> : <WifiOff size={12} className="text-amber-500" />}
            <span className="w-4 h-2 rounded-sm border border-slate-400 p-0.5 flex items-center">
              <span className="h-full w-2.5 bg-slate-500 rounded-2xs"></span>
            </span>
          </div>
        </div>

        {/* App Header */}
        <div className="px-4 py-2 flex items-center justify-between border-b border-slate-100 bg-white">
          <button
            id="btn-hamburger"
            onClick={() => setDrawerOpen(true)}
            className="p-1.5 rounded-full hover:bg-slate-100 transition-colors"
          >
            <Menu size={20} className="text-slate-600" />
          </button>
          
          <div className="flex items-center gap-1">
            <span className="font-bold text-slate-900 text-base tracking-tight">LifeSaver</span>
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold">
              <TrendingUp size={11} />
              <span>{streak}d streak</span>
            </div>
          </div>
        </div>

        {/* Screen Content Wrapper */}
        <div className="flex-1 overflow-y-auto px-4 py-4 relative bg-slate-50/50">
          
          <AnimatePresence mode="wait">
            
            {/* 1. HOME SCREEN */}
            {currentScreen === "home" && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {/* Greeting Header */}
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-indigo-600 tracking-wide uppercase">{getTodayDateString()}</p>
                  <h1 className="text-xl font-bold text-slate-800">Hello, Yash</h1>
                  <p className="text-xs text-slate-500">
                    You have <span className="font-semibold text-indigo-500">{tasks.filter(t => !t.completed && t.date <= new Date().toISOString().split("T")[0]).length} pending</span> tasks today.
                  </p>
                </div>

                {/* Mood Selector Row */}
                <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <button 
                      onClick={() => handleOpenAIFeatureDetail("moodReordering")}
                      className="text-xs font-semibold text-slate-600 flex items-center gap-1 hover:text-indigo-600 transition-colors cursor-pointer group"
                    >
                      <span>Current Mood Check-in</span>
                      <Info size={11} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                    </button>
                    {currentMood && (
                      <button 
                        onClick={() => handleMoodSelect(null)}
                        className="text-[10px] text-indigo-500 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(["Focused", "Okay", "Low energy", "Stressed"] as Mood[]).map((m) => {
                      const isActive = currentMood === m;
                      return (
                        <button
                          key={m}
                          onClick={() => handleMoodSelect(m)}
                          className={`py-2 px-1 rounded-xl text-[10px] font-medium border transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
                            isActive
                              ? "bg-indigo-500 text-white border-indigo-500 shadow-sm"
                              : "bg-slate-50 text-slate-600 border-slate-200/60 hover:bg-slate-100"
                          }`}
                        >
                          <Zap size={12} className={isActive ? "text-white" : "text-indigo-400"} />
                          <span className="truncate w-full">{m}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mood sorted reason alert */}
                {moodSortedReason && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100/50 text-[11px] text-indigo-800 font-medium flex items-start gap-1.5"
                  >
                    <Sparkles size={13} className="text-indigo-500 shrink-0 mt-0.5 animate-pulse" />
                    <span>{moodSortedReason}</span>
                  </motion.div>
                )}

                {/* AI Insight Nudge Card */}
                <div className="bg-radial from-indigo-500 to-indigo-600 text-white p-4 rounded-2xl shadow-sm border border-indigo-600 relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-10">
                    <Brain size={120} />
                  </div>
                  <div className="flex justify-between items-start">
                    <button 
                      onClick={() => handleOpenAIFeatureDetail("nudges")}
                      className="flex items-center gap-1 bg-white/10 hover:bg-white/20 transition-all px-2.5 py-0.5 rounded-full mb-2 cursor-pointer group text-left"
                    >
                      <Brain size={11} className="text-indigo-100" />
                      <span className="text-[9px] uppercase tracking-wider font-semibold text-indigo-50 flex items-center gap-0.5">
                        AI Insight Companion
                        <Info size={10} className="text-indigo-200 group-hover:text-white transition-colors" />
                      </span>
                    </button>
                    {loadingInsight && <RotateCw size={12} className="animate-spin text-indigo-200" />}
                  </div>
                  <p className="text-xs leading-relaxed font-light mt-1">
                    "{aiInsight}"
                  </p>
                </div>

                {/* Quick Task Highlight Overview */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 px-1">Top Focus Task Today</p>
                  {tasks.filter(t => !t.completed && t.date <= new Date().toISOString().split("T")[0]).slice(0, 1).map((task) => (
                    <div 
                      key={task.id}
                      onClick={() => handleOpenTaskDetail(task)}
                      className="bg-white p-3 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:shadow-xs transition-all flex items-center justify-between cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-2 h-2 rounded-full ${task.urgency === "Urgent" ? "bg-rose-500" : "bg-amber-400"}`}></div>
                        <div>
                          <p className="text-xs font-medium text-slate-800 group-hover:text-indigo-600 transition-colors">{task.name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Clock size={10} className="text-slate-400" />
                            <span className="text-[10px] text-slate-400">{task.time}</span>
                            <span className="text-[10px] bg-slate-100 text-slate-500 px-1 rounded-sm">{task.category}</span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-slate-400" />
                    </div>
                  ))}
                  {tasks.filter(t => !t.completed && t.date <= new Date().toISOString().split("T")[0]).length === 0 && (
                    <div className="bg-slate-100/50 border border-dashed border-slate-200 p-4 rounded-2xl text-center">
                      <p className="text-xs text-slate-400 font-medium">All tasks cleared for today!</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* 2. TASK LIST SCREEN */}
            {currentScreen === "tasks" && (() => {
              const todayStr = new Date().toISOString().split("T")[0];
              const visibleTasks = tasks.filter(t => {
                if (t.completed) {
                  return t.date === selectedDate;
                } else {
                  if (selectedDate === todayStr) {
                    return t.date <= todayStr;
                  } else {
                    return t.date === selectedDate;
                  }
                }
              });
              const isTodaySelected = selectedDate === todayStr;

              return (
                <motion.div
                  key="tasks"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  {/* Header Row */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1">
                      <h2 className="text-base font-bold text-slate-800">
                        {isTodaySelected ? "Today's Schedule" : new Date(selectedDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) + "'s Schedule"}
                      </h2>
                      {/* Arbitrary Calendar Date Picker Overlaid Button */}
                      <div className="relative p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer flex items-center justify-center shrink-0">
                        <Calendar size={14} />
                        <input
                          type="date"
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        />
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
                      {visibleTasks.filter(t => t.completed).length}/{visibleTasks.length} Done
                    </div>
                  </div>

                  {/* Horizontal 7-day strip */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1 select-none scrollbar-none shrink-0">
                    {getCalendarDays().map((day) => {
                      const isSelected = day.dateStr === selectedDate;
                      const isToday = day.dateStr === todayStr;
                      const hasTasks = tasks.some(t => t.date === day.dateStr);
                      return (
                        <button
                          key={day.dateStr}
                          onClick={() => setSelectedDate(day.dateStr)}
                          className={`flex flex-col items-center justify-center min-w-[40px] h-[54px] rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100"
                              : isToday
                              ? "bg-indigo-50 border-indigo-100/60 text-indigo-600 font-semibold"
                              : "bg-white border-slate-200/50 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <span className={`text-[8px] uppercase tracking-wider font-semibold ${isSelected ? "text-indigo-100" : isToday ? "text-indigo-500" : "text-slate-400"}`}>
                            {day.dayLabel}
                          </span>
                          <span className="text-xs font-bold mt-0.5">{day.dayNum}</span>
                          {hasTasks && (
                            <div className={`w-1 h-1 rounded-full mt-1 ${isSelected ? "bg-white" : "bg-indigo-500"}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Mood sorted alert badge */}
                  {currentMood && (
                    <div className="bg-indigo-50 border border-indigo-100/40 text-indigo-700 p-2 rounded-xl text-[10px] flex items-center justify-between gap-1 font-medium">
                      <span className="truncate">Filter active: Mood ({currentMood}) reordering applied.</span>
                      <button onClick={() => handleMoodSelect(null)} className="text-indigo-500 underline uppercase text-[9px] shrink-0 font-bold">Clear</button>
                    </div>
                  )}

                  {/* Tasks List Content */}
                  <div className="space-y-3.5 pb-20">
                    {/* Category Sections: Urgent, Procrastination Alert, Later Today, Done */}
                    
                    {/* Procrastination Alert Section */}
                    {procrastinationGuardEnabled && visibleTasks.some(t => !t.completed && t.pushedCount >= 3) && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-rose-500 tracking-wider uppercase px-1 flex items-center gap-1">
                          <AlertTriangle size={11} /> Procrastination Alert
                        </p>
                        <div className="space-y-1.5">
                          {visibleTasks.filter(t => !t.completed && t.pushedCount >= 3).map((task) => (
                            <div
                              key={task.id}
                              className="bg-white p-2.5 rounded-full border-2 border-rose-300 hover:border-rose-400 shadow-sm flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 overflow-hidden flex-1">
                                <button
                                  onClick={() => toggleTaskCompleted(task.id)}
                                  className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center hover:bg-slate-50 hover:border-indigo-400 shrink-0"
                                >
                                  {task.completed && <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />}
                                </button>
                                <div className="truncate flex-1 cursor-pointer group/title" onClick={() => handleOpenTaskDetail(task)}>
                                  <span className="text-[11px] font-semibold text-slate-800 block truncate group-hover/title:text-indigo-600 transition-colors">{task.name}</span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="bg-rose-100 text-rose-800 text-[8px] font-bold px-1.5 py-0.25 rounded-full">Pushed {task.pushedCount}×</span>
                                    <span className="text-[9px] text-slate-400">{task.time}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={() => pushTaskTomorrow(task.id)}
                                  title="Push to Tomorrow"
                                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                  <History size={13} />
                                </button>
                                <button
                                  onClick={() => deleteTask(task.id)}
                                  className="p-1.5 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Urgent Section */}
                    {visibleTasks.some(t => !t.completed && t.urgency === "Urgent" && (t.pushedCount < 3 || !procrastinationGuardEnabled)) && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-rose-500 tracking-wider uppercase px-1">Urgent Priorities</p>
                        <div className="space-y-1.5">
                          {visibleTasks.filter(t => !t.completed && t.urgency === "Urgent" && (t.pushedCount < 3 || !procrastinationGuardEnabled)).map((task) => (
                            <div
                              key={task.id}
                              className="bg-white p-2.5 rounded-full border border-slate-100 hover:border-slate-200 hover:shadow-xs transition-all flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 overflow-hidden flex-1">
                                <button
                                  onClick={() => toggleTaskCompleted(task.id)}
                                  className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center hover:bg-slate-50 hover:border-indigo-400 shrink-0"
                                >
                                  {task.completed && <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />}
                                </button>
                                <div className="truncate flex-1 cursor-pointer group/title" onClick={() => handleOpenTaskDetail(task)}>
                                  <span className="text-[11px] font-medium text-slate-800 block truncate group-hover/title:text-indigo-600 transition-colors">{task.name}</span>
                                  <div className="flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div>
                                    <span className="text-[9px] text-slate-400">{task.time}</span>
                                    <span className="text-[9px] bg-slate-100 text-slate-500 px-1 rounded-sm">{task.category}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={() => pushTaskTomorrow(task.id)}
                                  title="Push to Tomorrow"
                                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                  <History size={13} />
                                </button>
                                <button
                                  onClick={() => deleteTask(task.id)}
                                  className="p-1.5 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Later Today Section */}
                    {visibleTasks.some(t => !t.completed && t.urgency === "Later Today" && (t.pushedCount < 3 || !procrastinationGuardEnabled)) && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-1">Later Today</p>
                        <div className="space-y-1.5">
                          {visibleTasks.filter(t => !t.completed && t.urgency === "Later Today" && (t.pushedCount < 3 || !procrastinationGuardEnabled)).map((task) => (
                            <div
                              key={task.id}
                              className="bg-white p-2.5 rounded-full border border-slate-100 hover:border-slate-200 hover:shadow-xs transition-all flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 overflow-hidden flex-1">
                                <button
                                  onClick={() => toggleTaskCompleted(task.id)}
                                  className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center hover:bg-slate-50 hover:border-indigo-400 shrink-0"
                                >
                                  {task.completed && <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />}
                                </button>
                                <div className="truncate flex-1 cursor-pointer group/title" onClick={() => handleOpenTaskDetail(task)}>
                                  <span className="text-[11px] font-medium text-slate-800 block truncate group-hover/title:text-indigo-600 transition-colors">{task.name}</span>
                                  <div className="flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-amber-400"></div>
                                    <span className="text-[9px] text-slate-400">{task.time}</span>
                                    <span className="text-[9px] bg-slate-100 text-slate-500 px-1 rounded-sm">{task.category}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={() => pushTaskTomorrow(task.id)}
                                  title="Push to Tomorrow"
                                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                  <History size={13} />
                                </button>
                                <button
                                  onClick={() => deleteTask(task.id)}
                                  className="p-1.5 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Done Section */}
                    {visibleTasks.some(t => t.completed) && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-emerald-600 tracking-wider uppercase px-1">Done</p>
                        <div className="space-y-1.5">
                          {visibleTasks.filter(t => t.completed).map((task) => (
                            <div
                              key={task.id}
                              className="bg-slate-100/50 p-2.5 rounded-full border border-slate-200/50 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 overflow-hidden flex-1 opacity-60">
                                <button
                                  onClick={() => toggleTaskCompleted(task.id)}
                                  className="w-5 h-5 rounded-full border-2 border-emerald-500 flex items-center justify-center bg-emerald-50 shrink-0"
                                >
                                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                </button>
                                <div className="truncate flex-1 cursor-pointer group/title" onClick={() => handleOpenTaskDetail(task)}>
                                  <span className="text-[11px] font-medium text-slate-500 line-through block truncate group-hover/title:text-indigo-600 transition-colors">{task.name}</span>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                    <span className="text-[9px] text-slate-400">Done</span>
                                  </div>
                                </div>
                              </div>
                              <div className="shrink-0">
                                <button
                                  onClick={() => deleteTask(task.id)}
                                  className="p-1.5 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Empty state */}
                    {visibleTasks.length === 0 && (
                      <div className="bg-slate-100/50 border border-dashed border-slate-200 py-10 text-center rounded-2xl">
                        <CheckCircle size={32} className="text-slate-300 mx-auto mb-2" />
                        <p className="text-xs text-slate-500 font-medium">No tasks scheduled for this day.</p>
                        <p className="text-[10px] text-slate-400 mt-1">Tap the Add button below to schedule one!</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })()}

            {/* 3. AUTOPILOT SCREEN */}
            {currentScreen === "autopilot" && (
              <motion.div
                key="autopilot"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {/* Mode Toggle Capsule */}
                <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
                  <button
                    onClick={() => handleOpenAIFeatureDetail("autopilot")}
                    className="flex items-center gap-2 text-left group hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-100 transition-colors">
                      <Brain size={16} />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        <span>Autopilot Companion</span>
                        <Info size={11} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                      </h3>
                      <p className="text-[9px] text-slate-400">Delegate planning suggestions</p>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setAutopilotEnabled(!autopilotEnabled);
                      localStorage.setItem("lifesaver_autopilot", JSON.stringify(!autopilotEnabled));
                    }}
                    className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer ${
                      autopilotEnabled ? "bg-indigo-500 flex justify-end" : "bg-slate-200 flex justify-start"
                    }`}
                  >
                    <motion.div layout className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </button>
                </div>

                {/* Sub features Toggles */}
                <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-xs space-y-2.5">
                  <p className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Active AI Protocols</p>
                  
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => handleOpenAIFeatureDetail("procrastination")}
                      className="text-left group cursor-pointer"
                    >
                      <span className="text-xs font-medium text-slate-700 flex items-center gap-1 group-hover:text-indigo-600 transition-colors">
                        <span>Procrastination guard</span>
                        <Info size={10} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                      </span>
                      <span className="text-[9px] text-slate-400 block">Flags repeated delays automatically</span>
                    </button>
                    <button
                      onClick={() => {
                        setProcrastinationGuardEnabled(!procrastinationGuardEnabled);
                        localStorage.setItem("lifesaver_procguard", JSON.stringify(!procrastinationGuardEnabled));
                      }}
                      className={`w-9 h-5 rounded-full p-0.5 transition-all ${
                        procrastinationGuardEnabled ? "bg-indigo-500 flex justify-end" : "bg-slate-200 flex justify-start"
                      }`}
                    >
                      <div className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <button
                      onClick={() => handleOpenAIFeatureDetail("reversePlanner")}
                      className="text-left group cursor-pointer"
                    >
                      <span className="text-xs font-medium text-slate-700 flex items-center gap-1 group-hover:text-indigo-600 transition-colors">
                        <span>Deadline reverse-planner</span>
                        <Info size={10} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                      </span>
                      <span className="text-[9px] text-slate-400 block">AI micro-task split protocol</span>
                    </button>
                    <button
                      onClick={() => {
                        setDeadlinePlannerEnabled(!deadlinePlannerEnabled);
                        localStorage.setItem("lifesaver_deadlineplan", JSON.stringify(!deadlinePlannerEnabled));
                      }}
                      className={`w-9 h-5 rounded-full p-0.5 transition-all ${
                        deadlinePlannerEnabled ? "bg-indigo-500 flex justify-end" : "bg-slate-200 flex justify-start"
                      }`}
                    >
                      <div className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>
                </div>

                {/* Autopilot Suggested Cards */}
                {autopilotEnabled && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center px-1">
                      <p className="text-[10px] font-semibold text-indigo-600 tracking-wider uppercase flex items-center gap-1">
                        <Sparkles size={11} className="animate-pulse" /> AI Autopilot recommendations
                      </p>
                      {appOnline && (
                        <button onClick={fetchAutopilotSuggestions} className="text-[10px] text-slate-400 flex items-center gap-0.5 hover:text-slate-600">
                          <RotateCw size={10} className={loadingAutopilot ? "animate-spin" : ""} /> Refresh
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {autopilotSuggestions.map((s) => {
                        const isApproved = s.approved;
                        const isRejected = s.rejected;

                        return (
                          <div
                            key={s.id}
                            className={`p-3 rounded-2xl bg-white border shadow-2xs transition-all relative ${
                              isApproved ? "border-emerald-200 bg-emerald-50/20" : isRejected ? "border-slate-200 bg-slate-50/50 opacity-40" : "border-slate-100"
                            }`}
                          >
                            <span className="text-[8px] uppercase tracking-wider font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded-sm">{s.type}</span>
                            <h4 className="text-xs font-bold text-slate-800 mt-1.5">{s.title}</h4>
                            <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{s.desc}</p>
                            
                            <div className="flex justify-end gap-1.5 mt-3">
                              {!isApproved && !isRejected ? (
                                <>
                                  <button
                                    onClick={() => {
                                      setAutopilotSuggestions(prev =>
                                        prev.map(item => item.id === s.id ? { ...item, rejected: true } : item)
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-full border border-slate-200 text-slate-400 text-[10px] font-medium hover:bg-slate-50 cursor-pointer"
                                  >
                                    Dismiss
                                  </button>
                                  <button
                                    onClick={() => {
                                      setAutopilotSuggestions(prev =>
                                        prev.map(item => item.id === s.id ? { ...item, approved: true } : item)
                                      );
                                      if (s.type === "Focus block") {
                                        // Auto-inject a focus task
                                        const t: Task = {
                                          id: `task-${Date.now()}`,
                                          name: s.title,
                                          completed: false,
                                          urgency: "Urgent",
                                          time: "14:00",
                                          date: new Date().toISOString().split("T")[0],
                                          pushedCount: 0,
                                          category: "Deep focus"
                                        };
                                        saveTasksToStorage([t, ...tasks]);
                                      }
                                    }}
                                    className="px-3 py-1 rounded-full bg-indigo-500 text-white text-[10px] font-medium shadow-sm hover:bg-indigo-600 cursor-pointer"
                                  >
                                    {s.actionLabel}
                                  </button>
                                </>
                              ) : (
                                <span className={`text-[10px] font-semibold ${isApproved ? "text-emerald-600" : "text-slate-400"}`}>
                                  {isApproved ? "Approved & Applied" : "Dismissed"}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Deadline Planner input UI */}
                {deadlinePlannerEnabled && (
                  <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-3">
                    <p className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Deadline reverse-planner</p>
                    <form onSubmit={runReversePlanner} className="space-y-3">
                      <div>
                        <label className="text-[9px] text-slate-400 block mb-1">FINAL GOAL</label>
                        <input
                          type="text"
                          required
                          value={reverseGoal}
                          onChange={(e) => setReverseGoal(e.target.value)}
                          placeholder="e.g. Launch product beta"
                          className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-slate-400 block mb-1">DEADLINE</label>
                        <input
                          type="date"
                          required
                          value={reverseDeadline}
                          onChange={(e) => setReverseDeadline(e.target.value)}
                          className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-indigo-500"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={generatingReverseTasks}
                        className="w-full py-2 bg-slate-900 text-white text-xs font-semibold rounded-full hover:bg-black transition-all flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                      >
                        {generatingReverseTasks ? (
                          <>
                            <RotateCw size={12} className="animate-spin" />
                            <span>Formulating Micro-tasks...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} className="text-indigo-400" />
                            <span>Split into Daily micro-tasks</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                )}
              </motion.div>
            )}

            {/* 4. FOCUS MODE SCREEN */}
            {currentScreen === "focus" && (
              <motion.div
                key="focus"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col items-center justify-center space-y-6 min-h-[500px]"
              >
                {/* Active Task Name */}
                <div className="text-center space-y-1.5 w-full px-4">
                  <span className="text-[10px] font-bold text-indigo-500 tracking-wider uppercase">ACTIVE FOCUS TASK</span>
                  
                  {focusTask ? (
                    <h2 className="text-base font-bold text-slate-800 line-clamp-2 bg-white px-4 py-2.5 rounded-full border border-slate-100 shadow-2xs">
                      {focusTask.name}
                    </h2>
                  ) : (
                    <div className="w-full">
                      <select
                        onChange={(e) => {
                          const matched = tasks.find(t => t.id === e.target.value);
                          if (matched) setFocusTask(matched);
                        }}
                        className="w-full text-xs p-2.5 rounded-full bg-white border border-slate-200 font-semibold focus:outline-none"
                      >
                        <option value="">-- Choose a task to focus on --</option>
                        {tasks.filter(t => !t.completed).map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Pomodoro Circular Ring */}
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    {/* Ring background */}
                    <circle
                      cx="96"
                      cy="96"
                      r="80"
                      className="stroke-slate-200 fill-transparent"
                      strokeWidth="6"
                    />
                    {/* Dynamic Ring filler */}
                    <circle
                      cx="96"
                      cy="96"
                      r="80"
                      className={`stroke-indigo-500 fill-transparent transition-all duration-1000 ${timerPhase === "break" ? "stroke-emerald-400" : "stroke-indigo-500"}`}
                      strokeWidth="6"
                      strokeDasharray={2 * Math.PI * 80}
                      strokeDashoffset={
                        2 * Math.PI * 80 * (1 - timerSeconds / (timerPhase === "focus" ? 25 * 60 : 5 * 60))
                      }
                      strokeLinecap="round"
                    />
                  </svg>
                  
                  {/* Digital countdown time inside ring */}
                  <div className="absolute flex flex-col items-center">
                    <span className="text-3xl font-bold text-slate-800 tracking-tight font-mono">
                      {Math.floor(timerSeconds / 60).toString().padStart(2, "0")}:
                      {(timerSeconds % 60).toString().padStart(2, "0")}
                    </span>
                    <span className={`text-[10px] uppercase tracking-widest font-bold mt-1 ${timerPhase === "break" ? "text-emerald-500" : "text-indigo-500"}`}>
                      {timerPhase === "break" ? "Break Cycle" : "Focus Cycle"}
                    </span>
                  </div>
                </div>

                {/* Session dots indicators */}
                <div className="space-y-1 text-center">
                  <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400">SESSION DOTS (COMPLETED)</p>
                  <div className="flex gap-2 justify-center">
                    {[1, 2, 3, 4].map((dot) => {
                      const filled = completedSessions >= dot;
                      return (
                        <div
                          key={dot}
                          className={`w-3.5 h-3.5 rounded-full transition-all ${
                            filled ? "bg-indigo-500 scale-110 shadow-sm" : "border-2 border-slate-300 bg-slate-50"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Controls pill bar */}
                <div className="flex gap-4 items-center bg-white py-2 px-6 rounded-full border border-slate-200/50 shadow-sm">
                  <button
                    onClick={resetTimer}
                    className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    title="Reset"
                  >
                    <RotateCcw size={16} />
                  </button>
                  <button
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className="w-12 h-12 rounded-full bg-slate-900 hover:bg-black text-white flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer"
                  >
                    {isTimerRunning ? <Pause size={18} /> : <Play size={18} className="translate-x-0.5" />}
                  </button>
                  <button
                    onClick={skipTimer}
                    className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    title="Skip Cycle"
                  >
                    <SkipForward size={16} />
                  </button>
                </div>

                {/* Speed-up simulation toggle */}
                <button
                  onClick={() => setFastTimerMode(!fastTimerMode)}
                  className={`text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border transition-all ${
                    fastTimerMode ? "bg-amber-100 text-amber-800 border-amber-300" : "bg-slate-100 text-slate-400 border-slate-200"
                  }`}
                >
                  ⏱️ 40x Fast Speed {fastTimerMode ? "ON" : "OFF"}
                </button>
              </motion.div>
            )}

            {/* 5. HABITS GRID SCREEN */}
            {currentScreen === "habits" && (
              <motion.div
                key="habits"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="flex justify-between items-center">
                  <h2 className="text-base font-bold text-slate-800">Habit Streaks</h2>
                  <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-medium">Last 7 Days</span>
                </div>

                {/* Habit Tracker Rows */}
                <div className="space-y-3">
                  {habits.map((habit) => {
                    const past7 = getPast7Days();
                    return (
                      <div key={habit.id} className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs space-y-2.5">
                        <div className="flex justify-between items-center">
                          <h4 className="text-xs font-bold text-slate-800">{habit.name}</h4>
                          <span className="text-[9px] text-indigo-500 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full">
                            {Object.values(habit.history).filter(Boolean).length} done
                          </span>
                        </div>
                        
                        {/* 7-day dot grid */}
                        <div className="grid grid-cols-7 gap-2">
                          {past7.map(({ dateStr, label }) => {
                            const completed = habit.history[dateStr] === true;
                            return (
                              <button
                                key={dateStr}
                                onClick={() => toggleHabitDay(habit.id, dateStr)}
                                className={`flex flex-col items-center gap-1 py-1 px-0.5 rounded-lg border transition-all cursor-pointer ${
                                  completed
                                    ? "bg-indigo-500 text-white border-indigo-500 shadow-sm"
                                    : "bg-slate-50 border-slate-200/50 text-slate-400 hover:bg-slate-100"
                                }`}
                              >
                                <span className={`text-[8px] font-bold uppercase`}>{label}</span>
                                <div className={`w-2.5 h-2.5 rounded-full ${completed ? "bg-white" : "bg-slate-300"}`} />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add Custom Habit Form */}
                <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-xs">
                  <p className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase mb-2">Track New Habit</p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.target as HTMLFormElement;
                      const input = form.elements.namedItem("habitName") as HTMLInputElement;
                      handleAddHabit(input.value);
                      form.reset();
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      name="habitName"
                      required
                      placeholder="e.g. Read physical books"
                      className="flex-1 text-xs p-2 rounded-xl border border-slate-200 focus:outline-indigo-500"
                    />
                    <button
                      type="submit"
                      className="px-3 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-black cursor-pointer"
                    >
                      Add
                    </button>
                  </form>
                </div>
              </motion.div>
            )}

            {/* 6. WEEKLY FOCUS REPORT SCREEN */}
            {currentScreen === "report" && (
              <motion.div
                key="report"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Award className="text-indigo-500" size={20} />
                  <h2 className="text-base font-bold text-slate-800 font-sans">Weekly Productivity Assessment</h2>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3 font-sans text-xs text-slate-600 leading-relaxed max-h-[480px] overflow-y-auto">
                  {/* Minimalistic dynamic report parsing */}
                  {weeklyReportText.split("\n").map((line, idx) => {
                    if (line.startsWith("###")) {
                      return <h3 key={idx} className="text-sm font-bold text-slate-900 mt-2 mb-1 border-b border-slate-100 pb-1">{line.replace("###", "").trim()}</h3>;
                    }
                    if (line.startsWith("**")) {
                      return <strong key={idx} className="block text-slate-800 font-semibold mt-1">{line.replace(/\*\*/g, "").trim()}</strong>;
                    }
                    if (line.startsWith("*")) {
                      return <li key={idx} className="list-disc ml-3.5 my-1 text-slate-600">{line.replace(/\*/, "").trim()}</li>;
                    }
                    return <p key={idx} className="mb-2 text-slate-600 font-light">{line}</p>;
                  })}
                </div>

                <button
                  onClick={() => setCurrentScreen("home")}
                  className="w-full py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-full hover:bg-black transition-all flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                >
                  Return to Dashboard
                </button>
              </motion.div>
            )}

          </AnimatePresence>

        </div>

        {/* BOTTOM PILL FLOATING CAPSULES NAVIGATION (SCREEN DYNAMIC) */}
        {currentScreen !== "focus" && (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-full max-w-[310px] flex gap-2 justify-center z-30 pointer-events-none">
            
            {currentScreen === "home" ? (
              <>
                <button
                  onClick={() => setAddSheetOpen(true)}
                  className="flex-1 py-2.5 px-4 rounded-full bg-slate-900 hover:bg-black text-white text-xs font-semibold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-1.5 border border-slate-800 cursor-pointer pointer-events-auto active:scale-95"
                >
                  <Plus size={14} />
                  <span>Add Task</span>
                </button>
                <button
                  onClick={() => setCurrentScreen("tasks")}
                  className="flex-1 py-2.5 px-4 rounded-full bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-1.5 border border-slate-200/80 cursor-pointer pointer-events-auto active:scale-95"
                >
                  <Calendar size={13} className="text-slate-500" />
                  <span>Today</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    const focusable = tasks.find(t => !t.completed);
                    setFocusTask(focusable || null);
                    setCurrentScreen("focus");
                  }}
                  className="flex-1 py-2.5 px-3 rounded-full bg-white hover:bg-slate-50 text-slate-800 text-[11px] font-semibold shadow-lg border border-slate-200/80 flex items-center justify-center gap-1 cursor-pointer pointer-events-auto active:scale-95"
                >
                  <Clock size={12} className="text-indigo-500" />
                  <span>Focus mode</span>
                </button>
                <button
                  onClick={() => setCurrentScreen("autopilot")}
                  className="flex-1 py-2.5 px-3 rounded-full bg-white hover:bg-slate-50 text-slate-800 text-[11px] font-semibold shadow-lg border border-slate-200/80 flex items-center justify-center gap-1 cursor-pointer pointer-events-auto active:scale-95"
                >
                  <Brain size={12} className="text-indigo-500" />
                  <span>Autopilot</span>
                </button>
                <button
                  onClick={() => setAddSheetOpen(true)}
                  className="w-10 h-10 rounded-full bg-slate-900 hover:bg-black text-white shadow-lg flex items-center justify-center border border-slate-800 cursor-pointer pointer-events-auto active:scale-95"
                  title="Add Task"
                >
                  <Plus size={16} />
                </button>
              </>
            )}

          </div>
        )}

        {/* 4 DOT INDICATOR (FOR EXITING FOCUS MODE ONLY) */}
        {currentScreen === "focus" && (
          <button
            onClick={() => setCurrentScreen("tasks")}
            className="absolute top-12 right-4 w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 cursor-pointer z-35"
            title="Exit Focus Mode"
          >
            <X size={16} />
          </button>
        )}

        {/* EXPANDABLE DRAWER MENU OVERLAY */}
        <AnimatePresence>
          {drawerOpen && (
            <>
              {/* Overlay background */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawerOpen(false)}
                className="absolute inset-0 bg-black z-45"
              />
              {/* Drawer Container */}
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="absolute top-0 bottom-0 left-0 w-[270px] bg-white z-50 shadow-2xl flex flex-col p-4 border-r border-slate-100"
              >
                <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-slate-900 text-sm tracking-tight">LifeSaver Options</span>
                    <span className="w-1 h-1 rounded-full bg-indigo-500" />
                  </div>
                  <button onClick={() => setDrawerOpen(false)} className="p-1 rounded-full hover:bg-slate-100">
                    <X size={16} className="text-slate-400" />
                  </button>
                </div>

                {/* Links / Navigation */}
                <div className="flex-1 overflow-y-auto space-y-4">
                  
                  {/* Category: Navigation */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-2 mb-1.5">Navigation</p>
                    <button
                      onClick={() => { setCurrentScreen("home"); setDrawerOpen(false); }}
                      className={`w-full py-2 px-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 transition-colors ${
                        currentScreen === "home" ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Zap size={13} />
                      <span>Home</span>
                    </button>
                    <button
                      onClick={() => { setCurrentScreen("tasks"); setDrawerOpen(false); }}
                      className={`w-full py-2 px-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 transition-colors ${
                        currentScreen === "tasks" ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Calendar size={13} />
                      <span>Tasks</span>
                    </button>
                    <button
                      onClick={() => { setCurrentScreen("focus"); setDrawerOpen(false); }}
                      className={`w-full py-2 px-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 transition-colors ${
                        currentScreen === "focus" ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Clock size={13} />
                      <span>Focus mode</span>
                    </button>
                    <button
                      onClick={() => { setCurrentScreen("habits"); setDrawerOpen(false); }}
                      className={`w-full py-2 px-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 transition-colors ${
                        currentScreen === "habits" ? "bg-indigo-50 text-indigo-600" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <TrendingUp size={13} />
                      <span>Habits</span>
                    </button>
                  </div>

                  {/* Category: AI Features */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-2 mb-1.5">AI Features & Utilities</p>
                    
                    <button
                      onClick={() => handleOpenAIFeatureDetail("autopilot")}
                      className="w-full py-1.5 px-2.5 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors cursor-pointer group text-left"
                    >
                      <span className="flex items-center gap-2">
                        <Brain size={13} className="text-indigo-500" />
                        <span>Autopilot (New)</span>
                      </span>
                      <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    </button>

                    <button
                      onClick={() => handleOpenAIFeatureDetail("moodReordering")}
                      className="w-full py-1.5 px-2.5 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors cursor-pointer group text-left"
                    >
                      <span className="flex items-center gap-2">
                        <Zap size={13} className="text-amber-500" />
                        <span>Mood scheduling (New)</span>
                      </span>
                      <span className="text-[8px] bg-slate-100 text-slate-400 font-bold px-1.5 py-0.5 rounded-full uppercase">ON</span>
                    </button>

                    <button
                      onClick={() => handleOpenAIFeatureDetail("procrastination")}
                      className="w-full py-1.5 px-2.5 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors cursor-pointer group text-left"
                    >
                      <span className="flex items-center gap-2">
                        <AlertTriangle size={13} className="text-rose-500" />
                        <span>Procrastination guard (New)</span>
                      </span>
                      <span className="text-[8px] bg-slate-100 text-slate-400 font-bold px-1.5 py-0.5 rounded-full uppercase">ON</span>
                    </button>

                    <div className="w-full py-1.5 px-2.5 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-600">
                      <button
                        onClick={generateWeeklyReport}
                        disabled={loadingReport}
                        className="flex items-center gap-2 text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer text-left"
                      >
                        <Sparkles size={13} className="text-indigo-400" />
                        <span>{loadingReport ? "Analyzing..." : "Focus report"}</span>
                      </button>
                      <button
                        onClick={() => handleOpenAIFeatureDetail("focusReport")}
                        className="p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                        title="Focus report explanation"
                      >
                        <Info size={12} className="text-slate-400 hover:text-indigo-500" />
                      </button>
                    </div>

                    {/* Offline mode Simulator toggler */}
                    <div className="py-2 px-2.5 flex items-center justify-between text-xs font-semibold text-slate-600 border-t border-slate-100 mt-2.5">
                      <span className="flex items-center gap-2">
                        <WifiOff size={13} />
                        <span>Simulate Offline (New)</span>
                      </span>
                      <button
                        onClick={() => setForceOffline(!forceOffline)}
                        className={`w-7 h-4 rounded-full p-0.5 transition-all ${
                          forceOffline ? "bg-amber-500 flex justify-end" : "bg-slate-200 flex justify-start"
                        }`}
                      >
                        <div className="w-3 h-3 rounded-full bg-white shadow-xs" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 text-center">
                  <p className="text-[10px] text-slate-400 font-medium">LifeSaver Companion v1.2</p>
                  <p className="text-[9px] text-slate-400 font-light mt-0.5">Offline-First Intelligent Sync</p>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* ADD TASK BOTTOM SHEET */}
        <AnimatePresence>
          {addSheetOpen && (
            <>
              {/* Overlay background */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={() => setAddSheetOpen(false)}
                className="absolute inset-0 bg-black/50 z-45"
              />
              {/* Bottom Sheet container */}
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="absolute bottom-0 left-0 right-0 max-h-[90%] bg-white rounded-t-[32px] z-50 p-5 shadow-2xl border-t border-slate-100 flex flex-col space-y-4"
              >
                {/* Drag Handle Bar */}
                <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto" />
                
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-bold text-slate-800">New Task</h3>
                  <button onClick={() => setAddSheetOpen(false)} className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600">
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={handleAddTask} className="space-y-3.5">
                  {/* Task name input */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1">What needs to be done?</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={newTaskName}
                        onChange={(e) => setNewTaskName(e.target.value)}
                        placeholder="e.g. Schedule team retro sync"
                        className="w-full text-xs p-3 rounded-2xl border border-slate-200 focus:outline-indigo-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={startVoiceInput}
                        className={`absolute right-2 top-2 p-1.5 rounded-full transition-colors ${
                          isListening ? "bg-red-100 text-red-600 animate-pulse" : "hover:bg-slate-100 text-slate-400"
                        }`}
                        title="Voice Input"
                      >
                        {isListening ? <Mic size={15} /> : <MicOff size={15} />}
                      </button>
                    </div>
                    {speechError && (
                      <p className="text-[9px] text-red-500 font-medium mt-1">{speechError}</p>
                    )}
                  </div>

                  {/* Urgency Pill Selectors */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1.5">Urgency Level</label>
                    <div className="flex gap-2">
                      {(["Urgent", "Later Today"] as const).map((urg) => {
                        const isActive = newTaskUrgency === urg;
                        return (
                          <button
                            type="button"
                            key={urg}
                            onClick={() => setNewTaskUrgency(urg)}
                            className={`flex-1 py-2 px-1.5 rounded-full text-xs font-semibold border text-center transition-all ${
                              isActive
                                ? "bg-indigo-500 border-indigo-500 text-white shadow-xs"
                                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            {urg}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Task Category tagging */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1.5">Effort Tag</label>
                    <div className="flex gap-2">
                      {(["Deep focus", "Shallow", "General"] as const).map((cat) => {
                        const isActive = newTaskCategory === cat;
                        return (
                          <button
                            type="button"
                            key={cat}
                            onClick={() => setNewTaskCategory(cat)}
                            className={`flex-1 py-1.5 px-1 rounded-full text-[10px] font-medium border text-center transition-all ${
                              isActive
                                ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time / Date capsules picker */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 tracking-wider uppercase block mb-1">DUE DATE</label>
                      <input
                        type="date"
                        required
                        value={newTaskDate}
                        onChange={(e) => setNewTaskDate(e.target.value)}
                        className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-indigo-500 font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 tracking-wider uppercase block mb-1">DUE TIME</label>
                      <input
                        type="time"
                        required
                        value={newTaskTime}
                        onChange={(e) => setNewTaskTime(e.target.value)}
                        className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-indigo-500 font-medium"
                      />
                    </div>
                  </div>

                  {/* Save action button */}
                  <button
                    type="submit"
                    className="w-full py-3 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-full shadow-md transition-all active:scale-[0.98] cursor-pointer text-center block"
                  >
                    Confirm & Schedule Task
                  </button>
                </form>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* TASK DETAIL & INSIGHTS BOTTOM SHEET */}
        <AnimatePresence>
          {detailSheetOpen && selectedTaskForDetail && (
            <>
              {/* Overlay background */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={() => setDetailSheetOpen(false)}
                className="absolute inset-0 bg-black/50 z-45"
              />
              {/* Bottom Sheet container */}
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="absolute bottom-0 left-0 right-0 max-h-[92%] bg-white rounded-t-[32px] z-50 p-5 shadow-2xl border-t border-slate-100 flex flex-col space-y-4 overflow-y-auto"
              >
                {/* Drag Handle Bar */}
                <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto shrink-0" />
                
                {/* Header Title */}
                <div className="flex justify-between items-center shrink-0">
                  <span className="text-[10px] font-bold text-indigo-500 tracking-wider uppercase">Task Analysis</span>
                  <button 
                    onClick={() => setDetailSheetOpen(false)} 
                    className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Task Details */}
                <div className="space-y-3">
                  {/* Task Name */}
                  <h2 className="text-sm font-bold text-slate-800 leading-snug">
                    {selectedTaskForDetail.name}
                  </h2>

                  {/* Badges and meta info */}
                  <div className="flex flex-wrap gap-2 items-center">
                    {/* Category */}
                    <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                      {selectedTaskForDetail.category || "General"}
                    </span>

                    {/* Urgency */}
                    <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                      selectedTaskForDetail.urgency === "Urgent" 
                        ? "bg-rose-50 text-rose-600 border border-rose-100" 
                        : "bg-amber-50 text-amber-600 border border-amber-100"
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${selectedTaskForDetail.urgency === "Urgent" ? "bg-rose-500" : "bg-amber-400"}`} />
                      {selectedTaskForDetail.urgency}
                    </span>

                    {/* Completion status */}
                    <button
                      onClick={() => {
                        toggleTaskCompleted(selectedTaskForDetail.id);
                        setSelectedTaskForDetail(prev => prev ? { ...prev, completed: !prev.completed } : null);
                      }}
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 cursor-pointer transition-colors border ${
                        selectedTaskForDetail.completed
                          ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                          : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <CheckCircle size={10} className={selectedTaskForDetail.completed ? "text-emerald-500" : "text-slate-400"} />
                      <span>{selectedTaskForDetail.completed ? "Completed" : "Mark Done"}</span>
                    </button>
                  </div>

                  {/* Scheduled Details Row */}
                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100/50">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Calendar size={13} className="text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Scheduled Date</p>
                        <p className="text-[10px] font-medium text-slate-700">{selectedTaskForDetail.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Clock size={13} className="text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Scheduled Time</p>
                        <p className="text-[10px] font-medium text-slate-700">{selectedTaskForDetail.time}</p>
                      </div>
                    </div>
                  </div>

                  {/* Procrastination Warning */}
                  {selectedTaskForDetail.pushedCount > 0 && (
                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-2 text-[10px] text-rose-800">
                      <AlertTriangle size={13} className="text-rose-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block">Rescheduling Warning</span>
                        This task has been postponed <span className="font-bold underline">{selectedTaskForDetail.pushedCount} times</span>. Focus on completing it now to protect your productivity momentum!
                      </div>
                    </div>
                  )}
                </div>

                {/* AI Explanation and Tips panel */}
                <div className="bg-slate-50 border border-indigo-100 p-4 rounded-2xl space-y-3 relative overflow-hidden">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5">
                      <Sparkles size={13} className="text-indigo-500 shrink-0" />
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">AI Coach Plan & Tips</span>
                    </div>
                    {loadingTips && <RotateCw size={12} className="animate-spin text-indigo-400" />}
                  </div>

                  {loadingTips ? (
                    <div className="space-y-2 py-2">
                      <div className="h-3 bg-indigo-100/60 rounded-full animate-pulse w-5/6" />
                      <div className="h-3 bg-indigo-100/60 rounded-full animate-pulse w-full" />
                      <div className="h-3 bg-indigo-100/60 rounded-full animate-pulse w-4/5" />
                    </div>
                  ) : taskTips ? (
                    <div className="space-y-3">
                      <p className="text-[11.5px] text-slate-600 leading-relaxed font-light italic">
                        "{taskTips.explanation}"
                      </p>
                      <div className="space-y-1.5">
                        <p className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest">Actionable Tips</p>
                        <ul className="space-y-1.5">
                          {taskTips.tips.map((tip, idx) => (
                            <li key={idx} className="text-[10.5px] text-slate-600 leading-relaxed flex items-start gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0 mt-1.5" />
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400">Failed to load focus insights. Check your internet connection.</p>
                  )}
                </div>

                {/* Primary Actions Row */}
                <div className="pt-2 space-y-2 shrink-0 font-sans">
                  <div className="flex gap-2">
                    {/* Focus timer button */}
                    {!selectedTaskForDetail.completed && (
                      <button
                        onClick={() => {
                          setFocusTask(selectedTaskForDetail);
                          setCurrentScreen("focus");
                          setDetailSheetOpen(false);
                        }}
                        className="flex-1 py-2.5 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-full shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center"
                      >
                        <Clock size={13} />
                        <span>Focus Now</span>
                      </button>
                    )}

                    {/* Push tomorrow button */}
                    {!selectedTaskForDetail.completed && (
                      <button
                        onClick={() => {
                          pushTaskTomorrow(selectedTaskForDetail.id);
                          setDetailSheetOpen(false);
                        }}
                        className="flex-1 py-2.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-full border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center"
                      >
                        <History size={13} className="text-slate-400" />
                        <span>Push tomorrow</span>
                      </button>
                    )}
                  </div>

                  {/* Option to Delete task - Red accent, prominent */}
                  <button
                    onClick={() => {
                      deleteTask(selectedTaskForDetail.id);
                      setDetailSheetOpen(false);
                    }}
                    className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-full border border-rose-200/60 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center"
                  >
                    <Trash2 size={13} />
                    <span>Delete Task</span>
                  </button>
                </div>

              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* AI FEATURE EXPLANATION BOTTOM SHEET */}
        <AnimatePresence>
          {aiFeatureSheetOpen && selectedAIFeature && (
            <>
              {/* Overlay background */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={() => setAiFeatureSheetOpen(false)}
                className="absolute inset-0 bg-black/50 z-45"
              />
              {/* Bottom Sheet container */}
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="absolute bottom-0 left-0 right-0 max-h-[92%] bg-white rounded-t-[32px] z-50 p-5 shadow-2xl border-t border-slate-100 flex flex-col space-y-4 overflow-y-auto"
              >
                {/* Drag Handle Bar */}
                <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto shrink-0" />
                
                {/* Header Title */}
                <div className="flex justify-between items-center shrink-0">
                  <span className="text-[10px] font-bold text-indigo-500 tracking-wider uppercase">AI Feature Briefing</span>
                  <button 
                    onClick={() => setAiFeatureSheetOpen(false)} 
                    className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Feature info */}
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-slate-800 leading-snug flex items-center gap-2">
                      <Sparkles size={16} className="text-indigo-500 shrink-0" />
                      {selectedAIFeature.name}
                    </h2>
                    <p className="text-[11px] text-indigo-600 font-medium">{selectedAIFeature.tagline}</p>
                  </div>

                  {/* Core Description */}
                  <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl">
                    <p className="text-[11.5px] text-slate-600 leading-relaxed font-normal whitespace-pre-wrap">
                      {selectedAIFeature.description}
                    </p>
                  </div>

                  {/* How it Works under the hood */}
                  <div className="space-y-1.5">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Protocol Execution</h3>
                    <p className="text-[11px] text-slate-600 leading-relaxed bg-indigo-50/30 p-3 rounded-xl border border-indigo-100/30 whitespace-pre-wrap">
                      {selectedAIFeature.howItWorks}
                    </p>
                  </div>

                  {/* Value / Benefits list */}
                  <div className="space-y-2">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Core Capabilities</h3>
                    <ul className="space-y-2">
                      {selectedAIFeature.benefits.map((benefit, idx) => (
                        <li key={idx} className="text-[11px] text-slate-600 leading-relaxed flex items-start gap-2">
                          <div className="w-5 h-5 rounded-full bg-indigo-50 flex items-center justify-center shrink-0 mt-0.5">
                            <CheckCircle size={10} className="text-indigo-500" />
                          </div>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Primary Actions Row */}
                <div className="pt-2 shrink-0">
                  <button
                    onClick={() => setAiFeatureSheetOpen(false)}
                    className="w-full py-2.5 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-full shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center"
                  >
                    <span>Acknowledge Protocol</span>
                  </button>
                </div>

              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
