# Modo — AI Destekli Günlük Görev ve Hedef Planlayıcı

**Modo**, Türkçe doğal dilde yazılan düşünceleri gerçekçi ve zamanlanmış
görevlere dönüştüren, çevrimdışı çalışabilen kişisel planlayıcıdır. AI servisi
ulaşılamadığında kurallı yerel ayrıştırıcı devreye girer; sağlayıcı anahtarları
mobil uygulama paketinde tutulmaz.

> Gereksinim: Node.js 22 LTS (minimum Node 20.19)

---

## 🚀 Features

- 🤖 **AI-Powered Todo Creation:**  
  For example, if you type _"Doctor appointment tomorrow at 9 AM"_, AI interprets it and adds a **high-priority**, **health** category todo scheduled for tomorrow.  

- ✍️ **Manual Todo Entry:**  
  Classic todo creation available to add and manage tasks manually.  

- 🎯 **Goal Management with AI Planning:**  
  Select a goal, describe your motivation, and let AI generate a tailored set of todos based on your deadline and rest days. Stay on track with automated planning.  

- 💬 **Motivational Quotes Based on Your Progress:**  
  As you complete or miss tasks related to your goal, AI gives you real-time, personalized motivational feedback to keep your momentum strong.  

- 🏆 **Achievements & Progress Tracking:**  
  Earn achievements as you complete tasks and monitor your goal progress directly within the app.  

- 💎 **Modern UI:**  
  Smooth and user-friendly interface.  

- ⚡ **Efficient State & Storage:**  
  Zustand for lightweight state management and AsyncStorage for persistent local data storage.  

- 📅 **Gerçekçi Planlama:**
  Günlük süre, dinlenme günleri ve günlük görev sınırına göre hedef planı.

- 🔁 **Günlük Kullanım:**
  Tekrarlayan görevler, alt görevler, hatırlatmalar, yarına erteleme ve silmeyi geri alma.

---

## 📸 Screenshots

| Description               | 
|---------------------------|
| 🏠 Home Screen      |
| 📋 Main Todo List     |
| ➕ New Todo Entry Screen   |
| 🎯 Goal Creation & Planning|
| 🏅 Achievements & Progress |

---

### 🏠 Home Screen  
<img src="https://github.com/user-attachments/assets/2aa62061-ac17-440b-a9ce-ff10d36053f7" width="300" />  
<img src="https://github.com/user-attachments/assets/61d0d4b1-d690-4bc7-8029-2911445d7f83" width="300" />  

---

### 📋 Main Todo List
<img src="https://github.com/user-attachments/assets/871fa748-65c1-4f0d-ba52-0deb9e42012e" width="300" />  
<img src="https://github.com/user-attachments/assets/b5739dd0-500b-430f-b712-f0ab67c897e7" width="300" />  

---

### ➕ New Todo Entry Sheet  
<img src="https://github.com/user-attachments/assets/4d4150cc-9034-414d-8b45-89e3ecd15693" width="300" />  
<img src="https://github.com/user-attachments/assets/63730aee-1d21-46ef-9a63-455c4ccfca45" width="300" />  
<img src="https://github.com/user-attachments/assets/b6dceaeb-af7b-464d-b1fd-709d56606bcd" width="300" />  


---

### 🎯 Goal Creation & Planning  
<img src="https://github.com/user-attachments/assets/c0027003-6f2b-4965-b453-63f06b8fc2c7" width="300" />  
<img src="https://github.com/user-attachments/assets/9852f68c-ae6f-4712-ab6a-feab5aea16c6" width="300" />  
<img src="https://github.com/user-attachments/assets/2ee5afd6-90de-4b3f-aebf-4ff2ce2068ae" width="300" />  
<img src="https://github.com/user-attachments/assets/36ac7a41-4a4f-45fb-b6f6-a9a87a81b3ef" width="300" /> 
<img src="https://github.com/user-attachments/assets/b37628fa-9235-4722-bb5c-773e7f74b389" width="300" />  
<img src="https://github.com/user-attachments/assets/f25c20ce-2400-4a52-a09e-1f558c07cebf" width="300" />  

---

### 🏅 Achievements & Progress  
<img src="https://github.com/user-attachments/assets/112f6b95-c539-4b18-8328-358df367a871" width="300" />  

---

## 🛠️ Technologies Used

- ⚛️ [React Native](https://reactnative.dev/) & [Expo](https://expo.dev/)  
- 🐻 [Zustand](https://github.com/pmndrs/zustand) — Lightweight and fast state management  
- 💾 [react-native-async-storage](https://github.com/react-native-async-storage/async-storage) — Persistent local storage  
- 🤖 Güvenli Cloudflare Worker gateway üzerinden Gemini Flash-Lite + Groq fallback
- 📱 [Gorhom Bottom Sheet](https://gorhom.github.io/react-native-bottom-sheet/) — Smooth, performant bottom sheets  
- 🤏 [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/) — Haptic feedback for tactile interaction  
- 🔄 [React Navigation](https://reactnavigation.org/) — Navigation
- 🧠 Some UI elements were improved using insights from [Vercel v0](https://v0.dev/), an AI-powered interface tool.
- 📂 Expo file-based routing (app router)

---

## 📦 Installation & Running

```bash
# Clone the repository
git clone https://github.com/your-username/modo-ai-todo.git
cd modo-ai-todo

# Install dependencies
npm install
# or
yarn install

# Run the app
npx expo start
```

Yerel mobil ortamı için `.env`:

```bash
EXPO_PUBLIC_AI_GATEWAY_URL=https://modo-ai-gateway.<account>.workers.dev
EXPO_PUBLIC_POSTHOG_API_KEY=... # opsiyonel
EXPO_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com # opsiyonel
```

Gateway kurulumu için [`ai-gateway/README.md`](./ai-gateway/README.md) dosyasına
bakın. `EXPO_PUBLIC_GEMINI_API_KEY` artık kullanılmaz ve mobil pakete gizli
anahtar eklenmemelidir.

## Kalite kontrolleri

```bash
yarn typecheck
yarn lint
yarn test
yarn doctor
```
You can open the project via Expo Go or run it on an emulator or physical device.


---

## 📬 Contact

Created by [Akif Demirel](https://github.com/demirelakif)  
Feel free to reach out on GitHub or [LinkedIn](https://www.linkedin.com/in/akif-demirel)


