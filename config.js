/* =====================================================
   config.js  →  LE SEUL FICHIER À PERSONNALISER
   ===================================================== */
window.CONFIG = {
  // Prénom / surnom de ton pote (affiché sur l'accueil)
  friendName: "toi",

  // Points cumulés nécessaires pour débloquer chaque skin (dans l'ordre des skins)
  // [Classique, Vert Néon, Shuriken, Dragon Blade, Légende Dorée]
  skinThresholds: [0, 3000, 12000, 25000, 50000],

  // ---- Page Noël 2026 ----
  noelUnlock: "2026-12-25T00:00:00",   // date/heure d'ouverture du cadeau
  noelTitle: "Joyeux Noël 🎄",
  noelMessage: "Écris ici ton message perso pour Noël. Tu peux faire plusieurs phrases !",
  noelGift: "🎁 Ton cadeau : (décris-le ici)",

  // ---- Page Archive ----
  // Ajoute un bloc { ... } par ancien cadeau / souvenir
  archive: [
    {
      title: "Premier cadeau",
      date: "2026",
      desc: "Remplace ce texte par un souvenir ou un lien vers un ancien mini-site.",
      url: ""            // ex: "https://tonpseudo.github.io/ancien-site/" (laisse vide si pas de lien)
    }
  ]
};
