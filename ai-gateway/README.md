# Modo AI Gateway

Mobil uygulamanın içinde sağlayıcı anahtarı tutmayan Cloudflare Worker katmanı.

## Telefonda yerel test

```bash
cd ai-gateway
cp .dev.vars.example .dev.vars
# .dev.vars içindeki sağlayıcı anahtarını doldurun
yarn
yarn dev --ip 0.0.0.0
```

Gateway'i hızlıca doğrulayın:

```bash
curl http://127.0.0.1:8787/health
# {"ok":true}
```

Proje kökünde `.env.example` dosyasını `.env` olarak kopyalayın ve
`YOUR_COMPUTER_LAN_IP` değerini bilgisayarın yerel IP adresiyle değiştirin.
Telefon ve bilgisayar aynı Wi-Fi ağında olmalıdır. Ardından Expo'yu önbelleği
temizleyerek yeniden başlatın:

```bash
cp .env.example .env
npx expo start -c
```

`.dev.vars` ve `.env` Git tarafından yok sayılır; API anahtarlarını bu örnek
dosyalara veya uygulama kaynak koduna yazmayın.

## Cloudflare'a yayınlama

```bash
cd ai-gateway
yarn
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put GROQ_API_KEY
yarn deploy
```

Worker adresini mobil projenin yerel `.env` dosyasına ekleyin:

```bash
EXPO_PUBLIC_AI_GATEWAY_URL=https://modo-ai-gateway.<account>.workers.dev
```

Üretimde `ALLOWED_ORIGIN`, Cloudflare rate limiting/WAF ve mümkünse Firebase
App Check + Play Integrity doğrulaması etkinleştirilmelidir. Ücretsiz sağlayıcı
kotaları kullanılabilirlik garantisi değildir; gateway otomatik olarak diğer
sağlayıcıyı dener ve mobil istemci çevrimdışı kurallı fallback'e sahiptir.
