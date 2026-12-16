/* =====================================================
   HERO GAME - CONFIGURATION
   ===================================================== */

window.CONFIG = {

  friendName: "Gaël",

  // Seuils des cinq skins permanents
  skinThresholds: [
    0,
    15000,
    45000,
    100000,
    200000
  ],

  // Défi spécial Noël
  christmas: {
    enabled: true,

    // Score à obtenir pendant UNE seule partie
    requiredScore: 10000,

    // Date limite incluse, heure locale
    deadline: "2026-12-31T23:59:59",

    name: "Christmas Hero",

    description:
      "Atteins 10 000 points sur n'importe quel morceau avant le 31 décembre 2026 !"
  },

  // Morceaux
  // length = durée maximale de la partie en secondes (0 = chanson entière)
  songs: [
    {
      name: "Morceau 1",
      bpm: 90,
      level: "Facile",
      approach: 1.7,
      file: "Music/song1.mp3",
      offset: 0,
      length: 90
    },
    {
      name: "Morceau 2",
      bpm: 118,
      level: "Normal",
      approach: 1.6,
      file: "Music/song2.mp3",
      offset: 0,
      length: 90
    },
    {
      name: "Morceau 3",
      bpm: 126,
      level: "Difficile",
      approach: 1.5,
      file: "Music/song3.mp3",
      offset: 0,
      length: 90
    }
  ],

  // Secret
  secretPoints: 300000,

  secretText:
    "Ouvre et referme : Trois fois la terre, " +
    "Deux fois la soie. Une fois, endors-toi. " +
    "Puis effleure-la.",

  // Noël
  noelUnlock: "2026-12-25T00:00:00",

  noelTitle: "Joyeux Noël 🎄",

  noelMessage:
    "J'espère que tu as pu lire ma lettre hihi.",

  noelGift:
    "🎁 Ton cadeau : ce tag NFC! Tu peux changer le lien si besoin!",

  // Archives
  archive: [
    {
      title: "Premier cadeau",
      date: "2026",
      desc: "Un souvenir à conserver.",
      url: ""
    }
  ]

};
