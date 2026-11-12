export const typefaces = [
  { id: 'default', name: 'Current reading type', family: 'Libre Caslon Text', note: 'Libre Caslon Text. The original, readable default.' },
  { id: 'unifraktur', name: '01 / UnifrakturMaguntia', family: 'UnifrakturMaguntia', note: 'An open blackletter companion to the first specimen.' },
  { id: 'rye', name: '02 / Rye', family: 'Rye', note: 'A decorative slab serif, paired with the Nut Brown reference.' },
  { id: 'grenze', name: '03 / Grenze Gotisch', family: 'Grenze Gotisch', note: 'A contemporary Gothic face for the third specimen.' },
  { id: 'pirata', name: '04 / Pirata One', family: 'Pirata One', note: 'A narrow, upright display face for the fourth specimen.' },
  { id: 'metal', name: '05 / Metal Mania', family: 'Metal Mania', note: 'An angular display alternative to the Erebus specimen.' },
  { id: 'amarante', name: '06 / Amarante', family: 'Amarante', note: 'A rounded ornamental alternative to Kitcat.' },
  { id: 'germania', name: '07 / Germania One', family: 'Germania One', note: 'A broad Gothic alternative to Roundhead.' },
  { id: 'almendra', name: '08 / Almendra', family: 'Almendra', note: 'A calligraphic serif alternative to Longfellow.' },
] as const;

export const preferenceDefaults = {
  typeface: 'default', readable: false, pencil: 'HB', pressure: 'normal',
  underlines: false, turns: true, printing: true, effects: true,
};
export type Appearance = typeof preferenceDefaults;
export const appearanceKey = 'portfolio-newspaper-appearance-v1';

export function validateAppearance(raw: Partial<Appearance> = {}): Appearance {
  const next = { ...preferenceDefaults };
  if (typefaces.some(face => face.id === raw.typeface)) next.typeface = raw.typeface!;
  if (['2H', 'HB', '2B', '4B'].includes(raw.pencil ?? '')) next.pencil = raw.pencil!;
  if (['light', 'normal', 'firm'].includes(raw.pressure ?? '')) next.pressure = raw.pressure!;
  for (const key of ['readable', 'underlines', 'turns', 'printing', 'effects'] as const) {
    if (typeof raw[key] === 'boolean') next[key] = raw[key];
  }
  return next;
}
