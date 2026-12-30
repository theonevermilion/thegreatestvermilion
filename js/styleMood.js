import { seededIndex } from './utils.js';
const MOODS = [
  { name: 'Quiet Confidence', palette: ['#171719','#d2c6b7','#8e252e','#6f6a65'], outfit: 'Black overshirt, off-white tee, straight dark trousers.', combinations: ['Dark outerwear + light inner layer', 'Straight trousers + simple tee'], accessories: 'Simple watch and a clean belt.', shoes: 'Minimal leather sneakers.', hair: 'A tidy, low-maintenance shape that works with your natural texture.', grooming: 'Keep hair tidy, nails clean, and skincare simple.', fragrance: 'Fresh woody or clean musk family.', tip: 'Use one strong colour and keep the rest neutral.' },
  { name: 'Modern Utility', palette: ['#252a27','#a69b80','#dedbd1','#6b2029'], outfit: 'Olive outer layer, white tee, relaxed black pants.', combinations: ['Olive + black + white', 'Utility jacket + straight jeans'], accessories: 'Canvas bag and understated metal detail.', shoes: 'Neutral trainers or simple boots.', hair: 'Neat sides with a natural finish.', grooming: 'Maintain a clean silhouette and fresh basics.', fragrance: 'Green, aromatic, or light woody family.', tip: 'Balance relaxed pieces with one structured item.' },
  { name: 'Soft Structure', palette: ['#26242a','#b4a08e','#e5dfd5','#7f2730'], outfit: 'Textured knit, tailored trousers, light jacket.', combinations: ['Charcoal + stone + warm beige', 'Knitwear + tailored bottoms'], accessories: 'Compact watch and minimal ring.', shoes: 'Low-profile sneakers or loafers.', hair: 'Choose a simple shape that is easy to maintain.', grooming: 'Keep grooming routines consistent, not complicated.', fragrance: 'Soft amber or subtle clean scent family.', tip: 'Mix texture rather than adding more colours.' }
];
export function generateMonthlyStyleMood(monthKey = '2027-01') {
  const mood = MOODS[seededIndex(`style-${monthKey}`, MOODS.length)];
  return { ...mood, month: monthKey, source: 'Curated style library · not live trend data' };
}
