import { GoogleGenAI } from "@google/genai"

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "YOUR_GEMINI_API_KEY"

export interface ParsedGoalTodo {
  title: string
  description?: string
  priority: "high" | "medium" | "low"
  category: string
}

export const generateGoalTodos = async (goalTitle: string, motivation: string): Promise<ParsedGoalTodo[]> => {
  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY })

    const prompt = `Kullanıcının hedefi: "${goalTitle}". 
Motivasyonu: "${motivation}"

Bu hedefe ulaşmak için atabileceği 3-5 küçük ama etkili adım öner. Her adım kısa ve yapılabilir olsun.

Her görev için şu bilgileri çıkar:
- title: Kısa ve net başlık (Türkçe)
- description: Detaylı açıklama (Türkçe)
- priority: high, medium, low (önem durumuna göre)
- category: work, personal, health, study, shopping, other kategorilerinden biri

Sadece JSON array formatında yanıt ver, başka açıklama ekleme. Örnek format:
[{"title": "Her gün 10 kelime öğren", "description": "YDS kelime listesinden günlük 10 yeni kelime çalış", "priority": "high", "category": "study"}]`

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      contents: prompt,
    })

    const text = response.text

    // JSON'u temizle ve parse et
    const cleanedText = text?.replace(/```json\n?|\n?```/g, "").trim()

    try {
      const parsedData = JSON.parse(cleanedText || "[]")
      return Array.isArray(parsedData) ? parsedData : []
    } catch (parseError) {
      console.error("JSON parse error:", parseError, "Raw text:", text)
      // Fallback: Basit görevler
      return [
        {
          title: `${goalTitle} için plan yap`,
          description: `${goalTitle} hedefine ulaşmak için detaylı bir plan oluştur`,
          priority: "high" as const,
          category: "personal",
        },
        {
          title: "Günlük ilerleme takibi",
          description: "Her gün ilerlemeni kaydet ve değerlendir",
          priority: "medium" as const,
          category: "personal",
        },
      ]
    }
  } catch (error) {
    console.error("Gemini API error:", error)
    // Fallback görevler
    return [
      {
        title: `${goalTitle} için araştırma yap`,
        description: `${goalTitle} konusunda detaylı araştırma yap`,
        priority: "high" as const,
        category: "personal",
      },
      {
        title: "Hedef için zaman planı oluştur",
        description: "Hedefe ulaşmak için günlük/haftalık zaman planı yap",
        priority: "medium" as const,
        category: "personal",
      },
    ]
  }
}

export const generateMotivationalMessage = async (goalTitle: string, progress: number): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY })

    const prompt = `Kullanıcının hedefi: "${goalTitle}"
İlerleme durumu: %${progress}

Bu hedefe yönelik kısa, motive edici bir mesaj yaz. Türkçe olsun ve emoji kullan. Maksimum 50 kelime.

Sadece mesajı döndür, başka açıklama ekleme.`

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      contents: prompt,
    })

    const text = response.text?.trim()
    return text || "Hedefine doğru ilerliyorsun! Devam et! 💪"
  } catch (error) {
    console.error("Motivational message generation error:", error)

    // Progress'e göre fallback mesajlar
    if (progress >= 80) {
      return "Neredeyse bitirdin! Son spurt zamanı! 🏁✨"
    } else if (progress >= 60) {
      return "Harika gidiyorsun! Hedefine çok yaklaştın! 🚀💪"
    } else if (progress >= 40) {
      return "Yarı yoldasın! Devam et, sen yaparsın! 💪🎯"
    } else if (progress >= 20) {
      return "İyi bir başlangıç yaptın! Momentum'u koru! 🌟💫"
    } else {
      return "Her büyük yolculuk tek adımla başlar! Başlangıç yaptın! 🌱✨"
    }
  }
}
