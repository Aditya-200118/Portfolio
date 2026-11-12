import { paperMaterials, type PaperMaterial } from '../data/paper-materials';

export function selectedPaper(): PaperMaterial {
  const id = document.documentElement.dataset.paper;
  return paperMaterials.find((paper) => paper.id === id)?.id ?? 'soft-folds';
}

const decoded = new Map<string, Promise<boolean>>();
export function prepareMaterial(id: PaperMaterial, theme: 'paper' | 'night'): Promise<boolean> {
  const source = paperMaterials.find((paper) => paper.id === id)![theme];
  if (!decoded.has(source)) {
    const image = new Image();
    image.src = source;
    const ready = image.decode().then(() => true, () => {
      decoded.delete(source);
      return false;
    });
    decoded.set(source, ready);
  }
  return decoded.get(source)!;
}
