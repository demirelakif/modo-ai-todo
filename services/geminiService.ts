import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "YOUR_GEMINI_API_KEY";

export interface ParsedTodo {
  title: string;
  description?: string;
  priority: "high" | "medium" | "low";
  category: string;
  dueDate?: string;
}

export const parseNaturalLanguageToTodos = async (
  input: string
): Promise<ParsedTodo[]> => {
  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });

    const prompt = `
    Aşağıdaki Türkçe metni analiz et ve todo listesi oluştur. Her todo için şu bilgileri çıkar:
    - title: Kısa ve net başlık (Türkçe)
    - description: Detaylı açıklama (varsa, Türkçe)
    - priority: high, medium, low (aciliyet durumuna göre)
    - category: work, personal, health, study, shopping, other kategorilerinden biri
    - dueDate: Eğer zaman belirtilmişse ISO format (YYYY-MM-DD), bugün için ${
      new Date().toISOString().split("T")[0]
    }
    
    Metin: "${input}"
    
    Sadece JSON array formatında yanıt ver, başka açıklama ekleme. Örnek format:
    [{"title": "Kahvaltı yap", "description": "Sağlıklı kahvaltı hazırla", "priority": "medium", "category": "personal", "dueDate": "2024-01-15"}]
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      contents: prompt,
    });

    const text = response.text;

    // JSON'u temizle ve parse et
    const cleanedText = text?.replace(/```json\n?|\n?```/g, "").trim();

    try {
      const parsedData = JSON.parse(cleanedText || "{}");
      return Array.isArray(parsedData) ? parsedData : [parsedData];
    } catch (parseError) {
      console.error("JSON parse error:", parseError, "Raw text:", text);
      // Fallback: Basit parsing
      return [
        {
          title: input.slice(0, 50) + (input.length > 50 ? "..." : ""),
          description: input,
          priority: "medium" as const,
          category: "personal",
          dueDate: new Date().toISOString().split("T")[0],
        },
      ];
    }
  } catch (error) {
    console.error("Gemini API error:", error);
    // Fallback todo oluştur
    return [
      {
        title: input.slice(0, 50) + (input.length > 50 ? "..." : ""),
        description: input,
        priority: "medium" as const,
        category: "personal",
      },
    ];
  }
};
