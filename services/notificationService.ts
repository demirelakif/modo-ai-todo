import type { Goal } from "@/types/goal"
import type { Todo } from "@/types/todo"
import AsyncStorage from "@react-native-async-storage/async-storage"
import * as Notifications from "expo-notifications"
import { Alert, Platform } from "react-native"

const GOAL_NOTIFICATION_IDS_KEY = "goalNotificationIds:v2"
const TODO_NOTIFICATION_IDS_KEY = "todoNotificationIds:v2"

type NotificationMap = Record<string, string[]>

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

const loadIds = async (key: string): Promise<NotificationMap> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(key)) ?? "{}")
  } catch {
    return {}
  }
}

const saveIds = (key: string, ids: NotificationMap) =>
  AsyncStorage.setItem(key, JSON.stringify(ids))

const replaceIds = async (key: string, entityId: string, ids: string[]) => {
  const allIds = await loadIds(key)
  allIds[entityId] = ids
  await saveIds(key, allIds)
}

const cancelIds = async (key: string, entityId: string) => {
  const allIds = await loadIds(key)
  await Promise.all(
    (allIds[entityId] ?? []).map((notificationId) =>
      Notifications.cancelScheduledNotificationAsync(notificationId)
    )
  )
  delete allIds[entityId]
  await saveIds(key, allIds)
}

export async function requestNotificationPermissions(showMessage = true) {
  const { status: existingStatus } = await Notifications.getPermissionsAsync()
  const finalStatus =
    existingStatus === "granted"
      ? existingStatus
      : (await Notifications.requestPermissionsAsync()).status

  if (finalStatus !== "granted" && showMessage) {
    Alert.alert(
      "Bildirim izni kapalı",
      "Hatırlatma almak için bildirim iznini cihaz ayarlarından açabilirsiniz."
    )
  }
  return finalStatus === "granted"
}

export async function scheduleGoalNotification(goal: Goal) {
  await cancelGoalNotifications(goal.id)
  if (goal.completed || !goal.reminderEnabled) return
  if (!(await requestNotificationPermissions(false))) return

  const ids: string[] = []
  if (goal.dueDate) {
    const dueAt = new Date(goal.dueDate)
    dueAt.setHours(9, 0, 0, 0)
    if (dueAt.getTime() > Date.now()) {
      ids.push(
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `🎯 ${goal.title}`,
            body: "Hedefinin son günü. Bugünün küçük adımını seç.",
            data: { goalId: goal.id, type: "goalDue" },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: dueAt,
          },
        })
      )
    }
  }

  if (goal.reminderTime) {
    const [hour, minute] = goal.reminderTime.split(":").map(Number)
    ids.push(
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `🎯 ${goal.title}`,
          body: "Hedefin için ayırdığın zamanı değerlendirebilirsin.",
          data: { goalId: goal.id, type: "goalDaily" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: Number.isFinite(hour) ? hour : 9,
          minute: Number.isFinite(minute) ? minute : 0,
        },
      })
    )
  }

  await replaceIds(GOAL_NOTIFICATION_IDS_KEY, goal.id, ids)
}

export const cancelGoalNotifications = (goalId: string) =>
  cancelIds(GOAL_NOTIFICATION_IDS_KEY, goalId)

export async function scheduleTodoNotification(todo: Todo) {
  await cancelTodoNotification(todo.id)
  if (todo.completed || !todo.dueDate || todo.reminderOffsetsMinutes.length === 0)
    return
  if (!(await requestNotificationPermissions(false))) return

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("tasks", {
      name: "Görev hatırlatmaları",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "notification1.wav",
    })
  }

  const ids: string[] = []
  for (const offset of todo.reminderOffsetsMinutes) {
    const notificationDate = new Date(todo.dueDate.getTime() - offset * 60_000)
    if (notificationDate.getTime() <= Date.now()) continue
    ids.push(
      await Notifications.scheduleNotificationAsync({
        content: {
          title: todo.priority === "high" ? "Öncelikli görev" : "Görev zamanı",
          body: todo.title,
          sound: "notification1.wav",
          data: { todoId: todo.id, type: "todoReminder" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: notificationDate,
          channelId: "tasks",
        },
      })
    )
  }
  await replaceIds(TODO_NOTIFICATION_IDS_KEY, todo.id, ids)
}

export const cancelTodoNotification = (todoId: string) =>
  cancelIds(TODO_NOTIFICATION_IDS_KEY, todoId)
