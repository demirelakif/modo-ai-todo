module.exports = function (api) {
  api.cache(true)

  return {
    presets: [
      [
        "babel-preset-expo",
        {
          // SDK 54'te Zustand middleware'in web bundle'ındaki import.meta'yı
          // Expo'nun güvenli runtime registry'sine dönüştürür.
          unstable_transformImportMeta: true,
        },
      ],
    ],
  }
}
