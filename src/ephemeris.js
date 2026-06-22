const PI = Math.PI;
const TWO_PI = PI * 2;
const DEG_TO_RAD = PI / 180;
const RAD_TO_DEG = 180 / PI;

export const STAR_DATA = [
  { id: 'sirius', name: '天狼星', ra: 6.7525, dec: -16.7161, mag: -1.46, spectral: 'A1V' },
  { id: 'canopus', name: '老人星', ra: 6.3992, dec: -52.6957, mag: -0.72, spectral: 'F0Ib' },
  { id: 'rigil', name: '南门二', ra: 14.0637, dec: -60.8339, mag: -0.27, spectral: 'G2V' },
  { id: 'arcturus', name: '大角星', ra: 14.2610, dec: 19.1824, mag: -0.04, spectral: 'K1.5III' },
  { id: 'vega', name: '织女星', ra: 18.6156, dec: 38.7837, mag: 0.03, spectral: 'A0V' },
  { id: 'capella', name: '五车二', ra: 5.2782, dec: 45.9980, mag: 0.08, spectral: 'G8III' },
  { id: 'rigel', name: '参宿七', ra: 5.2423, dec: -8.2016, mag: 0.13, spectral: 'B8Ia' },
  { id: 'procyon', name: '南河三', ra: 7.6550, dec: 5.2250, mag: 0.34, spectral: 'F5IV-V' },
  { id: 'betelgeuse', name: '参宿四', ra: 5.9195, dec: 7.4071, mag: 0.42, spectral: 'M2Iab' },
  { id: 'achernar', name: '水委一', ra: 1.6286, dec: -57.2367, mag: 0.46, spectral: 'B3V' },
  { id: 'hadar', name: '马腹一', ra: 14.0637, dec: -59.6889, mag: 0.61, spectral: 'B1III' },
  { id: 'altair', name: '牵牛星', ra: 19.8464, dec: 8.8683, mag: 0.77, spectral: 'A7V' },
  { id: 'acrux', name: '十字架二', ra: 12.4433, dec: -63.0991, mag: 0.81, spectral: 'B0.5IV' },
  { id: 'aldebaran', name: '毕宿五', ra: 4.5987, dec: 16.5093, mag: 0.87, spectral: 'K5III' },
  { id: 'antares', name: '心宿二', ra: 16.4901, dec: -26.4319, mag: 0.96, spectral: 'M1.5Iab' },
  { id: 'spica', name: '角宿一', ra: 13.4199, dec: -11.1613, mag: 0.97, spectral: 'B1V' },
  { id: 'pollux', name: '北河三', ra: 7.7553, dec: 28.0262, mag: 1.14, spectral: 'K0III' },
  { id: 'fomalhaut', name: '北落师门', ra: 22.9607, dec: -29.6222, mag: 1.16, spectral: 'A3V' },
  { id: 'deneb', name: '天津四', ra: 20.6907, dec: 45.2803, mag: 1.25, spectral: 'A2Ia' },
  { id: 'regulus', name: '轩辕十四', ra: 10.1499, dec: 11.9672, mag: 1.35, spectral: 'B7V' },
  { id: 'castor', name: '北河二', ra: 7.5766, dec: 31.8883, mag: 1.58, spectral: 'A1V' },
  { id: 'bellatrix', name: '参宿五', ra: 5.4096, dec: 6.3497, mag: 1.64, spectral: 'B2III' },
  { id: 'polaris', name: '北极星', ra: 2.5302, dec: 89.2641, mag: 1.98, spectral: 'F7Ib' },
  { id: 'mirfak', name: '天船三', ra: 3.4560, dec: 49.8612, mag: 1.79, spectral: 'F5Ib' },
  { id: 'algol', name: '大陵五', ra: 3.1375, dec: 40.9557, mag: 2.12, spectral: 'B8V' },
  { id: 'elephant', name: '天枢', ra: 11.0622, dec: 61.7511, mag: 1.79, spectral: 'K0III' },
  { id: 'dubhe', name: '天璇', ra: 11.0307, dec: 56.3824, mag: 2.37, spectral: 'A0V' },
  { id: 'phecda', name: '天玑', ra: 11.8958, dec: 53.6948, mag: 2.44, spectral: 'A0V' },
  { id: 'megrez', name: '天权', ra: 12.2567, dec: 57.0326, mag: 3.31, spectral: 'A3V' },
  { id: 'alioth', name: '玉衡', ra: 12.9005, dec: 55.9595, mag: 1.77, spectral: 'A0p' },
  { id: 'mizar', name: '开阳', ra: 13.3987, dec: 54.9254, mag: 2.23, spectral: 'A2V' },
  { id: 'alkaid', name: '瑶光', ra: 13.7924, dec: 49.3132, mag: 1.86, spectral: 'B3V' },
];

