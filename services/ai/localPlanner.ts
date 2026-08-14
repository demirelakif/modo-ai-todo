import type { AiGoalTask, AiTodo } from "./schemas"
import { addLocalDays, setLocalTime, toLocalDateKey } from "@/utils/dateUtils"

const splitTasks = (input: string): string[] =>
  input
    .split(/(?:\n|,|;|\s+(?:ve sonra|sonra|ayrıca)\s+)/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 10)

const detectCategory = (text: string): AiTodo["category"] => {
  const value = text.toLocaleLowerCase("tr-TR")
  if (/doktor|ilaç|spor|koş|egzersiz|sağlık/.test(value)) return "health"
  if (/market|satın al|alışveriş/.test(value)) return "shopping"
  if (/ders|sınav|oku|çalış|test çöz/.test(value)) return "study"
  if (/toplantı|müşteri|rapor|iş|mail/.test(value)) return "work"
  return "personal"
}

const weekdayByName: Record<string, number> = {
  pazar: 0,
  pazartesi: 1,
  salı: 2,
  çarşamba: 3,
  perşembe: 4,
  cuma: 5,
  cumartesi: 6,
}

const contextualHour = (hour: number, value: string): number => {
  if (/akşam|gece/.test(value) && hour > 0 && hour < 12) return hour + 12
  if (/öğlen/.test(value) && hour < 12) return hour + 12
  return Math.min(hour, 23)
}

