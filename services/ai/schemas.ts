import { z } from "zod"

export const aiSubtaskSchema = z.object({
  title: z.string().trim().min(1).max(120),
})

export const aiTodoSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  category: z
    .enum(["work", "personal", "health", "study", "shopping", "other"])
    .default("other"),
  dueAt: z.string().datetime({ offset: true }).optional(),
  timingIntent: z.enum(["exact", "deadline", "unspecified"]).default("unspecified"),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  recurrence: z
    .enum(["none", "daily", "weekdays", "weekly", "monthly"])
    .default("none"),
  reminderOffsetsMinutes: z.array(z.number().int().min(0).max(10_080)).max(3).default([]),
  subtasks: z.array(aiSubtaskSchema).max(10).default([]),
  confidence: z.number().min(0).max(1).default(0.8),
})

export const aiTodoListSchema = z.object({
  todos: z.array(aiTodoSchema).min(1).max(20),
})

export const aiGoalTaskSchema = aiTodoSchema.omit({ dueAt: true }).extend({
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  phase: z.string().trim().max(60).default("Uygulama"),
})

export const aiGoalPlanSchema = z.object({
  tasks: z.array(aiGoalTaskSchema).min(1).max(30),
  summary: z.string().trim().max(300).optional(),
})

export const aiScheduleInterpretationSchema = z.object({
  commitments: z.array(
    z.object({
      title: z.string().trim().min(1).max(120),
      startMinute: z.number().int().min(0).max(1439),
      endMinute: z.number().int().min(1).max(1440),
      recurrence: z.enum(["none", "daily", "weekly"]),
      weekdays: z.array(z.number().int().min(0).max(6)).max(7),
      dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }).refine((item) => item.endMinute > item.startMinute)
  ).max(20),
  unavailableWeekdays: z.array(z.number().int().min(0).max(6)).max(7),
})

export type AiTodo = z.infer<typeof aiTodoSchema>
export type AiGoalTask = z.infer<typeof aiGoalTaskSchema>
export type AiScheduleInterpretation = z.infer<typeof aiScheduleInterpretationSchema>