export const CONSTELLATION_DATA = [
  { id: 'ursa_major', name: '大熊座', stars: ['elephant', 'dubhe', 'phecda', 'megrez', 'alioth', 'mizar', 'alkaid'], lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[3,0]] },
  { id: 'orion', name: '猎户座', stars: ['betelgeuse', 'bellatrix', 'rigel', 'aldebaran'], lines: [[0,1],[1,2],[2,3],[3,0]] },
];

export const PLANET_DATA = {
  sun: { name: '太阳', radius: 0.01, color: 0xffdd00 },
  moon: { name: '月球', radius: 0.008, color: 0xcccccc },
  mercury: { name: '水星', radius: 0.004, color: 0xaaaaaa },
  venus: { name: '金星', radius: 0.006, color: 0xffcc88 },
  mars: { name: '火星', radius: 0.005, color: 0xcc4444 },
  jupiter: { name: '木星', radius: 0.012, color: 0xddaa77 },
  saturn: { name: '土星', radius: 0.010, color: 0xddcc88 },
  uranus: { name: '天王星', radius: 0.007, color: 0x88dddd },
  neptune: { name: '海王星', radius: 0.007, color: 0x4466ff },
};

const ECLIPTIC_OBLIQUITY = 23.4393 * DEG_TO_RAD;

function normalizeAngle(angle) {
  while (angle < 0) angle += TWO_PI;
  while (angle >= TWO_PI) angle -= TWO_PI;
  return angle;
}

function julianDate(date) {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate() + date.getUTCHours() / 24 + date.getUTCMinutes() / 1440;
  let jy = y, jm = m;
  if (m <= 2) { jy--; jm += 12; }
  return Math.floor(365.25 * (jy + 4716)) + Math.floor(30.6001 * (jm + 1)) + d - 1524.5;
}

function siderealTime(date, longitude) {
  const JD = julianDate(date);
  const T = (JD - 2451545.0) / 36525;
  let GMST = 280.46061837 + 360.98564736629 * (JD - 2451545.0) + 0.0003032 * T * T;
  GMST = normalizeAngle(GMST * DEG_TO_RAD);
  return normalizeAngle(GMST + longitude * DEG_TO_RAD);
}

export function getStarPosition(star, date, longitude, latitude, precessionCorrection = 0) {
  const ra = star.ra * PI / 12 + precessionCorrection;
  const dec = star.dec * DEG_TO_RAD;
  const lst = siderealTime(date, longitude);
  const ha = normalizeAngle(lst - ra);
  const sinDec = Math.sin(dec);
  const cosDec = Math.cos(dec);
  const sinLat = Math.sin(latitude * DEG_TO_RAD);
  const cosLat = Math.cos(latitude * DEG_TO_RAD);
  const sinHA = Math.sin(ha);
  const cosHA = Math.cos(ha);
  const sinAlt = sinDec * sinLat + cosDec * cosLat * cosHA;
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const cosAlt = Math.cos(alt);
  if (cosAlt < 1e-10) {
    return { alt, az: 0, visible: sinAlt > 0 };
  }
  let az = Math.atan2(-sinHA, (cosDec * sinLat - sinDec * cosLat * cosHA) / cosAlt);
  az = normalizeAngle(az + PI);
  return { alt, az, visible: sinAlt > 0 };
}

