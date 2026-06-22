import * as THREE from 'three';
import { DEG_TO_RAD, normalizeAngle } from './ephemeris.js';

export function altAzToVector3(alt, az, radius = 100) {
  const phi = Math.PI / 2 - alt;
  const theta = az;
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.sin(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.cos(theta)
  );
}

export function raDecToVector3(ra, dec, radius = 100) {
  const phi = Math.PI / 2 - dec;
  const theta = ra;
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

export function horizontalToEquatorial(alt, az, latitude, lst) {
  const sinLat = Math.sin(latitude * DEG_TO_RAD);
  const cosLat = Math.cos(latitude * DEG_TO_RAD);
  const sinAlt = Math.sin(alt);
  const cosAlt = Math.cos(alt);
  const sinAz = Math.sin(az);
  const cosAz = Math.cos(az);
  const sinDec = sinAlt * sinLat + cosAlt * cosLat * cosAz;
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const cosDec = Math.cos(dec);
  if (cosDec < 1e-10) {
    return { ra: lst, dec };
  }
  const cosHA = (sinAlt - sinDec * sinLat) / (cosDec * cosLat);
  const sinHA = -sinAz * cosAlt / cosDec;
  const ha = Math.atan2(sinHA, cosHA);
  const ra = normalizeAngle(lst - ha);
  return { ra, dec };
}

export function equatorialToHorizontal(ra, dec, latitude, lst) {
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
    return { alt, az: 0 };
  }
  const cosAz = (sinDec - sinAlt * sinLat) / (cosAlt * cosLat);
  const sinAz = -sinHA * cosDec / cosAlt;
  let az = Math.atan2(sinAz, cosAz);
  az = normalizeAngle(az);
  return { alt, az };
}

export function eclipticToEquatorial(lambda, beta, obliquity = 23.4393 * DEG_TO_RAD) {
  const sinBeta = Math.sin(beta);
  const cosBeta = Math.cos(beta);
  const sinLambda = Math.sin(lambda);
  const cosLambda = Math.cos(lambda);
  const sinEps = Math.sin(obliquity);
  const cosEps = Math.cos(obliquity);
  const sinDec = sinBeta * cosEps + cosBeta * sinEps * sinLambda;
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const cosDec = Math.cos(dec);
  const cosRa = (cosBeta * cosLambda) / cosDec;
  const sinRa = (cosBeta * sinLambda * cosEps - sinBeta * sinEps) / cosDec;
  const ra = normalizeAngle(Math.atan2(sinRa, cosRa));
  return { ra, dec };
}

export function equatorialToEcliptic(ra, dec, obliquity = 23.4393 * DEG_TO_RAD) {
  const sinDec = Math.sin(dec);
  const cosDec = Math.cos(dec);
  const sinRa = Math.sin(ra);
  const cosRa = Math.cos(ra);
  const sinEps = Math.sin(obliquity);
  const cosEps = Math.cos(obliquity);
  const sinBeta = sinDec * cosEps - cosDec * sinEps * sinRa;
  const beta = Math.asin(Math.max(-1, Math.min(1, sinBeta)));
  const cosBeta = Math.cos(beta);
  const cosLambda = (cosDec * cosRa) / cosBeta;
  const sinLambda = (sinDec * sinEps + cosDec * cosEps * sinRa) / cosBeta;
  const lambda = normalizeAngle(Math.atan2(sinLambda, cosLambda));
  return { lambda, beta };
}

export function applyPrecession(ra, dec, fromDate, toDate) {
  const T1 = (fromDate - 2451545.0) / 36525;
  const T2 = (toDate - 2451545.0) / 36525;
  const dT = T2 - T1;
  const zeta = (2306.2181 + 1.39656 * T1 - 0.000139 * T1 * T1) * dT
             + (0.30188 - 0.000344 * T1) * dT * dT
             + 0.017998 * dT * dT * dT;
  const z = (2306.2181 + 1.39656 * T1 - 0.000139 * T1 * T1) * dT
          + (1.09468 + 0.000066 * T1) * dT * dT
          + 0.018203 * dT * dT * dT;
  const theta = (2004.3109 - 0.85330 * T1 - 0.000217 * T1 * T1) * dT
              - (0.42665 + 0.000217 * T1) * dT * dT
              - 0.041833 * dT * dT * dT;
  const zetaRad = zeta / 3600 * DEG_TO_RAD;
  const zRad = z / 3600 * DEG_TO_RAD;
  const thetaRad = theta / 3600 * DEG_TO_RAD;
  const A = Math.cos(dec) * Math.cos(ra + zetaRad);
  const B = Math.cos(dec) * Math.sin(ra + zetaRad);
  const C = Math.sin(dec);
  const Aprime = A * Math.cos(thetaRad) - C * Math.sin(thetaRad);
  const Bprime = B;
  const Cprime = A * Math.sin(thetaRad) + C * Math.cos(thetaRad);
  const newRa = normalizeAngle(Math.atan2(Bprime, Aprime) + zRad);
  const newDec = Math.asin(Cprime);
  return { ra: newRa, dec: newDec };
}

export function applyProperMotion(ra, dec, pmRa, pmDec, parallax, radialVelocity, fromDate, toDate) {
  const T = (toDate - fromDate) / 365.25;
  const masToRad = DEG_TO_RAD / 3600000;
  const deltaRa = (pmRa / Math.cos(dec)) * masToRad * T;
  const deltaDec = pmDec * masToRad * T;
  return {
    ra: normalizeAngle(ra + deltaRa),
    dec: dec + deltaDec
  };
}

export function getCompassDirection(az) {
  const degrees = az / DEG_TO_RAD;
  const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}

export function formatTime(degrees) {
  const hours = degrees / 15;
  const h = Math.floor(hours);
  const minutes = (hours - h) * 60;
  const m = Math.floor(minutes);
  const s = (minutes - m) * 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}

export function formatDegrees(degrees, withSign = false) {
  const sign = degrees < 0 ? '-' : '+';
  const abs = Math.abs(degrees);
  const d = Math.floor(abs);
  const minutes = (abs - d) * 60;
  const m = Math.floor(minutes);
  const s = (minutes - m) * 60;
  return `${withSign ? sign : ''}${d.toString().padStart(2, '0')}°${m.toString().padStart(2, '0')}'${s.toFixed(1).padStart(4, '0')}"`;
}

export function createRotationMatrix(az, alt) {
  const matrix = new THREE.Matrix4();
  matrix.makeRotationY(-az);
  const altMatrix = new THREE.Matrix4();
  altMatrix.makeRotationX(alt);
  matrix.multiply(altMatrix);
  return matrix;
}

export function getSunEclipticLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  const L = normalizeAngle((280.46646 + 36000.76983 * T + 0.0003032 * T * T) * DEG_TO_RAD);
  const M = normalizeAngle((357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG_TO_RAD);
  const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) * DEG_TO_RAD
          + (0.019993 - 0.000101 * T) * Math.sin(2 * M) * DEG_TO_RAD
          + 0.000289 * Math.sin(3 * M) * DEG_TO_RAD;
  const trueLongitude = L + C;
  return trueLongitude;
}
