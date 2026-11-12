import foldsPaper from '../assets/paper-materials/soft-folds-paper.webp?url';
import foldsNight from '../assets/paper-materials/soft-folds-night.webp?url';
import newsPaper from '../assets/paper-materials/newsprint-paper.webp?url';
import newsNight from '../assets/paper-materials/newsprint-night.webp?url';
import texturePaper from '../assets/paper-materials/textured-paper-paper.webp?url';
import textureNight from '../assets/paper-materials/textured-paper-night.webp?url';

export const paperMaterials = [
  { id: 'soft-folds', label: 'Soft Folds', paper: foldsPaper, night: foldsNight, fold: [1275, 1295] },
  { id: 'newsprint', label: 'Newsprint', paper: newsPaper, night: newsNight, fold: [1252, 1276] },
  { id: 'textured-paper', label: 'Textured Paper', paper: texturePaper, night: textureNight, fold: [1275, 1295] },
] as const;

export type PaperMaterial = typeof paperMaterials[number]['id'];
