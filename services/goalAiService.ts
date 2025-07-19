import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "YOUR_GEMINI_API_KEY";

export interface ParsedGoalTodo {
  title: string;
  description?: string;
  priority: "high" | "medium" | "low";
  category: string;
  scheduledDate: string;
}

export const generateGoalTodosWithTimeline = async (
  goalTitle: string,
  motivation: string,
  dueDate: Date,
  restDays: number[] = []
): Promise<ParsedGoalTodo[]> => {
  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });

    const today = new Date();
    const totalDays = Math.ceil(
      (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    console.log("dueDate:", dueDate);
    console.log("totalDays:", totalDays);
    // Calculate working days (excluding rest days)
    const workingDays = [];
    for (let i = 1; i <= totalDays; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() + i);
      const dayOfWeek = checkDate.getDay();

      if (!restDays.includes(dayOfWeek)) {
        workingDays.push(checkDate.toISOString().split("T")[0]);
      }
    }

    const restDayNames = [
      "Pazar",
      "Pazartesi",
      "Salı",
      "Çarşamba",
      "Perşembe",
      "Cuma",
      "Cumartesi",
    ];
    const restDayText = restDays.map((day) => restDayNames[day]).join(", ");

    const workingDayDates = workingDays.map(
      (date) => new Date(date).toISOString().split("T")[0]
    );
    console.log("woringDayDates", workingDayDates);
    console.log("restDayDates:", restDayText);

    const prompt = `Kullanıcının hedefi: "${goalTitle}". 
Motivasyonu: "${motivation}"
Başlangıç tarihi: ${today.toISOString().split("T")[0]}
Bitiş tarihi: ${dueDate.toISOString().split("T")[0]}
Toplam gün: ${totalDays}
Çalışma günleri: ${workingDayDates.length}
Dinlenme günleri: ${restDayText || "Yok"}

Bu hedefe ulaşmak için ${
      workingDayDates.length
    } günlük sürece yayılacak görevler oluştur.

### GENEL KURALLAR:
1. Her çalışılabilir güne EN AZ 2 görev ata. Aynı güne en fazla 3 görev olabilir.
2. scheduledDate alanı sadece aşağıdaki tarihlerden biri olabilir ve günlere eşit dağılmalı:
${workingDayDates.join(", ")}
3. scheduledDate değerlerini sırayla günlere yay (tüm görevleri aynı güne verme).
4. Görevleri mantıklı bir sırayla oluştur: önce hazırlık (ama uygulamalı), sonra uygulama, sonra değerlendirme.
5. Görevler aksiyon odaklı olmalı. Yasak kelimeler: araştır, düşün, incele, planla, öğren. Tercih edilen kelimeler: yap, uygula, hazırla, çöz, yaz, kaydet, tekrar et, egzersiz yap, oku, anlat, sun.
6. Toplam ${Math.max(workingDayDates.length * 2, 10)} görev üret.

### DİKKAT:
- Hedef "fiziksel" ise görevler egzersiz, beslenme ve ölçüm içermeli.
- Hedef "sınav" gibi bir şeyse görevler test çözme, konu tekrar etme, zaman tutarak çözüm yapma gibi şeyler olmalı.
- Hedef "kariyer" ise görevler CV güncelleme, LinkedIn analizi, iş ilanı tarama, teknik pratik yapma gibi şeyler olabilir.

### JSON FORMATINDA VER:
Sadece aşağıdaki formatta yanıt ver. Başka açıklama ya da açıklayıcı metin ekleme.
[
  {
    "title": "X görev başlığı",
    "description": "Detaylı açıklama",
    "priority": "high" | "medium" | "low",
    "category": "work" | "personal" | "health" | "study" | "shopping" | "other",
    "scheduledDate": "YYYY-MM-DD"
  }
]
`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      contents: prompt,
    });

    const text = response.text;
    console.log(response.text);
    // JSON'u temizle ve parse et
    const cleanedText = text?.replace(/```json\n?|\n?```/g, "").trim();

    try {
      const parsedData = JSON.parse(cleanedText || "[]");
      return Array.isArray(parsedData) ? parsedData : [];
    } catch (parseError) {
      console.error("JSON parse error:", parseError, "Raw text:", text);
      // Fallback: Her çalışma gününe 2 görev
      const fallbackTodos: ParsedGoalTodo[] | PromiseLike<ParsedGoalTodo[]> =
        [];
      workingDays.forEach((date, index) => {
        const dayProgress = (index + 1) / workingDays.length;

        if (dayProgress <= 0.3) {
          // İlk %30 - Hazırlık
          fallbackTodos.push(
            {
              title: `${goalTitle} için kaynak araştır`,
              description: `${goalTitle} konusunda 45 dakika detaylı araştırma yap`,
              priority: "high" as const,
              category: "study",
              scheduledDate: date,
            },
            {
              title: "Günlük plan oluştur",
              description: "Bugün yapılacakları listele ve önceliklendir",
              priority: "medium" as const,
              category: "personal",
              scheduledDate: date,
            }
          );
        } else if (dayProgress <= 0.7) {
          // Orta %40 - Ana çalışma
          fallbackTodos.push(
            {
              title: `${goalTitle} için 1 saat çalış`,
              description: `${goalTitle} konusunda yoğun çalışma yap`,
              priority: "high" as const,
              category: "study",
              scheduledDate: date,
            },
            {
              title: "İlerleme değerlendir",
              description: "Bugünkü çalışmanı değerlendir ve notlar al",
              priority: "medium" as const,
              category: "personal",
              scheduledDate: date,
            }
          );
        } else {
          // Son %30 - Tamamlama
          fallbackTodos.push(
            {
              title: `${goalTitle} son hazırlık`,
              description: `${goalTitle} için son kontrolleri yap`,
              priority: "high" as const,
              category: "study",
              scheduledDate: date,
            },
            {
              title: "Başarıyı kutla",
              description: "Hedefe ulaştığın için kendini ödüllendir",
              priority: "low" as const,
              category: "personal",
              scheduledDate: date,
            }
          );
        }
      });
      return fallbackTodos;
    }
  } catch (error) {
    console.error("Gemini API error:", error);
    // Fallback görevler
    const today = new Date();
    const workingDays = [];
    const totalDays = Math.ceil(
      (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 1000)
    );

    for (let i = 1; i <= Math.min(totalDays, 7); i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() + i);
      const dayOfWeek = checkDate.getDay();

      if (!restDays.includes(dayOfWeek)) {
        workingDays.push(checkDate.toISOString().split("T")[0]);
      }
    }

    return workingDays.flatMap((date) => [
      {
        title: `${goalTitle} için 30 dakika çalış`,
        description: `${goalTitle} konusunda odaklanmış çalışma yap`,
        priority: "high" as const,
        category: "study",
        scheduledDate: date,
      },
      {
        title: "İlerleme kaydet",
        description: "Bugünkü çalışmanı değerlendir ve kaydet",
        priority: "medium" as const,
        category: "personal",
        scheduledDate: date,
      },
    ]);
  }
};

export const generateMotivationalMessage = async (
  goalTitle: string,
  progress: number
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });

    const prompt = `Kullanıcının hedefi: "${goalTitle}"
İlerleme durumu: %${progress}

Bu hedefe yönelik kısa, motive edici bir mesaj yaz. Türkçe olsun ve emoji kullan. Maksimum 50 kelime.

Sadece mesajı döndür, başka açıklama ekleme.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      contents: prompt,
    });

    const text = response.text?.trim();
    return text || "Hedefine doğru ilerliyorsun! Devam et! 💪";
  } catch (error) {
    console.error("Motivational message generation error:", error);

    // Progress'e göre fallback mesajlar
    if (progress >= 80) {
      return "Neredeyse bitirdin! Son spurt zamanı! 🏁✨";
    } else if (progress >= 60) {
      return "Harika gidiyorsun! Hedefine çok yaklaştın! 🚀💪";
    } else if (progress >= 40) {
      return "Yarı yoldasın! Devam et, sen yaparsın! 💪🎯";
    } else if (progress >= 20) {
      return "İyi bir başlangıç yaptın! Momentum'u koru! 🌟💫";
    } else {
      return "Her büyük yolculuk tek adımla başlar! Başlangıç yaptın! 🌱✨";
    }
  }
};
