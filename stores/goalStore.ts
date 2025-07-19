import posthog from "@/lib/posthog";
import {
  cancelGoalNotifications,
  scheduleGoalNotification,
} from "@/services/notificationService";
import type {
  Achievement,
  Goal,
  GoalProgress,
  GoalSummary,
} from "@/types/goal";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

const GOALS_KEY = "goals";
const ACHIEVEMENTS_KEY = "achievements";

interface GoalStore {
  goals: Goal[];
  achievements: Achievement[];
  loading: boolean;
  initialized: boolean;

  // Actions
  initializeGoals: () => Promise<void>;
  addGoal: (goal: Goal) => Promise<void>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  toggleGoal: (id: string) => Promise<void>;
  updateGoalProgress: (
    goalId: string,
    completedTodos: number,
    totalTodos: number
  ) => Promise<void>;
  checkAndAwardMilestones: (
    goalId: string,
    newProgress: number
  ) => Promise<void>;

  // Selectors
  getGoalById: (id: string) => Goal | undefined;
  getMainGoals: () => Goal[]; // goals without parent
  getSubGoals: (parentId: string) => Goal[];
  getActiveGoals: () => Goal[];
  getCompletedGoals: () => Goal[];
  getOverdueGoals: () => Goal[];
  getGoalSummary: () => GoalSummary;
  getGoalProgress: (goalId: string) => GoalProgress;
  getAchievements: () => Achievement[];
}

const saveGoals = async (goals: Goal[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(goals));
  } catch (error) {
    console.error("Error saving goals:", error);
  }
};

const loadGoals = async (): Promise<Goal[]> => {
  try {
    const goalsJson = await AsyncStorage.getItem(GOALS_KEY);
    if (goalsJson) {
      const goals = JSON.parse(goalsJson);
      return goals.map((goal: any) => ({
        ...goal,
        createdAt: new Date(goal.createdAt),
        dueDate: goal.dueDate ? new Date(goal.dueDate) : undefined,
        milestones: goal.milestones?.map((m: any) => ({
          ...m,
          achievedAt: m.achievedAt ? new Date(m.achievedAt) : undefined,
        })),
      }));
    }
    return [];
  } catch (error) {
    console.error("Error loading goals:", error);
    return [];
  }
};

const saveAchievements = async (achievements: Achievement[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
  } catch (error) {
    console.error("Error saving achievements:", error);
  }
};

const loadAchievements = async (): Promise<Achievement[]> => {
  try {
    const achievementsJson = await AsyncStorage.getItem(ACHIEVEMENTS_KEY);
    if (achievementsJson) {
      const achievements = JSON.parse(achievementsJson);
      return achievements.map((achievement: any) => ({
        ...achievement,
        achievedAt: new Date(achievement.achievedAt),
      }));
    }
    return [];
  } catch (error) {
    console.error("Error loading achievements:", error);
    return [];
  }
};

