/* Ciel calculé pour n'importe quel instant et lieu (soleil, lune, couleurs) : utilisé par le salon, le compte à rebours et la bande-annonce. */
import { moon, sceneOf, skyColors, sunPos, weatherSky, type SceneId } from './astro';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export function skyProps(t: number, lat: number, lng: number, wx: SceneId = 'clear') {
  const sun = sunPos(t, lat, lng); const sc = sceneOf(wx, 1); const sky = weatherSky(skyColors(sun.elev), sc); const mo = moon(t);
  const hor = 52; const posX = (az: number) => 50 + clamp((az - 70) / 220, 0, 1) * 44; const posY = (el: number) => hor - (Math.max(-8, el) / 68) * (hor - 7);
  const mEl = -sun.elev * 0.9 + 6, mAz = (sun.az + 180) % 360; const gold = Math.max(0, 1 - Math.abs(sun.elev - 1.5) / 9);
  return { top: sky.top, mid: sky.mid, bottom: sky.bottom, night: sky.night, sunX: posX(sun.az), sunY: posY(sun.elev), sunOn: sun.elev > -7, moonX: posX(mAz), moonY: posY(mEl), moonOn: mEl > -6, moonAge: mo.age, cloud: sc.cloud, rain: sc.rain, snow: sc.snow, fog: sc.fog, storm: sc.storm, warm: gold, elev: sun.elev };
}
