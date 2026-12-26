/* moeilijkheid per soort; 60 vaste puzzels: 15 per niveau (vk: de plaatjes uit pics.js) */
const CIJFER = {
  names: ['Makkelijk', 'Normaal', 'Moeilijk', 'Expert'], per: 15,
  si: [{ n: 3, extra: 1 }, { n: 4, extra: 2 }, { n: 5, extra: 2 }, { n: 6, extra: 0 }],
  gw: [{ n: 4, keep: .6 }, { n: 5, keep: .6 }, { n: 6, keep: .6 }, { n: 7, keep: .6 }],
  wo: [{ n: 4, clues: 16 }, { n: 5, clues: 17 }, { n: 5, clues: 11 }, { n: 6, clues: 16 }],
  vk: [{ n: 5 }, { n: 8 }, { n: 10 }, { n: 12 }],
};
