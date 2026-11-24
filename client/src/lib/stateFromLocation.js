// "Use my location" for the profile's state (Nov 24). The browser asks the user first; the position
// is matched to the nearest of ~120 Malaysian towns right here in the browser and is never sent to
// FinSight's server or any map service. Only the state the user then saves is stored. Near a state
// border the nearest town can be in the neighbouring state, so the result is a suggestion to check.

// [state key, lat, lon], district and major towns of every state and federal territory
const TOWNS = [
  ['perlis', 6.44, 100.2], ['perlis', 6.43, 100.27], ['perlis', 6.68, 100.19],
  ['kedah', 6.12, 100.37], ['kedah', 5.65, 100.49], ['kedah', 5.37, 100.56], ['kedah', 6.35, 99.8], ['kedah', 5.68, 100.92],
  ['kedah', 6.0, 100.4], ['kedah', 5.8, 100.6], ['kedah', 6.33, 100.53], ['kedah', 5.53, 100.71],
  ['pulau_pinang', 5.41, 100.33], ['pulau_pinang', 5.4, 100.36], ['pulau_pinang', 5.36, 100.46], ['pulau_pinang', 5.3, 100.27],
  ['pulau_pinang', 5.23, 100.49], ['pulau_pinang', 5.5, 100.43],
  ['perak', 4.6, 101.08], ['perak', 4.85, 100.74], ['perak', 4.02, 101.02], ['perak', 4.22, 100.7], ['perak', 4.77, 100.94],
  ['perak', 5.43, 101.13], ['perak', 3.68, 101.52], ['perak', 5.01, 100.54], ['perak', 4.3, 101.16], ['perak', 4.06, 101.29],
  ['perak', 5.3, 100.8], ['perak', 3.84, 101.38], ['perak', 4.47, 101.0],
  ['selangor', 3.07, 101.52], ['selangor', 3.04, 101.45], ['selangor', 3.11, 101.61], ['selangor', 3.05, 101.58], ['selangor', 2.99, 101.79],
  ['selangor', 3.32, 101.58], ['selangor', 3.34, 101.25], ['selangor', 3.68, 100.99], ['selangor', 2.69, 101.75], ['selangor', 2.81, 101.5],
  ['selangor', 3.15, 101.76], ['selangor', 2.92, 101.65], ['selangor', 3.22, 101.53], ['selangor', 3.5, 101.4], ['selangor', 3.2, 101.85],
  ['selangor', 2.85, 101.63], ['selangor', 3.0, 101.39], ['selangor', 3.03, 101.69],
  ['kuala_lumpur', 3.14, 101.69], ['kuala_lumpur', 3.21, 101.64], ['kuala_lumpur', 3.19, 101.71], ['kuala_lumpur', 3.13, 101.67],
  ['kuala_lumpur', 3.06, 101.69], ['kuala_lumpur', 3.17, 101.66], ['kuala_lumpur', 3.1, 101.72],
  ['putrajaya', 2.93, 101.69], ['putrajaya', 2.95, 101.71],
  ['negeri_sembilan', 2.73, 101.94], ['negeri_sembilan', 2.52, 101.8], ['negeri_sembilan', 2.74, 102.25], ['negeri_sembilan', 2.47, 102.23],
  ['negeri_sembilan', 2.82, 101.8], ['negeri_sembilan', 2.95, 102.08], ['negeri_sembilan', 2.6, 102.1],
  ['melaka', 2.19, 102.25], ['melaka', 2.38, 102.21], ['melaka', 2.31, 102.43], ['melaka', 2.27, 102.08],
  ['johor', 1.46, 103.76], ['johor', 1.85, 102.93], ['johor', 2.04, 102.57], ['johor', 2.03, 103.32], ['johor', 2.51, 102.82],
  ['johor', 2.43, 103.84], ['johor', 1.49, 103.39], ['johor', 1.73, 103.9], ['johor', 1.66, 103.6], ['johor', 1.55, 103.64],
  ['johor', 2.26, 102.71], ['johor', 1.92, 103.18], ['johor', 2.1, 103.55], ['johor', 1.6, 104.2],
  ['pahang', 3.81, 103.33], ['pahang', 3.45, 102.42], ['pahang', 3.52, 101.91], ['pahang', 3.79, 101.86], ['pahang', 3.94, 102.36],
  ['pahang', 4.47, 101.38], ['pahang', 3.49, 103.39], ['pahang', 4.18, 102.05], ['pahang', 2.8, 103.49], ['pahang', 3.42, 101.79],
  ['pahang', 3.1, 102.7], ['pahang', 2.95, 102.55], ['pahang', 4.25, 103.4], ['pahang', 4.4, 102.4],
  ['terengganu', 5.33, 103.14], ['terengganu', 4.76, 103.42], ['terengganu', 4.23, 103.42], ['terengganu', 5.79, 102.57],
  ['terengganu', 5.21, 103.21], ['terengganu', 5.05, 102.95], ['terengganu', 5.55, 102.85], ['terengganu', 4.55, 103.2],
  ['kelantan', 6.13, 102.24], ['kelantan', 6.05, 102.14], ['kelantan', 5.8, 102.15], ['kelantan', 4.88, 101.97], ['kelantan', 5.53, 102.2],
  ['kelantan', 5.77, 102.22], ['kelantan', 5.75, 101.84], ['kelantan', 5.2, 101.9], ['kelantan', 6.0, 102.4],
  ['sabah', 5.98, 116.07], ['sabah', 5.84, 118.12], ['sabah', 4.24, 117.89], ['sabah', 5.03, 118.33], ['sabah', 5.34, 116.16],
  ['sabah', 6.88, 116.85], ['sabah', 4.48, 118.61], ['sabah', 5.35, 115.75], ['sabah', 5.95, 116.66], ['sabah', 4.75, 116.0],
  ['sabah', 5.5, 117.5], ['sabah', 4.95, 117.0], ['sabah', 6.4, 116.45], ['sabah', 5.0, 115.9],
  ['labuan', 5.28, 115.24], ['labuan', 5.32, 115.2],
  ['sarawak', 1.55, 110.34], ['sarawak', 2.29, 111.83], ['sarawak', 4.4, 113.99], ['sarawak', 3.17, 113.04], ['sarawak', 1.24, 111.46],
  ['sarawak', 4.75, 115.01], ['sarawak', 2.02, 112.93], ['sarawak', 2.13, 111.52], ['sarawak', 2.9, 112.09], ['sarawak', 4.85, 115.41],
  ['sarawak', 1.4, 110.9], ['sarawak', 1.1, 110.6], ['sarawak', 2.6, 113.5], ['sarawak', 3.6, 114.3], ['sarawak', 3.3, 115.2],
];

