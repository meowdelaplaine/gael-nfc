/* =====================================================
   config.js  →  LE SEUL FICHIER À PERSONNALISER
   ===================================================== */
window.CONFIG = {
  // Prénom / surnom de ton pote (affiché sur l'accueil)
  friendName: "Gaël",

  // Points cumulés nécessaires pour débloquer chaque skin (dans l'ordre des skins)
  // [Classique, Vert Néon, Shuriken, Dragon Blade, Légende Dorée]
  skinThresholds: [0, 3000, 12000, 25000, 50000],

  // ---- LES 3 MORCEAUX : change ici le nom et le BPM ----
  //  name  : le titre affiché dans le jeu
  //  bpm   : le tempo (le jeu le limite entre 70 et 180)
  //  level : le texte de difficulté affiché (Facile, Normal, Difficile… ce que tu veux)
  //  approach (facultatif) : vitesse de chute des notes en secondes (1.7 par défaut ; plus petit = plus rapide)
  // Chaque morceau a son propre rythme et ses propres accords : le morceau 1 est le plus calme, le 3 le plus dense.
  songs: [
    { name: "Morceau 1", bpm: 100, level: "Facile" },
    { name: "Morceau 2", bpm: 120, level: "Normal" },
    { name: "Morceau 3", bpm: 140, level: "Difficile" }
  ],

  // ---- Secret : niveau caché ----
  secretPoints: 80000,   // points cumulés à atteindre (au-dessus du dernier skin)
  secretText: "Ouvre et referme : trois fois la terre, deux fois la soie. Une fois, endors-toi. Puis effleure-la.",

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
