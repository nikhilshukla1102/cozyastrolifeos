import { computeDivisionalSign } from './divisional';
import { signedDelta } from './timeAndAyanamsa';
import type { ChartStyle, DivisionalChart, PlanetId, PlanetPosition } from './types';

export type Point = [number, number];
export type ChartBody = { id: PlanetId; sign: number; house: number; retrograde: boolean; longitude: number; transit: boolean };
export interface Aspect { source: ChartBody; targetHouse: number; target?: ChartBody; label: string }

export function chartBodies(chart: DivisionalChart, natal: PlanetPosition[], transits: PlanetPosition[]): ChartBody[] {
  return [natal, transits].flatMap((planets, layer) => planets.flatMap(p => {
    if (['Uranus','Neptune','Pluto'].includes(p.id)) return [];
    const sign = layer ? computeDivisionalSign(p.siderealLongitude, chart.code) :
      chart.placements.find(v => v.id === p.id)!.signIndex;
    return [{
      id: p.id, sign, house: (sign - chart.ascendantSignIndex + 12) % 12 + 1,
      longitude: p.siderealLongitude, retrograde: p.isRetrograde, transit: layer === 1,
    }];
  }));
}

export function aspectHouses(id:PlanetId){
  return id==='Mars'?[4,7,8]:id==='Jupiter'?[5,7,9]:id==='Saturn'?[3,7,10]:[7];
}

export function chartAspects(bodies: ChartBody[], western: boolean): Aspect[] {
  const natal = bodies.filter(b => !b.transit);
  const aspects: Aspect[] = [];
  if (western) {
    const angles: [number, string, number][] = [[0,'Conjunction',8],[60,'Sextile',6],[90,'Square',8],[120,'Trine',8],[180,'Opposition',8]];
    natal.forEach((source, i) => {
      for (const target of natal.slice(i + 1)) {
        const distance = Math.abs(signedDelta(source.longitude, target.longitude));
        const match = angles.find(([angle,,orb]) => Math.abs(distance - angle) <= orb);
        if (match) aspects.push({
          source, target, targetHouse: target.house,
          label: `${match[1]} · ${Math.abs(match[0] - distance).toFixed(1)}° orb`,
        });
      }
    });
  } else {
    for (const source of natal) {
      // Full graha drishti, counting the source house as one. Nodes use the
      // opposition-only convention. Empty receiving houses are included.
      const offsets = aspectHouses(source.id);
      for (const n of offsets) {
        aspects.push({ source, targetHouse: (source.house + n - 2) % 12 + 1, label: n === 3 ? '3rd' : n + 'th' });
      }
    }
  }
  return aspects;
}

export function polar(deg: number, radius: number): Point {
  const a = (deg - 180) * Math.PI / 180;
  return [200 + radius * Math.cos(a), 200 + radius * Math.sin(a)];
}

function box(x: number, y: number, side: number): Point[] {
  return [[x,y],[x+side,y],[x+side,y+side],[x,y+side]];
}

// The same polygon drives the visible border and the label packing area.
export function housePolygon(style: ChartStyle, house: number, sign: number): Point[] {
  if (style === 'western') {
    return [polar(sign*30,62), polar(sign*30,191), polar(sign*30+15,191),
      polar(sign*30+30,191), polar(sign*30+30,62)];
  }
  if (style === 'south') {
    const [col,row] = [[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]][sign];
    return box(8+96*col, 8+96*row, 96);
  }
  // Generate each quadrant by rotating the top sector and two corner triangles.
  const index = style === 'north' ? house-1 : sign;
  const base: Point[][] = style === 'north' ? [
    [[200,8],[296,104],[200,200],[104,104]],
    [[8,8],[200,8],[104,104]], [[8,8],[104,104],[8,200]],
  ] : [box(136,8,128), [[8,8],[136,8],[136,136]], [[8,8],[136,136],[8,136]]];
  return base[index%3].map(([x,y]) => {
    for (let i=0; i<Math.floor(index/3); i++) [x,y] = [y,400-x];
    return [x,y];
  });
}

function span(poly: Point[], y: number) {
  const xs: number[] = [];
  poly.forEach(([x0,y0],i) => {
    const [x1,y1] = poly[(i+1)%poly.length];
    if (y0 !== y1 && y >= Math.min(y0,y1) && y <= Math.max(y0,y1)) xs.push(x0+(y-y0)*(x1-x0)/(y1-y0));
  });
  return [Math.min(...xs), Math.max(...xs)];
}

export function packHouse(poly: Point[], count: number) {
  const ys = poly.map(p => p[1]);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const cy = ys.reduce((a,b) => a+b,0) / ys.length;
  // Intersect the top and bottom edges of each row. Convexity guarantees
  // every corner of a badge is inside the house, even in triangular cells.
  for (let height=20; height>=3; height--) {
    const width = height*1.5;
    const rows = [];
    for (let y = top+height/2+2; y <= bottom-height/2-2; y+=height+2) {
      const a = span(poly,y-height/2-1), b = span(poly,y+height/2+1);
      const left = Math.max(a[0],b[0])+2, right = Math.min(a[1],b[1])-2;
      const capacity = Math.floor((right-left+2)/(width+2));
      if (capacity > 0) rows.push({y,x:(left+right)/2,capacity,space:right-left});
    }
    const label = rows.filter(r => r.space >= height*2.45)
      .sort((a,b) => Math.abs(a.y-(cy-0.7*height))-Math.abs(b.y-(cy-0.7*height)))[0];
    if (!label) continue;
    const slots: Point[] = [];
    const ordered = rows.filter(r => r !== label).sort((a,b) => Math.abs(a.y-(label.y+height))-Math.abs(b.y-(label.y+height)));
    for (const r of ordered) {
      const n = Math.min(r.capacity, count-slots.length);
      for (let i=0; i<n; i++) slots.push([r.x+(i-(n-1)/2)*(width+2),r.y]);
    }
    if (slots.length === count) return { label: [label.x,label.y] as Point, slots, width, height };
  }
  throw new Error('Could not lay out house');
}
