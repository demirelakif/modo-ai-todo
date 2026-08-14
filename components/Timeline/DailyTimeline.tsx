import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import type { Commitment, ScheduleData } from "@/types/schedule"
import type { Todo } from "@/types/todo"
import { getTodoScheduledStart } from "@/types/todo"
import { isSameLocalDay, toLocalDateKey } from "@/utils/dateUtils"
import { getAvailabilityForDate, mergeIntervals, minuteOfDay, roundToStep } from "@/utils/planningEngine"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { Gesture, GestureDetector } from "react-native-gesture-handler"
import Animated, {
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated"

const HOUR_HEIGHT = 72
const MINUTE_HEIGHT = HOUR_HEIGHT / 60
const LEFT_GUTTER = 58

const formatTime = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`

const commitmentApplies = (item: Commitment, date: Date) => {
  if (item.recurrence === "none") return item.dateKey === toLocalDateKey(date)
  if (item.recurrence === "daily") return true
  return item.weekdays.includes(date.getDay())
}

const DraggableTask = memo(function DraggableTask({
  todo,
  startHour,
  onDragStart,
  onDragMove,
  onDragEnd,
  scrollCompensation,
  onDrop,
  onPress,
  onToggle,
  goalTitle,
  laneIndex,
  laneCount,
  canvasWidth,
}: {
  todo: Todo
  startHour: number
  onDragStart: () => void
  onDragMove: (absoluteY: number) => void
  onDragEnd: () => void
  scrollCompensation: SharedValue<number>
  onDrop: (todoId: string, originalStartMinute: number, translationY: number) => boolean
  onPress: (todo: Todo) => void
  onToggle: (id: string) => void
  goalTitle?: string
  laneIndex: number
  laneCount: number
  canvasWidth: number
}) {
  const start = getTodoScheduledStart(todo)!
  const startMinute = minuteOfDay(start)
  const duration = todo.remainingMinutes ?? todo.durationMinutes ?? 30
  const translationY = useSharedValue(0)
  const dragging = useSharedValue(false)
  const endedNormally = useSharedValue(false)

  const finishDrop = useCallback((gestureTranslationY: number) => {
    const accepted = onDrop(todo.id, startMinute, gestureTranslationY)
    if (!accepted) {
      translationY.value = withSpring(0)
      scrollCompensation.value = withSpring(0)
      return
    }
    requestAnimationFrame(() => {
      translationY.value = 0
      scrollCompensation.value = 0
    })
  }, [onDrop, scrollCompensation, startMinute, todo.id, translationY])

  const gesture = Gesture.Pan()
    .enabled(!todo.completed)
    .activateAfterLongPress(250)
    .onBegin(() => {
      endedNormally.value = false
      dragging.value = true
      runOnJS(onDragStart)()
    })
    .onUpdate((event) => {
      translationY.value = event.translationY
      runOnJS(onDragMove)(event.absoluteY)
    })
    .onEnd((event) => {
      endedNormally.value = true
      runOnJS(finishDrop)(event.translationY)
      dragging.value = false
    })
    .onFinalize(() => {
      if (!endedNormally.value) {
        translationY.value = withSpring(0)
        scrollCompensation.value = withSpring(0)
      }
      runOnJS(onDragEnd)()
      dragging.value = false
    })

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translationY.value + scrollCompensation.value },
      { scale: dragging.value ? 1.025 : 1 },
    ],
    zIndex: dragging.value ? 20 : 5,
    opacity: dragging.value ? 0.92 : todo.completed ? 0.55 : 1,
  }))
  const taskAreaWidth = Math.max(0, canvasWidth - LEFT_GUTTER - SPACING.sm)
  const laneGap = laneCount > 1 ? 4 : 0
  const laneWidth = laneCount > 1 ? (taskAreaWidth - laneGap * (laneCount - 1)) / laneCount : undefined

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          styles.task,
          {
            top: (startMinute - startHour * 60) * MINUTE_HEIGHT,
            left: laneCount > 1 ? LEFT_GUTTER + laneIndex * ((laneWidth ?? 0) + laneGap) : LEFT_GUTTER,
            right: laneCount > 1 ? undefined : SPACING.sm,
            width: laneWidth,
            minHeight: Math.max(38, duration * MINUTE_HEIGHT),
            borderLeftColor:
              todo.priority === "high"
                ? Colors.highPriority
                : todo.priority === "medium"
                  ? Colors.mediumPriority
                  : Colors.lowPriority,
          },
          animatedStyle,
        ]}
      >
        <TouchableOpacity style={styles.check} onPress={() => onToggle(todo.id)} accessibilityLabel={`${todo.title} görevini tamamla`}>
          <FontAwesome name={todo.completed ? "check-circle" : "circle-o"} size={18} color={todo.completed ? Colors.success : Colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.taskText} onPress={() => onPress(todo)} accessibilityLabel={`${todo.title}, ${formatTime(startMinute)}, ${duration} dakika`}>
          <Text style={[styles.taskTitle, todo.completed && styles.completed]} numberOfLines={1}>{todo.title}</Text>
          {goalTitle && <Text style={styles.goalMeta} numberOfLines={1}>🎯 {goalTitle}</Text>}
          <Text style={styles.taskMeta}>{formatTime(startMinute)} · {duration} dk · Taşımak için basılı tut</Text>
        </TouchableOpacity>
        {!todo.completed && <FontAwesome name="arrows-v" size={14} color={Colors.textTertiary} />}
        {laneCount > 1 && <View style={styles.conflictBadge}><FontAwesome name="exclamation" size={9} color={Colors.white} /></View>}
      </Animated.View>
    </GestureDetector>
  )
})

export default function DailyTimeline({
  date,
  todos,
  schedule,
  fullDay = false,
  onDropTask,
  onPressTask,
  onToggleTask,
  onPressEmpty,
  getGoalTitle,
}: {
  date: Date
  todos: Todo[]
  schedule: ScheduleData
  fullDay?: boolean
  onDropTask: (todoId: string, startMinute: number) => boolean
  onPressTask: (todo: Todo) => void
  onToggleTask: (id: string) => void
  onPressEmpty?: (startMinute: number) => void
  getGoalTitle?: (goalId: string) => string | undefined
}) {
  const viewportRef = useRef<View>(null)
  const scrollRef = useRef<ScrollView>(null)
  const scrollOffsetRef = useRef(0)
  const dragStartScrollOffsetRef = useRef(0)
  const viewportTopRef = useRef(0)
  const viewportHeightRef = useRef(0)
  const autoScrollDirectionRef = useRef(0)
  const autoScrollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const scrollCompensation = useSharedValue(0)
  const [hasMeasuredViewport, setHasMeasuredViewport] = useState(false)
  const [canvasWidth, setCanvasWidth] = useState(0)
  const commitments = schedule.commitments.filter((item) => commitmentApplies(item, date))
  const availability = getAvailabilityForDate(date, schedule)
  const bounds = useMemo(() => {
    if (fullDay) return { startHour: 0, endHour: 24 }
    const taskMinutes = todos.flatMap((todo) => {
      const start = getTodoScheduledStart(todo)
      return start && isSameLocalDay(start, date) ? [minuteOfDay(start)] : []
    })
    const starts = [...availability.map((item) => item.startMinute), ...commitments.map((item) => item.startMinute), ...taskMinutes]
    const ends = [...availability.map((item) => item.endMinute), ...commitments.map((item) => item.endMinute), ...taskMinutes.map((item) => item + 60)]
    return {
      startHour: Math.max(0, Math.min(6, Math.floor(Math.min(...starts, 8 * 60) / 60))),
      endHour: Math.min(24, Math.max(22, Math.ceil(Math.max(...ends, 22 * 60) / 60))),
    }
  }, [availability, commitments, date, fullDay, todos])
  const hours = Array.from({ length: bounds.endHour - bounds.startHour + 1 }, (_, index) => bounds.startHour + index)
  const height = (bounds.endHour - bounds.startHour) * HOUR_HEIGHT
  const unavailable = useMemo(() => {
    const dayStart = bounds.startHour * 60
    const dayEnd = bounds.endHour * 60
    const visibleAvailability = mergeIntervals(availability)
      .map((slot) => ({ startMinute: Math.max(dayStart, slot.startMinute), endMinute: Math.min(dayEnd, slot.endMinute) }))
      .filter((slot) => slot.endMinute > slot.startMinute)
    const blocked: { startMinute: number; endMinute: number }[] = []
    let cursor = dayStart
    visibleAvailability.forEach((slot) => {
      if (slot.startMinute > cursor) blocked.push({ startMinute: cursor, endMinute: slot.startMinute })
      cursor = Math.max(cursor, slot.endMinute)
    })
    if (cursor < dayEnd) blocked.push({ startMinute: cursor, endMinute: dayEnd })
    return blocked
  }, [availability, bounds.endHour, bounds.startHour])
  const overlapLayout = useMemo(() => {
    const scheduled = todos
      .map((todo) => {
        if (todo.completed) return undefined
        const start = getTodoScheduledStart(todo)
        return start ? { todo, start: minuteOfDay(start), end: minuteOfDay(start) + (todo.remainingMinutes ?? todo.durationMinutes ?? 30) } : undefined
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .sort((a, b) => a.start - b.start || a.end - b.end)
    const result = new Map<string, { laneIndex: number; laneCount: number }>()
    let component: typeof scheduled = []
    let componentEnd = -1
    const flush = () => {
      if (!component.length) return
      const active: { end: number; lane: number }[] = []
      let maxLanes = 1
      component.forEach((item) => {
        for (let index = active.length - 1; index >= 0; index -= 1) if (active[index].end <= item.start) active.splice(index, 1)
        const used = new Set(active.map((entry) => entry.lane))
        let lane = 0
        while (used.has(lane)) lane += 1
        active.push({ end: item.end, lane })
        maxLanes = Math.max(maxLanes, active.length, lane + 1)
        result.set(item.todo.id, { laneIndex: lane, laneCount: 1 })
      })
      component.forEach((item) => result.set(item.todo.id, { laneIndex: result.get(item.todo.id)?.laneIndex ?? 0, laneCount: maxLanes }))
      component = []
      componentEnd = -1
    }
    scheduled.forEach((item) => {
      if (component.length && item.start >= componentEnd) flush()
      component.push(item)
      componentEnd = Math.max(componentEnd, item.end)
    })
    flush()
    return result
  }, [todos])
  const overlappingTaskCount = [...overlapLayout.values()].filter((item) => item.laneCount > 1).length
  const now = new Date()
  const showNow = isSameLocalDay(now, date) && minuteOfDay(now) >= bounds.startHour * 60 && minuteOfDay(now) <= bounds.endHour * 60
  const firstPlannedMinute = Math.min(
    ...todos.map((todo) => minuteOfDay(getTodoScheduledStart(todo)!)),
    ...availability.map((item) => item.startMinute),
    8 * 60
  )
  const focusMinute = showNow ? minuteOfDay(now) : firstPlannedMinute
  const initialScrollY = Math.max(
    0,
    (focusMinute - bounds.startHour * 60 - 60) * MINUTE_HEIGHT
  )

  const stopAutoScroll = useCallback(() => {
    autoScrollDirectionRef.current = 0
    if (autoScrollTimerRef.current) {
      clearInterval(autoScrollTimerRef.current)
      autoScrollTimerRef.current = null
    }
  }, [])

  const startAutoScroll = useCallback((direction: number) => {
    if (autoScrollDirectionRef.current === direction && autoScrollTimerRef.current) return
    stopAutoScroll()
    if (direction === 0) return
    autoScrollDirectionRef.current = direction
    autoScrollTimerRef.current = setInterval(() => {
      const maxScroll = Math.max(0, height + SPACING.xl - viewportHeightRef.current)
      const nextOffset = Math.max(
        0,
        Math.min(maxScroll, scrollOffsetRef.current + autoScrollDirectionRef.current * 10)
      )
      if (nextOffset === scrollOffsetRef.current) return
      scrollOffsetRef.current = nextOffset
      scrollCompensation.value = nextOffset - dragStartScrollOffsetRef.current
      scrollRef.current?.scrollTo({ y: nextOffset, animated: false })
    }, 16)
  }, [height, scrollCompensation, stopAutoScroll])

  const handleDragStart = useCallback(() => {
    dragStartScrollOffsetRef.current = scrollOffsetRef.current
    scrollCompensation.value = 0
  }, [scrollCompensation])

  const handleDragMove = useCallback((absoluteY: number) => {
    const edgeSize = Math.min(72, viewportHeightRef.current * 0.22)
    const top = viewportTopRef.current
    const bottom = top + viewportHeightRef.current
    if (absoluteY < top + edgeSize) startAutoScroll(-1)
    else if (absoluteY > bottom - edgeSize) startAutoScroll(1)
    else stopAutoScroll()
  }, [startAutoScroll, stopAutoScroll])

  const handleDrop = useCallback((todoId: string, originalStartMinute: number, translationY: number) => {
    stopAutoScroll()
    const todo = todos.find((item) => item.id === todoId)
    if (!todo) return false
    const duration = todo.remainingMinutes ?? todo.durationMinutes ?? 30
    const scrollDelta = scrollOffsetRef.current - dragStartScrollOffsetRef.current
    const rawTarget = roundToStep(originalStartMinute + (translationY + scrollDelta) / MINUTE_HEIGHT)
    const minTarget = bounds.startHour * 60
    const maxTarget = Math.max(minTarget, bounds.endHour * 60 - duration)
    return onDropTask(todoId, Math.max(minTarget, Math.min(maxTarget, rawTarget)))
  }, [bounds.endHour, bounds.startHour, onDropTask, stopAutoScroll, todos])

  const measureViewport = useCallback(() => {
    viewportRef.current?.measureInWindow((_x, y, _width, measuredHeight) => {
      viewportTopRef.current = y
      viewportHeightRef.current = measuredHeight
      setHasMeasuredViewport(true)
    })
  }, [])

  const handleEmptyPress = useCallback((locationY: number) => {
    if (!onPressEmpty) return
    const minute = roundToStep(bounds.startHour * 60 + locationY / MINUTE_HEIGHT)
    onPressEmpty(Math.max(bounds.startHour * 60, Math.min(bounds.endHour * 60 - 15, minute)))
  }, [bounds.endHour, bounds.startHour, onPressEmpty])

  useEffect(() => stopAutoScroll, [stopAutoScroll])

  return (
    <View ref={viewportRef} style={styles.scroll} onLayout={measureViewport}>
      {overlappingTaskCount > 0 && (
        <View style={styles.overlapNotice}>
          <View style={styles.overlapNoticeIcon}><FontAwesome name="exclamation" size={11} color={Colors.white} /></View>
          <View style={styles.overlapNoticeCopy}><Text style={styles.overlapNoticeTitle}>Görevler üst üste binmiş</Text><Text style={styles.overlapNoticeText}>{overlappingTaskCount} görev aynı zaman aralığını paylaşıyor. Blokları sürükleyerek ayırabilirsin.</Text></View>
        </View>
      )}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={{ height: height + SPACING.xl }}
        showsVerticalScrollIndicator
        nestedScrollEnabled
        scrollEventThrottle={16}
        onScroll={(event) => {
          scrollOffsetRef.current = event.nativeEvent.contentOffset.y
        }}
        onContentSizeChange={() => {
          if (!hasMeasuredViewport) measureViewport()
          scrollOffsetRef.current = initialScrollY
          scrollRef.current?.scrollTo({ y: initialScrollY, animated: false })
        }}
      >
        <View style={[styles.canvas, { height }]} onLayout={(event) => setCanvasWidth(event.nativeEvent.layout.width)}> 
        {onPressEmpty && (
          <Pressable
            style={styles.emptySlotLayer}
            onPress={(event) => handleEmptyPress(event.nativeEvent.locationY)}
            accessibilityRole="button"
            accessibilityLabel="Boş saate görev ekle"
          />
        )}
        {hours.map((hour) => (
          <View key={hour} style={[styles.hourLine, { top: (hour - bounds.startHour) * HOUR_HEIGHT }]}>
            <Text style={styles.hourText}>{String(hour).padStart(2, "0")}:00</Text>
            <View style={styles.line} />
          </View>
        ))}

        {availability.map((item, index) => (
          <View key={`available-${index}`} pointerEvents="none" style={[styles.available, { top: (item.startMinute - bounds.startHour * 60) * MINUTE_HEIGHT, height: (item.endMinute - item.startMinute) * MINUTE_HEIGHT }]} />
        ))}

        {unavailable.map((item, index) => {
          const blockHeight = (item.endMinute - item.startMinute) * MINUTE_HEIGHT
          return (
            <View key={`unavailable-${index}`} pointerEvents="none" style={[styles.unavailable, { top: (item.startMinute - bounds.startHour * 60) * MINUTE_HEIGHT, height: blockHeight }]}>
              <View style={styles.unavailableRail} />
              {blockHeight >= 42 && <>
                <View style={styles.unavailableLabel}><FontAwesome name="clock-o" size={11} color={Colors.textSecondary} /><Text style={styles.unavailableText} numberOfLines={1}>Planlanamaz · Program ayarı</Text></View>
              </>}
            </View>
          )
        })}

        {commitments.map((item) => (
          <View key={item.id} style={[styles.commitment, { top: (item.startMinute - bounds.startHour * 60) * MINUTE_HEIGHT, minHeight: Math.max(36, (item.endMinute - item.startMinute) * MINUTE_HEIGHT) }]}>
            <FontAwesome name="lock" size={13} color={Colors.textSecondary} />
            <View style={styles.taskText}>
              <Text style={styles.commitmentTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.taskMeta}>{formatTime(item.startMinute)}–{formatTime(item.endMinute)} · Meşgul</Text>
            </View>
          </View>
        ))}

        {todos.map((todo) => {
          const layout = overlapLayout.get(todo.id) ?? { laneIndex: 0, laneCount: 1 }
          return <DraggableTask
              key={todo.id}
              todo={todo}
              startHour={bounds.startHour}
              onDragStart={handleDragStart}
              onDragMove={handleDragMove}
              onDragEnd={stopAutoScroll}
              scrollCompensation={scrollCompensation}
              onDrop={handleDrop}
              onPress={onPressTask}
              onToggle={onToggleTask}
              goalTitle={todo.goalId ? getGoalTitle?.(todo.goalId) : undefined}
              laneIndex={layout.laneIndex}
              laneCount={layout.laneCount}
              canvasWidth={canvasWidth}
            />
        })}

        {showNow && (
          <View pointerEvents="none" style={[styles.nowLine, { top: (minuteOfDay(now) - bounds.startHour * 60) * MINUTE_HEIGHT }]}>
            <View style={styles.nowDot} /><View style={styles.nowRule} />
          </View>
        )}
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  canvas: { position: "relative", marginRight: SPACING.sm, paddingTop: SPACING.xs },
  emptySlotLayer: { position: "absolute", left: LEFT_GUTTER, right: 0, top: 0, bottom: 0, zIndex: 1 },
  hourLine: { position: "absolute", left: 0, right: 0, flexDirection: "row", alignItems: "center" },
  hourText: { width: LEFT_GUTTER - 8, color: Colors.textTertiary, fontSize: FONT_SIZES.xs, textAlign: "right", fontVariant: ["tabular-nums"] },
  line: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border, flex: 1, marginLeft: SPACING.sm },
  available: { position: "absolute", left: LEFT_GUTTER, right: 0, backgroundColor: Colors.primaryLight, opacity: 0.17, borderRadius: BORDER_RADIUS.sm },
  unavailable: { position: "absolute", left: LEFT_GUTTER, right: SPACING.sm, alignItems: "center", justifyContent: "center", backgroundColor: "#F6F7F9", borderRadius: BORDER_RADIUS.sm, borderWidth: 1, borderStyle: "dashed", borderColor: "#D9DEE5", overflow: "hidden", zIndex: 0 },
  unavailableRail: { position: "absolute", left: 0, top: 0, bottom: 0, width: 3, backgroundColor: "#C8CDD5" },
  unavailableLabel: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: SPACING.sm, paddingVertical: 5, borderRadius: BORDER_RADIUS.lg, backgroundColor: Colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border },
  unavailableText: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, fontWeight: "700" },
  commitment: { position: "absolute", left: LEFT_GUTTER, right: SPACING.sm, padding: SPACING.sm, flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.surfaceSecondary, borderWidth: 1, borderColor: Colors.border, zIndex: 2 },
  commitmentTitle: { color: Colors.textPrimary, fontWeight: "700", fontSize: FONT_SIZES.sm },
  task: { position: "absolute", left: LEFT_GUTTER, right: SPACING.sm, padding: SPACING.sm, flexDirection: "row", alignItems: "center", gap: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.surface, borderLeftWidth: 4, borderWidth: 1, borderColor: Colors.border, shadowColor: Colors.black, shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  check: { padding: 2 },
  taskText: { flex: 1, alignSelf: "stretch", justifyContent: "center", minWidth: 0 },
  taskTitle: { color: Colors.textPrimary, fontWeight: "700", fontSize: FONT_SIZES.sm },
  taskMeta: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, marginTop: 2 },
  goalMeta: { color: Colors.primary, fontSize: FONT_SIZES.xs, fontWeight: "700", marginTop: 2 },
  conflictBadge: { position: "absolute", top: -6, right: -6, width: 18, height: 18, alignItems: "center", justifyContent: "center", borderRadius: 9, backgroundColor: Colors.warning, borderWidth: 2, borderColor: Colors.surface },
  overlapNotice: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginHorizontal: SPACING.sm, marginBottom: SPACING.sm, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: "#FFF6E5", borderWidth: 1, borderColor: "#F2D79B" },
  overlapNoticeIcon: { width: 24, height: 24, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: Colors.warning },
  overlapNoticeCopy: { flex: 1 },
  overlapNoticeTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.sm, fontWeight: "800" },
  overlapNoticeText: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, lineHeight: 17, marginTop: 2 },
  completed: { textDecorationLine: "line-through", color: Colors.textTertiary },
  nowLine: { position: "absolute", left: LEFT_GUTTER - 5, right: 0, flexDirection: "row", alignItems: "center", zIndex: 30 },
  nowDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.error },
  nowRule: { height: 2, flex: 1, backgroundColor: Colors.error },
})
