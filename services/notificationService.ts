import type { Goal } from "@/types/goal";
import type { Todo } from "@/types/todo"; // Todo tipini import et
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

const GOAL_NOTIFICATION_IDS_KEY = "goalNotificationIds"; // Anahtar adını daha spesifik hale getirdim
const TODO_NOTIFICATION_IDS_KEY = "todoNotificationIds"; // Yeni anahtar

// Bildirimlerin nasıl gösterileceğini ayarla
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Bildirim izni iste
export async function requestNotificationPermissions() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    alert(
      "Bildirimleri alabilmek için ayarlardan izin vermeniz gerekmektedir!"
    );
    return false;
  }
  return true;
}

// Hedef bildirimlerini zamanla
export async function scheduleGoalNotification(goal: Goal) {
  // Önce bu hedefe ait tüm eski bildirimleri iptal et
  await cancelGoalNotifications(goal.id);

  const notificationIds: string[] = [];

  // 1. Bitiş tarihi bildirimi
  if (goal.dueDate && !goal.completed) {
    const now = new Date();
    const dueDate = new Date(goal.dueDate);
    dueDate.setHours(9, 0, 0, 0); // Hedef bitiş günü sabah 9'da bildirim

    if (dueDate.getTime() > now.getTime()) {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🎯 Hedef Hatırlatması: ${goal.title}`,
          body: `Bugün "${goal.title}" hedefinin son günü! Başarıya çok yakınsın!`,
          data: { goalId: goal.id, type: "dueDate" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: dueDate,
        },
      });
      notificationIds.push(notificationId);
      console.log(
        `Scheduled due date notification for goal ${goal.id}: ${notificationId}`
      );
    }
  }

  // 2. Günlük hatırlatma (eğer etkinse)
  if (goal.reminderEnabled && goal.reminderTime && !goal.completed) {
    const [hours, minutes] = goal.reminderTime.split(":").map(Number);

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `🔔 Hedef Hatırlatması: ${goal.title}`,
        body: `Bugün "${goal.title}" hedefin için çalışma zamanı!`,
        data: { goalId: goal.id, type: "dailyReminder" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: hours,
        minute: minutes,
      },
    });
    notificationIds.push(notificationId);
    console.log(
      `Scheduled daily reminder for goal ${goal.id}: ${notificationId}`
    );
  }

  // Bildirim ID'lerini kaydet
  await saveGoalNotificationIds(goal.id, notificationIds);
}

// Hedefe ait tüm bildirimleri iptal et
export async function cancelGoalNotifications(goalId: string) {
  const storedIds = await getGoalNotificationIds(goalId);
  if (storedIds && storedIds.length > 0) {
    for (const id of storedIds) {
      await Notifications.cancelScheduledNotificationAsync(id);
      console.log(`Cancelled notification ${id} for goal ${goalId}`);
    }
    await removeGoalNotificationIds(goalId);
  }
}

// AsyncStorage'e hedef bildirim ID'lerini kaydet
async function saveGoalNotificationIds(goalId: string, ids: string[]) {
  try {
    const allIds = JSON.parse(
      (await AsyncStorage.getItem(GOAL_NOTIFICATION_IDS_KEY)) || "{}"
    );
    allIds[goalId] = ids;
    await AsyncStorage.setItem(
      GOAL_NOTIFICATION_IDS_KEY,
      JSON.stringify(allIds)
    );
  } catch (error) {
    console.error("Error saving goal notification IDs:", error);
  }
}

// AsyncStorage'den hedef bildirim ID'lerini al
async function getGoalNotificationIds(
  goalId: string
): Promise<string[] | null> {
  try {
    const allIds = JSON.parse(
      (await AsyncStorage.getItem(GOAL_NOTIFICATION_IDS_KEY)) || "{}"
    );
    return allIds[goalId] || null;
  } catch (error) {
    console.error("Error getting goal notification IDs:", error);
    return null;
  }
}

// AsyncStorage'den hedef bildirim ID'lerini sil
async function removeGoalNotificationIds(goalId: string) {
  try {
    const allIds = JSON.parse(
      (await AsyncStorage.getItem(GOAL_NOTIFICATION_IDS_KEY)) || "{}"
    );
    delete allIds[goalId];
    await AsyncStorage.setItem(
      GOAL_NOTIFICATION_IDS_KEY,
      JSON.stringify(allIds)
    );
  } catch (error) {
    console.error("Error removing goal notification IDs:", error);
  }
}

// --- Todo Bildirimleri ---

// Yüksek öncelikli todo bildirimlerini zamanla
export async function scheduleTodoNotification(todo: Todo) {
  // Önce bu todo'ya ait tüm eski bildirimleri iptal et
  await cancelTodoNotification(todo.id);

  // Sadece yüksek öncelikli ve tamamlanmamış todolar için bildirim zamanla
  if (todo.priority === "high" && !todo.completed && todo.dueDate) {
    const now = new Date();
    const notificationDate = new Date(todo.dueDate);
    notificationDate.setHours(9, 0, 0, 0); // Todo'nun son günü sabah 9'da bildirim

    // Eğer bildirim zamanı şu andan sonraysa zamanla
    if (notificationDate.getTime() > now.getTime()) {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🔔 Yüksek Öncelikli Görev: ${todo.title}`,
          body: `Bugün "${todo.title}" göreviniz var!`,
          data: { todoId: todo.id, type: "highPriorityTodo" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: notificationDate,
        },
      });
      await saveTodoNotificationId(todo.id, notificationId);
      console.log(
        `Scheduled high priority todo notification for ${todo.id}: ${notificationId}`
      );
    } else if (notificationDate.toDateString() === now.toDateString()) {
      // Eğer son tarih bugün ve saat 9'u geçmişse, 5 dakika sonra hemen bildir
      const immediateNotificationTime = new Date(now.getTime() + 5 * 60 * 1000);
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🔔 Yüksek Öncelikli Görev: ${todo.title}`,
          body: `Bugün "${todo.title}" göreviniz var!`,
          data: { todoId: todo.id, type: "highPriorityTodo" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: immediateNotificationTime,
        },
      });
      await saveTodoNotificationId(todo.id, notificationId);
      console.log(
        `Scheduled immediate high priority todo notification for ${todo.id}: ${notificationId}`
      );
    }
  }
}

// Todo'ya ait tek bir bildirimi iptal et
export async function cancelTodoNotification(todoId: string) {
  const storedId = await getTodoNotificationId(todoId);
  if (storedId) {
    await Notifications.cancelScheduledNotificationAsync(storedId);
    console.log(`Cancelled todo notification ${storedId} for todo ${todoId}`);
    await removeTodoNotificationId(todoId);
  }
}

// AsyncStorage'e todo bildirim ID'sini kaydet
async function saveTodoNotificationId(todoId: string, id: string) {
  try {
    const allIds = JSON.parse(
      (await AsyncStorage.getItem(TODO_NOTIFICATION_IDS_KEY)) || "{}"
    );
    allIds[todoId] = id;
    await AsyncStorage.setItem(
      TODO_NOTIFICATION_IDS_KEY,
      JSON.stringify(allIds)
    );
  } catch (error) {
    console.error("Error saving todo notification ID:", error);
  }
}

// AsyncStorage'den todo bildirim ID'sini al
async function getTodoNotificationId(todoId: string): Promise<string | null> {
  try {
    const allIds = JSON.parse(
      (await AsyncStorage.getItem(TODO_NOTIFICATION_IDS_KEY)) || "{}"
    );
    return allIds[todoId] || null;
  } catch (error) {
    console.error("Error getting todo notification ID:", error);
    return null;
  }
}

// AsyncStorage'den todo bildirim ID'sini sil
async function removeTodoNotificationId(todoId: string) {
  try {
    const allIds = JSON.parse(
      (await AsyncStorage.getItem(TODO_NOTIFICATION_IDS_KEY)) || "{}"
    );
    delete allIds[todoId];
    await AsyncStorage.setItem(
      TODO_NOTIFICATION_IDS_KEY,
      JSON.stringify(allIds)
    );
  } catch (error) {
    console.error("Error removing todo notification ID:", error);
  }
}
