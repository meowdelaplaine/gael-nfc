/* =====================================================
   HERO GAME - CONFIGURATION
   Fichier personnalisable
   ===================================================== */

window.CONFIG = {

  /* =====================================
     PERSONNALISATION
     ===================================== */

  friendName: "Gaël",


  /* =====================================
     SKINS
     ===================================== */

  // Points cumulés nécessaires pour débloquer
  // les différents skins.

  skinThresholds: [
    0,      // Classique
    3000,   // Vert Néon
    12000,  // Shuriken
    25000,  // Dragon Blade
    50000   // Légende Dorée
  ],


  /* =====================================
     LES TROIS MORCEAUX
     ===================================== */

  // name : titre affiché dans le jeu
  // bpm : vitesse de la musique
  // level : difficulté affichée
  // approach : temps de chute des notes
  //
  // Plus approach est petit,
  // plus les notes descendent rapidement.
  //
  // Les sons sont générés automatiquement.

  songs: [

    {
      name: "Morceau 1",
      bpm: 100,
      level: "Facile",
      approach: 1.7
    },

    {
      name: "Morceau 2",
      bpm: 120,
      level: "Normal",
      approach: 1.6
    },

    {
      name: "Morceau 3",
      bpm: 140,
      level: "Difficile",
      approach: 1.5
    }

  ],


  /* =====================================
     SECRET
     ===================================== */

  // Nombre de points cumulés nécessaires
  // pour découvrir le message secret.

  secretPoints: 80000,

  secretText:
    "Ouvre et referme : trois fois la terre, " +
    "deux fois la soie. Une fois, endors-toi. " +
    "Puis effleure-la.",


  /* =====================================
     NOËL
     ===================================== */

  // Date d'ouverture du cadeau.

  noelUnlock: "2026-12-25T00:00:00",

  noelTitle: "Joyeux Noël 🎄",

  noelMessage:
    "Écris ici ton message personnel pour Noël. " +
    "Tu peux mettre plusieurs phrases !",

  noelGift:
    "🎁 Ton cadeau : décris ton cadeau ici.",


  /* =====================================
     ARCHIVES
     ===================================== */

  // Ajoute ici les anciens cadeaux
  // ou souvenirs à conserver.

  archive: [

    {
      title: "Premier cadeau",

      date: "2026",

      desc:
        "Remplace ce texte par un souvenir " +
        "ou un lien vers un ancien mini-site.",

      url: ""
    }

  ]

};
