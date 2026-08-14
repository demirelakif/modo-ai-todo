import { MOTIVATIONAL_QUOTES } from "@/constants/AppConstants"
import { generateGoalPlanWithMeta } from "@/services/ai/gatewayClient"
import type { AiGoalTask } from "@/services/ai/schemas"

export type ParsedGoalTodo = AiGoalTask
export type GoalGenerationResult = Awaited<ReturnType<typeof generateGoalPlanWithMeta>>

export const generateGoalTodosWithTimeline = (
  goalTitle: string,
  motivation: string,
  dueDate: Date,
  restDays: number[] = [],
  dailyMinutes = 45,
  maxTasksPerDay = 2
) =>
  generateGoalPlanWithMeta({
    goalTitle,
    motivation,
    dueDate,
    restDays,
    dailyMinutes,
    maxTasksPerDay,
  })

export const generateMotivationalMessage = async (
  goalTitle: string,
  progress: number
): Promise<string> => {
  const progressIndex = Math.min(
    MOTIVATIONAL_QUOTES.length - 1,
    Math.floor(progress / 10)
  )
  const quote = MOTIVATIONAL_QUOTES[progressIndex]
  return progress > 0 ? `${goalTitle}: %${progress}. ${quote}` : quote
}
