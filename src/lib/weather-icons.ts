export function weatherIcon(kind: string): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 40');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'forecast-icon');
  const add = (d: string) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); svg.append(p); };
  const sun = 'M24 4v4m0 22v4M9 19h4m22 0h4M13 8l3 3m16 16 3 3M13 30l3-3M32 11l3-3M31 19a7 7 0 1 1-14 0 7 7 0 1 1 14 0';
  const cloud = 'M12 27h24a7 7 0 0 0 0-14 10 10 0 0 0-19-2 8 8 0 1 0-5 16Z';
  if (kind === 'sun') add(sun);
  else if (kind === 'unknown') add('M18 12c0-8 15-8 15 0 0 5-8 5-8 10m0 7v1');
  else {
    if (kind === 'partly') add('M14 3v3M3 14h3M5 5l3 3M8 19a8 8 0 1 1 13-9');
    add(cloud);
    if (kind === 'rain') add('M15 31l-2 5m11-5-2 5m11-5-2 5');
    if (kind === 'storm') add('M25 24l-5 9h6l-5 6m15-9-2 5');
    if (kind === 'snow') add('M16 31v7m-3-5 6 3m0-3-6 3m19-5v7m-3-5 6 3m0-3-6 3');
    if (kind === 'fog') add('M8 32h30M13 37h20');
  }
  return svg;
}
