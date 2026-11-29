/* =========================================================
   items.js — The ready-made things a child can take to school.
   Every item has an Arabic name, an English name and an emoji.
   ========================================================= */

// The item catalogue (the list of ready-made items)
// grams = about how heavy it is, used for the bag-weight estimate
// (the bag itself and the books are counted from the timetable instead)
const CATALOGUE = [
  { id: 'bag',        ar: 'شنطة',          en: 'Bag',          icon: '🎒', grams: 0 },
  { id: 'pencilCase', ar: 'مقلمة',          en: 'Pencil case',  icon: '✏️', grams: 200 },
  { id: 'jacket',     ar: 'جاكيت',          en: 'Jacket',       icon: '🧥', grams: 450 },
  { id: 'glasses',    ar: 'نظارة',          en: 'Glasses',      icon: '👓', grams: 30 },
  { id: 'bottle',     ar: 'قارورة ماء',     en: 'Water bottle', icon: '🥤', grams: 600 },
  { id: 'lunchBox',   ar: 'صندوق الطعام',   en: 'Lunch box',    icon: '🍱', grams: 400 },
  { id: 'books',      ar: 'كتب',            en: 'Books',        icon: '📚', grams: 0 },
  { id: 'cap',        ar: 'قبعة',           en: 'Cap',          icon: '🧢', grams: 80 },
  { id: 'crayons',    ar: 'ألوان',          en: 'Crayons',      icon: '🖍️', grams: 150 },
  { id: 'watch',      ar: 'ساعة',           en: 'Watch',        icon: '⌚', grams: 40 },
  { id: 'umbrella',   ar: 'مظلة',           en: 'Umbrella',     icon: '☂️', grams: 300 },
  { id: 'ball',       ar: 'كرة',            en: 'Ball',         icon: '⚽', grams: 400 },
];

// Colours you can pick for a custom item.
// "key" is the name of the colour in i18n.js.
const COLOURS = [
  { value: '#e53935', key: 'colRed' },
  { value: '#1e88e5', key: 'colBlue' },
  { value: '#43a047', key: 'colGreen' },
  { value: '#fdd835', key: 'colYellow' },
  { value: '#8e24aa', key: 'colPurple' },
  { value: '#ec407a', key: 'colPink' },
  { value: '#fb8c00', key: 'colOrange' },
  { value: '#757575', key: 'colGrey' },
];

// Fun faces a child can pick as their avatar
const AVATARS = ['🦁', '🐼', '🦄', '🐸', '🐯', '🦊', '🐰', '🐨', '🐵', '🐙'];
