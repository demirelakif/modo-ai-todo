export const TODO_CATEGORIES = [
  'all', 'work', 'personal', 'health', 'study', 'shopping', 'other'
] as const

export const TODO_PRIORITIES = [
  'all', 'high', 'medium', 'low'
] as const

export const TODO_PRIORITY_OPTIONS = [
  'high', 'medium', 'low'
] as const

export const TODO_CATEGORY_OPTIONS = [
  'work', 'personal', 'health', 'study', 'shopping', 'other'
] as const

export const TODO_PRIORITY_LABELS: Record<(typeof TODO_PRIORITY_OPTIONS)[number], string> = {
  high: "Yüksek",
  medium: "Orta",
  low: "Düşük",
}

export const TODO_CATEGORY_LABELS: Record<(typeof TODO_CATEGORY_OPTIONS)[number], string> = {
  work: "İş",
  personal: "Kişisel",
  health: "Sağlık",
  study: "Eğitim",
  shopping: "Alışveriş",
  other: "Diğer",
}

export const MOTIVATIONAL_QUOTES = [
  "Başarı, küçük çabaların günlük tekrarıdır. 💪",
  "Her yeni gün, yeni bir başlangıçtır. 🌅",
  "Hedeflerine odaklan, engellere değil. 🎯",
  "Bugün kendine yatırım yap, yarın hasat et. 🌱",
  "Küçük adımlar, büyük değişimler yaratır. 👣",
  "Sen düşündüğünden çok daha güçlüsün. ⚡",
  "Vazgeçmek, başarıya en yakın olduğun andır. 🏆",
  "Her zorluk, yeni bir fırsatın kapısıdır. 🚪",
  "Bugün mükemmel bir gün, harika şeyler yapmak için! ✨",
  "Kendine inan, çünkü sen eşsizsin. 🌟"
] as const

export const CALENDAR_CONFIG = {
  DAYS_BEFORE_TODAY: 7,
  DAYS_AFTER_TODAY: 23,
  ITEM_WIDTH: 48,
  SNAP_INTERVAL: 52,
} as const

export const ANIMATION_CONFIG = {
  SPRING_CONFIG: {
    damping: 80,
    overshootClamping: true,
    restDisplacementThreshold: 0.1,
    restSpeedThreshold: 0.1,
    stiffness: 500,
  },
  TIMING_CONFIG: {
    duration: 300,
  },
} as const

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const

export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 20,
  xxxl: 24,
  huge: 32,
  massive: 48,
  giant: 64,
} as const
