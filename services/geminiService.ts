import { parseTodoTextWithMeta } from "@/services/ai/gatewayClient"
import type { AiTodo } from "@/services/ai/schemas"

export type ParsedTodo = AiTodo

/**
 * Kept as a compatibility boundary for existing UI imports. No provider key is
 * stored in the mobile bundle; calls go through the configured AI gateway.
 */
export const parseNaturalLanguageToTodos = parseTodoTextWithMeta
