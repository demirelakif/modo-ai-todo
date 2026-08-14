import { PostHog } from "posthog-react-native"
import { Platform } from "react-native"

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY
const posthog = new PostHog(apiKey ?? "disabled", {
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com",
  disabled: !apiKey,
  // Analytics kapalıyken filesystem'i gereksiz yere başlatma.
  persistence: apiKey && Platform.OS !== "web" ? "file" : "memory",
})

export default posthog
