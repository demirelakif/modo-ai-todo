import { PostHog } from "posthog-react-native"

// PostHog istemcisini ortam değişkenleriyle başlat
const posthog = new PostHog(process.env.EXPO_PUBLIC_POSTHOG_API_KEY!, {
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST!,
  // Otomatik ekran görüntüleme takibini devre dışı bırakmak isterseniz:
  // captureScreenViews: false,
})

export default posthog