function getPlanetOrbitalElements(planetId, T) {
  const elements = {
    mercury: { a: 0.387098, e: 0.205631, i: 7.0049, L: 252.2503 + 149472.6746 * T, p: 77.4577 + 573.5771 * T, N: 48.3308 + 446.3053 * T },
    venus: { a: 0.723330, e: 0.006772, i: 3.3947, L: 181.9791 + 58517.8154 * T, p: 131.5637 + 0.0047 * T, N: 76.6807 + 1006.3501 * T },
    mars: { a: 1.523662, e: 0.093412, i: 1.8506, L: 355.4333 + 19140.2993 * T, p: 336.0602 + 159.8154 * T, N: 49.5580 + 1020.1915 * T },
    jupiter: { a: 5.202600, e: 0.048912, i: 1.3053, L: 34.4044 + 3034.9057 * T, p: 15.5756 + 127.2487 * T, N: 100.4924 + 1217.1767 * T },
    saturn: { a: 9.554909, e: 0.056517, i: 2.4845, L: 49.9443 + 1222.4936 * T, p: 93.0571 + 167.5483 * T, N: 113.6655 + 1598.4229 * T },
    uranus: { a: 19.191264, e: 0.045746, i: 0.7699, L: 313.2322 + 428.4820 * T, p: 173.0052 + 112.4035 * T, N: 74.0169 + 1755.9900 * T },
    neptune: { a: 30.068963, e: 0.011286, i: 1.7692, L: -55.1201 + 218.4595 * T, p: 48.1237 + 122.2828 * T, N: 131.7842 + 1260.2112 * T },
  };
  return elements[planetId];
}

function solveKepler(M, e) {
  M = normalizeAngle(M);
  let E = M;
  for (let i = 0; i < 10; i++) {
    E = M + e * Math.sin(E);
  }
  return E;
}

export function getPlanetPosition(planetId, date) {
  if (planetId === 'sun') {
    const T = (julianDate(date) - 2451545.0) / 36525;
    const L = normalizeAngle((280.4665 + 36000.7698 * T) * DEG_TO_RAD);
    const g = normalizeAngle((357.5291 + 35999.0503 * T) * DEG_TO_RAD);
    const lambda = L + 1.9148 * Math.sin(g) * DEG_TO_RAD + 0.0200 * Math.sin(2 * g) * DEG_TO_RAD;
    const beta = 0;
    return { ra: lambda, dec: Math.asin(Math.sin(beta) * Math.cos(ECLIPTIC_OBLIQUITY) + Math.cos(beta) * Math.sin(ECLIPTIC_OBLIQUITY) * Math.sin(lambda)), distance: 1.0 };
  }
  if (planetId === 'moon') {
    const T = (julianDate(date) - 2451545.0) / 36525;
    const L = normalizeAngle((218.3164 + 481267.8813 * T) * DEG_TO_RAD);
    const D = normalizeAngle((297.8502 + 445267.1115 * T) * DEG_TO_RAD);
    const M = normalizeAngle((134.9630 + 477198.8676 * T) * DEG_TO_RAD);
    const F = normalizeAngle((93.2721 + 483202.0175 * T) * DEG_TO_RAD);
    const deltaL = 6.2887 * Math.sin(M) + 1.2740 * Math.sin(2 * D - M) + 0.6583 * Math.sin(2 * D);
    const lambda = L + deltaL * DEG_TO_RAD;
    const beta = 5.1282 * Math.sin(F) * DEG_TO_RAD;
    return { ra: lambda, dec: Math.asin(Math.sin(beta) * Math.cos(ECLIPTIC_OBLIQUITY) + Math.cos(beta) * Math.sin(ECLIPTIC_OBLIQUITY) * Math.sin(lambda)), distance: 0.00257 };
  }
  const T = (julianDate(date) - 2451545.0) / 36525;
  const el = getPlanetOrbitalElements(planetId, T);
  const M = normalizeAngle((el.L - el.p) * DEG_TO_RAD);
  const E = solveKepler(M, el.e);
  const r = el.a * (1 - el.e * Math.cos(E));
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const x = r * (cosE - el.e);
  const y = r * Math.sqrt(1 - el.e * el.e) * sinE;
  const cosN = Math.cos(el.N * DEG_TO_RAD);
  const sinN = Math.sin(el.N * DEG_TO_RAD);
  const cosP = Math.cos(el.p * DEG_TO_RAD);
  const sinP = Math.sin(el.p * DEG_TO_RAD);
  const cosI = Math.cos(el.i * DEG_TO_RAD);
  const sinI = Math.sin(el.i * DEG_TO_RAD);
  const xecl = (cosN * cosP - sinN * sinP * cosI) * x + (-cosN * sinP - sinN * cosP * cosI) * y;
  const yecl = (sinN * cosP + cosN * sinP * cosI) * x + (-sinN * sinP + cosN * cosP * cosI) * y;
  const zecl = (sinP * sinI) * x + (cosP * sinI) * y;
  const lambda = Math.atan2(yecl, xecl);
  const beta = Math.atan2(zecl, Math.sqrt(xecl * xecl + yecl * yecl));
  const ra = Math.atan2(Math.sin(lambda) * Math.cos(ECLIPTIC_OBLIQUITY) - Math.tan(beta) * Math.sin(ECLIPTIC_OBLIQUITY), Math.cos(lambda));
  const dec = Math.asin(Math.sin(beta) * Math.cos(ECLIPTIC_OBLIQUITY) + Math.cos(beta) * Math.sin(ECLIPTIC_OBLIQUITY) * Math.sin(lambda));
  return { ra: normalizeAngle(ra), dec, distance: r };
}