const detectDueAt = (text: string, now: Date): Date => {
  const value = text.toLocaleLowerCase("tr-TR")
  let due = new Date(now)
  if (/yarın/.test(value)) due = addLocalDays(due, 1)

  const weekdayMatch = /(?:^|\s)(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?=\s|$|[,.;])/iu.exec(value)?.[1]
  if (weekdayMatch) {
    const targetDay = weekdayByName[weekdayMatch]
    if (/haftaya/.test(value)) {
      const daysUntilNextMonday = now.getDay() === 0 ? 1 : 8 - now.getDay()
      due = addLocalDays(now, daysUntilNextMonday + (targetDay === 0 ? 6 : targetDay - 1))
    } else {
      const delta = (targetDay - now.getDay() + 7) % 7 || 7
      due = addLocalDays(now, delta)
    }
  } else if (/haftaya/.test(value)) {
    due = addLocalDays(due, 7)
  }

  const time = /(?:saat\s*)?(\d{1,2})(?:[:.]([0-5]\d))?(?:['’]?[ae])?/.exec(value)
  const defaultHour = /akşam/.test(value) ? 19 : /öğlen/.test(value) ? 13 : 9
  return setLocalTime(
    due,
    time ? contextualHour(Number(time[1]), value) : defaultHour,
    time?.[2] ? Number(time[2]) : 0
  )
}

const detectDuration = (text: string): number | undefined => {
  const value = text.toLocaleLowerCase("tr-TR")
  const range = /(\d{1,2})(?:[:.]([0-5]\d))?\s*(?:ile|[-–])\s*(\d{1,2})(?:[:.]([0-5]\d))?\s*(?:arasında)?/.exec(value)
  if (!range) return undefined
  const start = contextualHour(Number(range[1]), value) * 60 + Number(range[2] ?? 0)
  let end = contextualHour(Number(range[3]), value) * 60 + Number(range[4] ?? 0)
  if (end <= start) end += 24 * 60
  return Math.min(480, end - start)
}

const cleanTaskTitle = (text: string): string => {
  const cleaned = text
    .replace(/\b(?:bugün|yarın|haftaya)\b/gi, " ")
    .replace(/(^|\s)(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?=\s|$|[,.;])/giu, "$1")
    .replace(/\b(?:sabah|öğlen|akşam|gece)\b/gi, " ")
    .replace(/(?:saat\s*)?\d{1,2}(?:[:.]\d{2})?\s*(?:ile|[-–])\s*\d{1,2}(?:[:.]\d{2})?\s*(?:arasında)?/gi, " ")
    .replace(/(?:saat\s*)?\d{1,2}(?:[:.]\d{2})?(?:['’]?[ae])?/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[,;:\-–\s]+|[,;:\-–\s]+$/g, "")
    .trim()
  const title = cleaned || text.trim()
  return title.charAt(0).toLocaleUpperCase("tr-TR") + title.slice(1)
}

const detectRecurrence = (text: string): AiTodo["recurrence"] => {
  const value = text.toLocaleLowerCase("tr-TR")
  if (/her gün|günlük/.test(value)) return "daily"
  if (/hafta içi/.test(value)) return "weekdays"
  if (/her hafta|haftalık/.test(value)) return "weekly"
  if (/her ay|aylık/.test(value)) return "monthly"
  return "none"
}

export const parseLocally = (input: string, now = new Date()): AiTodo[] =>
  splitTasks(input).map((part) => {
    const dueAt = detectDueAt(part, now)
    const durationMinutes = detectDuration(part)
    const containsDate = /yarın|bugün|haftaya|pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar/i.test(part)
    const containsExactTime = /akşam|öğlen|sabah|gece|\d{1,2}[:.]\d{2}|saat\s*\d{1,2}|\d{1,2}(?:['’]?(?:da|de|ta|te|a|e))\b|\d{1,2}\s*(?:ile|[-–])\s*\d{1,2}/i.test(part)
    const isDeadline = /(?:e|a)?\s*kadar|son tarih|deadline/i.test(part)
    const timingIntent: AiTodo["timingIntent"] = containsExactTime
      ? "exact"
      : isDeadline || containsDate
        ? "deadline"
        : "unspecified"
    return {
      title: cleanTaskTitle(part).slice(0, 120),
      description: undefined,
      priority: /acil|önemli|hemen/i.test(part) ? "high" : "medium",
      category: detectCategory(part),
      dueAt: timingIntent !== "unspecified" ? dueAt.toISOString() : undefined,
      timingIntent,
      durationMinutes,
      recurrence: detectRecurrence(part),
      reminderOffsetsMinutes: containsExactTime ? [0] : [],
      subtasks: [],
      confidence: timingIntent !== "unspecified" ? 0.72 : 0.55,
    }
  })

export const createLocalGoalPlan = ({
  goalTitle,
  dueDate,
  restDays,
  dailyMinutes = 45,
  maxTasksPerDay = 2,
}: {
  goalTitle: string
  dueDate: Date
  restDays: number[]
  dailyMinutes?: number
  maxTasksPerDay?: number
}): AiGoalTask[] => {
  const availableDates: Date[] = []
  for (let cursor = addLocalDays(new Date(), 1); cursor <= dueDate; cursor = addLocalDays(cursor, 1)) {
    if (!restDays.includes(cursor.getDay())) availableDates.push(cursor)
  }
  const templates = [
    ["Başarı ölçütünü netleştir", `${goalTitle} için tamamlandı sayılacak somut sonucu tek cümlede yaz`, "Hazırlık"],
    ["Gerekli kaynakları hazırla", "İlk uygulama oturumu için gereken araç ve kaynakları tek yerde topla", "Hazırlık"],
    ["İlk somut çıktıyı oluştur", `${goalTitle} için değerlendirilebilir ilk çıktıyı tamamla`, "Uygulama"],
    ["İlk çıktıyı değerlendir", "Çıktıyı başarı ölçütüne göre kontrol edip eksikleri listele", "Kontrol"],
    ["En önemli eksiği tamamla", "İlerlemeyi en çok etkileyen tek eksiği gider", "Uygulama"],
    ["Odaklı uygulama oturumu yap", `${goalTitle} için kesintisiz bir çalışma bloğunu tamamla`, "Uygulama"],
    ["Sonucu gerçek koşullarda dene", "Ortaya çıkan sonucu gerçek kullanım koşuluna yakın biçimde test et", "Pratik"],
    ["İlk geri bildirimi topla", "Ortaya çıkan çalışma için en az bir somut geri bildirim al ve not et", "Kontrol"],
    ["Geri bildirimi uygula", "En önemli geri bildirime göre çıktıda tek bir anlamlı iyileştirme yap", "Uygulama"],
    ["Zorlanan noktayı tekrar et", "En çok zorlanılan bölümü belirleyip odaklı bir tekrar tamamla", "Pratik"],
    ["İlerlemeyi ölç", "Mevcut sonucu başlangıçtaki başarı ölçütüyle karşılaştırıp farkı kaydet", "Kontrol"],
    ["İkinci uygulama çıktısını tamamla", "İlk denemedeki eksikleri giderecek yeni bir somut çıktı üret", "Uygulama"],
    ["Çıktıyı sadeleştir", "Gereksiz adımları ayıklayıp sonucu daha net ve kullanılabilir hâle getir", "İyileştirme"],
    ["Kalite kontrol listesi oluştur", "Son değerlendirmede kullanılacak kısa ve ölçülebilir bir kontrol listesi hazırla", "Kontrol"],
    ["Kontrol listesini uygula", "Çıktıyı kontrol listesindeki her maddeye göre gözden geçir", "Kontrol"],
    ["Kalan tek engeli kaldır", "Hedefin tamamlanmasını engelleyen en önemli işi bitir", "Uygulama"],
    ["Son denemeyi tamamla", "Hedef çıktısını baştan sona gerçek koşullarda bir kez uygula", "Pratik"],
    ["Eksikleri kapat", "Son denemede görülen küçük eksikleri tamamla", "İyileştirme"],
    ["Sonucu belgele", "Elde edilen sonucu ve devam ettirilecek alışkanlığı kısa biçimde kaydet", "Kapanış"],
    ["Sürdürülebilir devam planı yaz", "Hedef sonrasında ilerlemeyi koruyacak bir sonraki küçük adımı belirle", "Kapanış"],
    ["Son kontrolü tamamla", "Eksikleri kapatıp hedef çıktısını teslim edilebilir hâle getir", "Kontrol"],
  ] as const
  const capacity = Math.max(1, availableDates.length * maxTasksPerDay)
  const activeWeeks = Math.max(1, Math.ceil(availableDates.length / 7))
  const taskCount = Math.min(templates.length, capacity, Math.max(8, activeWeeks * maxTasksPerDay))
  return Array.from({ length: taskCount }, (_, index) => {
    const template = templates[index]
    const date = availableDates[Math.min(Math.floor(index * availableDates.length / taskCount), availableDates.length - 1)]
    return {
      title: template[0],
      description: template[1],
      priority: index < 2 ? "high" : "medium",
      category: "personal",
      durationMinutes: Math.max(15, Math.floor(dailyMinutes / maxTasksPerDay)),
      timingIntent: "unspecified",
      recurrence: "none",
      reminderOffsetsMinutes: [],
      subtasks: [],
      confidence: 0.5,
      scheduledDate: toLocalDateKey(date ?? dueDate),
      phase: template[2],
    }
  })
}