export const useGoalStore = create<GoalStore>()(
  subscribeWithSelector((set, get) => ({
    goals: [],
    achievements: [],
    loading: false,
    initialized: false,

    initializeGoals: async () => {
      if (get().initialized) return;

      set({ loading: true });
      try {
        const [goals, achievements] = await Promise.all([
          loadGoals(),
          loadAchievements(),
        ]);
        set({ goals, achievements, initialized: true });
      } catch (error) {
        console.error("Error initializing goals:", error);
      } finally {
        set({ loading: false });
      }
    },

    addGoal: async (goal: Goal) => {
      const { goals } = get();
      const newGoals = [...goals, goal];

      set({ goals: newGoals });
      await saveGoals(newGoals);
      posthog.capture("goal_added", {
        goal_id: goal.id,
        title: goal.title,
        motivation: goal.motivation,
        dueDate: goal.dueDate?.toISOString() ?? "",
        category: goal.category,
        total_todos: goal.totalTodos ?? 0,
      });
      await scheduleGoalNotification(goal);
    },

    updateGoal: async (id: string, updates: Partial<Goal>) => {
      const { goals } = get();
      const updatedGoals = goals.map((goal) =>
        goal.id === id ? { ...goal, ...updates } : goal
      );
      const oldGoal = goals.find((g) => g.id === id);
      if (oldGoal) {
        await cancelGoalNotifications(oldGoal.id);
      }

      set({ goals: updatedGoals });
      await saveGoals(updatedGoals);

      const updatedGoal = updatedGoals.find((g) => g.id === id);

      if (updatedGoal) {
        posthog.capture("goal_updated", {
          goal_id: updatedGoal.id,
          title: updatedGoal.title,
          completed: updatedGoal.completed,
          progress: updatedGoal.progress,
          updates: Object.keys(updates),
        });
      }

      if (updatedGoal) {
        await scheduleGoalNotification(updatedGoal);
      }
    },

    deleteGoal: async (id: string) => {
      const { goals } = get();
      // Also delete subgoals
      const goalToDelete = goals.find((g) => g.id === id);
      if (goalToDelete) {
        await cancelGoalNotifications(goalToDelete.id);
      }
      const filteredGoals = goals.filter(
        (goal) => goal.id !== id && goal.parentGoalId !== id
      );

      set({ goals: filteredGoals });
      await saveGoals(filteredGoals);
      if (goalToDelete) {
        posthog.capture("goal_deleted", {
          goal_id: goalToDelete.id,
          title: goalToDelete.title,
        });
      }
    },

    toggleGoal: async (id: string) => {
      const { goals } = get();
      const updatedGoals = goals.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              completed: !goal.completed,
              progress: goal.completed ? 0 : 100,
            }
          : goal
      );

      set({ goals: updatedGoals });
      await saveGoals(updatedGoals);
      const toggledGoal = updatedGoals.find((g) => g.id === id);
      if (toggledGoal) {
        posthog.capture("goal_toggled", {
          goal_id: toggledGoal.id,
          title: toggledGoal.title,
          completed: toggledGoal.completed,
        });
      }
    },

    updateGoalProgress: async (
      goalId: string,
      completedTodos: number,
      totalTodos: number
    ) => {
      const { goals, checkAndAwardMilestones } = get();
      const newProgress =
        totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0;

      const updatedGoals = goals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              progress: newProgress,
              completedTodos,
              totalTodos,
              completed: newProgress === 100,
            }
          : goal
      );

      set({ goals: updatedGoals });
      await saveGoals(updatedGoals);
      posthog.capture("goal_progress_updated", {
        goal_id: goalId,
        new_progress: newProgress,
        completed_todos: completedTodos,
        total_todos: totalTodos,
      });

      // Check for milestone achievements
      await checkAndAwardMilestones(goalId, newProgress);
    },

    checkAndAwardMilestones: async (goalId: string, newProgress: number) => {
      const { goals, achievements } = get();
      const goal = goals.find((g) => g.id === goalId);

      if (!goal || !goal.milestones) return;

      const newAchievements: Achievement[] = [];

      for (const milestone of goal.milestones) {
        // Check if milestone is reached and not already achieved
        if (newProgress >= milestone.percentage && !milestone.achieved) {
          // Mark milestone as achieved
          const updatedGoals = goals.map((g) =>
            g.id === goalId
              ? {
                  ...g,
                  milestones: g.milestones?.map((m) =>
                    m.percentage === milestone.percentage
                      ? { ...m, achieved: true, achievedAt: new Date() }
                      : m
                  ),
                }
              : g
          );

          // Create achievement
          const achievement: Achievement = {
            id: Date.now().toString() + Math.random().toString(),
            goalId,
            milestonePercentage: milestone.percentage,
            title: milestone.title,
            description: milestone.description,
            icon: milestone.icon,
            achievedAt: new Date(),
          };

          newAchievements.push(achievement);

          posthog.capture("milestone_achieved", {
            goal_id: goalId,
            milestone_percentage: milestone.percentage,
            milestone_title: milestone.title,
            goal_title: goal.title,
          });

          set({ goals: updatedGoals });
          await saveGoals(updatedGoals);

          // Show achievement notification
          Alert.alert(
            `🏆 Başarım Kazandın!`,
            `${milestone.title}\n\n${milestone.description}`,
            [{ text: "Harika! 🎉", style: "default" }],
            { cancelable: true }
          );
        }
      }

      if (newAchievements.length > 0) {
        const updatedAchievements = [...achievements, ...newAchievements];
        set({ achievements: updatedAchievements });
        await saveAchievements(updatedAchievements);
      }
    },

    getGoalById: (id: string) => {
      return get().goals.find((goal) => goal.id === id);
    },

    getMainGoals: () => {
      return get().goals.filter((goal) => !goal.parentGoalId);
    },

    getSubGoals: (parentId: string) => {
      return get().goals.filter((goal) => goal.parentGoalId === parentId);
    },

    getActiveGoals: () => {
      return get().goals.filter((goal) => !goal.completed);
    },

    getCompletedGoals: () => {
      return get().goals.filter((goal) => goal.completed);
    },

    getOverdueGoals: () => {
      const now = new Date();
      return get().goals.filter(
        (goal) => !goal.completed && goal.dueDate && goal.dueDate < now
      );
    },

    getGoalSummary: () => {
      const goals = get().goals;
      const total = goals.length;
      const completed = goals.filter((goal) => goal.completed).length;
      const inProgress = goals.filter(
        (goal) => !goal.completed && goal.progress > 0
      ).length;
      const overdue = get().getOverdueGoals().length;

      return { total, completed, inProgress, overdue };
    },

    getGoalProgress: (goalId: string) => {
      const goal = get().getGoalById(goalId);
      return {
        goalId,
        totalTodos: goal?.totalTodos || 0,
        completedTodos: goal?.completedTodos || 0,
        percentage: goal?.progress || 0,
      };
    },

    getAchievements: () => {
      return get().achievements;
    },
  }))
);
