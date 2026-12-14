/* =====================================================
   config.js  →  LE SEUL FICHIER À PERSONNALISER
   ===================================================== */
window.CONFIG = {
  // Prénom / surnom de ton pote (affiché sur l'accueil)
  friendName: "Gaël",

  // Points cumulés nécessaires pour débloquer chaque skin (dans l'ordre des skins)
  // [Classique, Vert Néon, Shuriken, Dragon Blade, Légende Dorée]
  skinThresholds: [0, 3000, 12000, 25000, 50000],

  // ---- Page Noël 2026 ----
  noelUnlock: "2026-12-25T00:00:00",   // date/heure d'ouverture du cadeau
  noelTitle: "Joyeux Noël 🎄",
  noelMessage: "Je te souhaite un joyeux Noël et une joyeuse nouvelle année! Je nous souhaite encore plein de jeux ensemble et de bons moments. Je ne suis pas si loin mais j'aimerais de temps en temps être plus proche de vous pour être présente lors de nos moments de vie.",
  noelGift: "🎁 Ton cadeau : me supporter pour encore une année! signé Momo le s",

  // ---- Page Archive ----
  // Ajoute un bloc { ... } par ancien cadeau / souvenir
  archive: [
    {
      title: "Futur emplacement de Noël 20226!",
      date: "2026",
      desc: "Pour revenir sur le message même après!",
      url: ""            // ex: "https://tonpseudo.github.io/ancien-site/" (laisse vide si pas de lien)
    }
  ]
};