const toRad = (d) => (d * Math.PI) / 180;
function km(lat1, lon1, lat2, lon2) {
  const a = Math.sin(toRad(lat2 - lat1) / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

/** { state, distanceKm } for a position, or { state: null, reason } when it is not in Malaysia. */
export function stateFromPosition(lat, lon) {
  if (!(lat > 0.8 && lat < 7.6 && lon > 99.5 && lon < 119.5)) return { state: null, reason: 'outside' };
  // Singapore sits just south of Johor Bahru
  if (lat > 1.15 && lat < 1.445 && lon > 103.6 && lon < 104.1) return { state: null, reason: 'outside' };
  let best = null;
  for (const [state, tLat, tLon] of TOWNS) {
    const d = km(lat, lon, tLat, tLon);
    if (!best || d < best.distanceKm) best = { state, distanceKm: d };
  }
  return best.distanceKm > 120 ? { state: null, reason: 'far' } : { state: best.state, distanceKm: Math.round(best.distanceKm) };
}

/** Asks the browser for the position (the browser shows its own permission prompt). */
export function locateState() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({ state: null, reason: 'unsupported' });
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(stateFromPosition(pos.coords.latitude, pos.coords.longitude)),
      (err) => resolve({ state: null, reason: err.code === 1 ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }
    );
  });
}
