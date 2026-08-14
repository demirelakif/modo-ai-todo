import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { parseScheduleText } from "@/services/ai/gatewayClient"
import type { Commitment } from "@/types/schedule"
import { useState } from "react"
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native"

export default function QuickScheduleChangeModal({
  visible,
  onClose,
  onApply,
}: {
  visible: boolean
  onClose: () => void
  onApply: (commitments: Commitment[], unavailableWeekdays: number[]) => Promise<void>
}) {
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!text.trim()) return
    setLoading(true)
    try {
      const parsed = await parseScheduleText(text)
      const commitments = parsed.commitments.map((item, index) => ({
        ...item,
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
        createdAt: new Date(),
      }))
      await onApply(commitments, parsed.unavailableWeekdays)
      setText("")
      onClose()
    } finally {
      setLoading(false)
    }
  }

  const close = () => { Keyboard.dismiss(); onClose() }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={StyleSheet.absoluteFill} onPress={Keyboard.dismiss} accessibilityLabel="Klavyeyi kapat" />
        <View style={styles.card}>
          <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Bugün ne değişti?</Text>
          <Text style={styles.subtitle}>Modo bu zamanı meşgul kabul edip görevlerini yeniden önerecek.</Text>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Örnek: Bugün 15-18 arası dışarıdayım."
            placeholderTextColor={Colors.textTertiary}
            multiline
            autoFocus
            returnKeyType="done"
            blurOnSubmit
            onSubmitEditing={Keyboard.dismiss}
          />
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancel} onPress={close}><Text style={styles.cancelText}>İptal</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.apply, (!text.trim() || loading) && styles.disabled]} onPress={() => void submit()} disabled={!text.trim() || loading}>
              {loading ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.applyText}>Ekle ve planla</Text>}
            </TouchableOpacity>
          </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.overlay, justifyContent: "flex-end", padding: SPACING.lg },
  card: { maxHeight: "82%", backgroundColor: Colors.surface, borderRadius: BORDER_RADIUS.xl, padding: SPACING.xl },
  title: { color: Colors.textPrimary, fontSize: FONT_SIZES.xxl, fontWeight: "800" },
  subtitle: { color: Colors.textSecondary, fontSize: FONT_SIZES.md, lineHeight: 20, marginTop: SPACING.sm },
  input: { minHeight: 100, borderRadius: BORDER_RADIUS.md, padding: SPACING.lg, marginTop: SPACING.md, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, color: Colors.textPrimary, textAlignVertical: "top" },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: SPACING.sm, marginTop: SPACING.md },
  cancel: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  cancelText: { color: Colors.textSecondary, fontWeight: "700" },
  apply: { backgroundColor: Colors.primary, borderRadius: BORDER_RADIUS.md, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, minWidth: 120, alignItems: "center" },
  applyText: { color: Colors.white, fontWeight: "800" },
  disabled: { opacity: 0.5 },
})