export function getEclipticPoints() {
  const points = [];
  for (let i = 0; i <= 360; i += 5) {
    const lambda = i * DEG_TO_RAD;
    const beta = 0;
    const ra = Math.atan2(Math.sin(lambda) * Math.cos(ECLIPTIC_OBLIQUITY) - Math.tan(beta) * Math.sin(ECLIPTIC_OBLIQUITY), Math.cos(lambda));
    const dec = Math.asin(Math.sin(beta) * Math.cos(ECLIPTIC_OBLIQUITY) + Math.cos(beta) * Math.sin(ECLIPTIC_OBLIQUITY) * Math.sin(lambda));
    points.push({ ra: normalizeAngle(ra), dec });
  }
  return points;
}

export function getCelestialEquatorPoints() {
  const points = [];
  for (let i = 0; i <= 360; i += 5) {
    points.push({ ra: i * DEG_TO_RAD, dec: 0 });
  }
  return points;
}

export function checkEclipse(date) {
  const sunPos = getPlanetPosition('sun', date);
  const moonPos = getPlanetPosition('moon', date);
  const deltaRa = Math.abs(normalizeAngle(sunPos.ra - moonPos.ra));
  const deltaDec = Math.abs(sunPos.dec - moonPos.dec);
  const angularSeparation = Math.acos(Math.sin(sunPos.dec) * Math.sin(moonPos.dec) + Math.cos(sunPos.dec) * Math.cos(moonPos.dec) * Math.cos(deltaRa));
  const isSolarEclipse = angularSeparation < 0.02 && Math.abs(sunPos.distance - moonPos.distance * 389) < 0.02;
  const isLunarEclipse = angularSeparation > Math.PI - 0.02 && angularSeparation < Math.PI + 0.02;
  return {
    isSolarEclipse,
    isLunarEclipse,
    angularSeparation: angularSeparation * RAD_TO_DEG,
    sunRa: sunPos.ra * RAD_TO_DEG,
    sunDec: sunPos.dec * RAD_TO_DEG,
    moonRa: moonPos.ra * RAD_TO_DEG,
    moonDec: moonPos.dec * RAD_TO_DEG,
  };
}

export function getPrecessionCorrection(date) {
  const T = (julianDate(date) - 2451545.0) / 36525;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) / 3600 * DEG_TO_RAD;
  return zeta;
}

export { julianDate, siderealTime, normalizeAngle, DEG_TO_RAD, RAD_TO_DEG };
