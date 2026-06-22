import { STAR_DATA, PLANET_DATA, getStarPosition, getPlanetPosition, getPrecessionCorrection, julianDate } from './ephemeris.js';

class ObservationExporter {
  constructor(options = {}) {
    this.options = {
      longitude: 116.3975,
      latitude: 39.9087,
      date: new Date(),
      ...options
    };
  }

  generateObservationPlan(options = {}) {
    const config = { ...this.options, ...options };
    const { longitude, latitude } = config;
    const precession = getPrecessionCorrection(config.date);
    const observations = [];
    STAR_DATA.forEach(star => {
      const pos = getStarPosition(star, config.date, longitude, latitude, precession);
      if (pos.visible) {
        observations.push({
          type: 'star',
          id: star.id,
          name: star.name,
          ra_hours: star.ra,
          dec_deg: star.dec,
          altitude_deg: pos.alt * 180 / Math.PI,
          azimuth_deg: pos.az * 180 / Math.PI,
          magnitude: star.mag,
          spectral_type: star.spectral,
          julian_date: julianDate(config.date),
          local_datetime: this.formatDateTime(config.date),
          longitude,
          latitude
        });
      }
    });
    Object.keys(PLANET_DATA).forEach(planetId => {
      const planetData = PLANET_DATA[planetId];
      const pos = getPlanetPosition(planetId, config.date);
      const ra = pos.ra + precession;
      const horizontalPos = getStarPosition({ ra: ra * 12 / Math.PI, dec: pos.dec * 180 / Math.PI }, config.date, longitude, latitude, 0);
      if (horizontalPos.visible) {
        observations.push({
          type: 'planet',
          id: planetId,
          name: planetData.name,
          ra_hours: ra * 12 / Math.PI,
          dec_deg: pos.dec * 180 / Math.PI,
          altitude_deg: horizontalPos.alt * 180 / Math.PI,
          azimuth_deg: horizontalPos.az * 180 / Math.PI,
          magnitude: this.getPlanetMagnitude(planetId),
          spectral_type: '-',
          julian_date: julianDate(config.date),
          local_datetime: this.formatDateTime(config.date),
          longitude,
          latitude
        });
      }
    });
    return observations;
  }

  generateTimeSeriesPlan(startDate, endDate, intervalMinutes = 60, targetObjects = []) {
    const observations = [];
    const currentDate = new Date(startDate);
    const end = new Date(endDate);
    while (currentDate <= end) {
      const precession = getPrecessionCorrection(currentDate);
      targetObjects.forEach(obj => {
        let position;
        let data;
        if (obj.type === 'star') {
          const star = STAR_DATA.find(s => s.id === obj.id);
          if (star) {
            data = star;
            position = getStarPosition(star, currentDate, this.options.longitude, this.options.latitude, precession);
          }
        } else if (obj.type === 'planet') {
          const planetData = PLANET_DATA[obj.id];
          if (planetData) {
            data = planetData;
            const pos = getPlanetPosition(obj.id, currentDate);
            const ra = pos.ra + precession;
            position = getStarPosition({ ra: ra * 12 / Math.PI, dec: pos.dec * 180 / Math.PI }, currentDate, this.options.longitude, this.options.latitude, 0);
          }
        }
        if (data && position) {
          observations.push({
            type: obj.type,
            id: obj.id,
            name: data.name,
            julian_date: julianDate(currentDate),
            local_datetime: this.formatDateTime(currentDate),
            altitude_deg: position.alt * 180 / Math.PI,
            azimuth_deg: position.az * 180 / Math.PI,
            visible: position.visible ? 'Yes' : 'No',
            longitude: this.options.longitude,
            latitude: this.options.latitude
          });
        }
      });
      currentDate.setTime(currentDate.getTime() + intervalMinutes * 60 * 1000);
    }
    return observations;
  }

  generateRiseSetTable(objectId, objectType = 'star', date = new Date()) {
    const results = [];
    const searchDate = new Date(date);
    searchDate.setHours(0, 0, 0, 0);
    let lastAlt = null;
    let lastVisible = null;
    for (let i = 0; i < 24 * 60; i += 5) {
      const currentDate = new Date(searchDate.getTime() + i * 60 * 1000);
      const precession = getPrecessionCorrection(currentDate);
      let position;
      if (objectType === 'star') {
        const star = STAR_DATA.find(s => s.id === objectId);
        if (star) {
          position = getStarPosition(star, currentDate, this.options.longitude, this.options.latitude, precession);
        }
      } else if (objectType === 'planet') {
        const pos = getPlanetPosition(objectId, currentDate);
        const ra = pos.ra + precession;
        position = getStarPosition({ ra: ra * 12 / Math.PI, dec: pos.dec * 180 / Math.PI }, currentDate, this.options.longitude, this.options.latitude, 0);
      }
      if (position && lastAlt !== null) {
        if (lastAlt < 0 && position.alt >= 0) {
          results.push({
            event: 'Rise',
            datetime: this.formatDateTime(currentDate),
            julian_date: julianDate(currentDate),
            altitude_deg: position.alt * 180 / Math.PI,
            azimuth_deg: position.az * 180 / Math.PI
          });
        } else if (lastAlt >= 0 && position.alt < 0) {
          results.push({
            event: 'Set',
            datetime: this.formatDateTime(currentDate),
            julian_date: julianDate(currentDate),
            altitude_deg: position.alt * 180 / Math.PI,
            azimuth_deg: position.az * 180 / Math.PI
          });
        }
        if (lastVisible !== null && lastVisible && position.visible && lastAlt < 30 && position.alt >= 30) {
          results.push({
            event: 'Best Observation Start (>30°)',
            datetime: this.formatDateTime(currentDate),
            julian_date: julianDate(currentDate),
            altitude_deg: position.alt * 180 / Math.PI,
            azimuth_deg: position.az * 180 / Math.PI
          });
        } else if (lastVisible !== null && lastVisible && position.visible && lastAlt >= 30 && position.alt < 30) {
          results.push({
            event: 'Best Observation End',
            datetime: this.formatDateTime(currentDate),
            julian_date: julianDate(currentDate),
            altitude_deg: position.alt * 180 / Math.PI,
            azimuth_deg: position.az * 180 / Math.PI
          });
        }
      }
      if (position) {
        lastAlt = position.alt;
        lastVisible = position.visible;
      }
    }
    return results;
  }

  exportToCSV(observations, filename = 'observation_plan.csv') {
    if (observations.length === 0) {
      throw new Error('No observations to export');
    }
    const headers = Object.keys(observations[0]);
    const csvContent = [
      headers.join(','),
      ...observations.map(obs =>
        headers.map(header => {
          const value = obs[header];
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          if (typeof value === 'number') {
            return value.toFixed(6);
          }
          return value;
        }).join(',')
      )
    ].join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return csvContent;
  }

  exportCurrentView(filename = 'current_observations.csv') {
    const observations = this.generateObservationPlan();
    return this.exportToCSV(observations, filename);
  }

  exportNightPlan(targetObjects, filename = 'night_observation_plan.csv') {
    const tonight = new Date();
    tonight.setHours(18, 0, 0, 0);
    const tomorrowMorning = new Date(tonight);
    tomorrowMorning.setHours(6, 0, 0, 0);
    if (tonight > new Date()) {
      tonight.setDate(tonight.getDate() - 1);
      tomorrowMorning.setDate(tomorrowMorning.getDate() - 1);
    }
    const observations = this.generateTimeSeriesPlan(tonight, tomorrowMorning, 30, targetObjects);
    return this.exportToCSV(observations, filename);
  }

  exportCustomPlan(startDate, endDate, intervalMinutes, targetObjects, filename = 'custom_observation_plan.csv') {
    const observations = this.generateTimeSeriesPlan(startDate, endDate, intervalMinutes, targetObjects);
    return this.exportToCSV(observations, filename);
  }

  exportRiseSetTable(objectId, objectType, date, filename = null) {
    const results = this.generateRiseSetTable(objectId, objectType, date);
    const objectName = objectType === 'star'
      ? STAR_DATA.find(s => s.id === objectId)?.name || objectId
      : PLANET_DATA[objectId]?.name || objectId;
    return this.exportToCSV(results, filename || `${objectName}_riseset_${this.formatDate(date)}.csv`);
  }

  generateObservationReport() {
    const config = this.options;
    const precession = getPrecessionCorrection(config.date);
    const observations = this.generateObservationPlan();
    const visibleStars = observations.filter(o => o.type === 'star');
    const visiblePlanets = observations.filter(o => o.type === 'planet');
    const bestTargets = observations
      .filter(o => o.altitude_deg > 30)
      .sort((a, b) => a.magnitude - b.magnitude)
      .slice(0, 10);
    return {
      observerLocation: { longitude: config.longitude, latitude: config.latitude },
      observationTime: this.formatDateTime(config.date),
      julianDate: julianDate(config.date),
      precessionCorrection: precession * 180 / Math.PI * 3600,
      summary: {
        totalVisibleObjects: observations.length,
        visibleStars: visibleStars.length,
        visiblePlanets: visiblePlanets.length
      },
      bestTargets,
      planets: visiblePlanets,
      allObservations: observations
    };
  }

  getPlanetMagnitude(planetId) {
    const magnitudes = {
      sun: -26.74, moon: -12.74, mercury: 0.23, venus: -4.14,
      mars: -2.91, jupiter: -2.94, saturn: -0.55, uranus: 5.68, neptune: 7.78
    };
    return magnitudes[planetId] || 0;
  }

  formatDateTime(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  setLocation(longitude, latitude) {
    this.options.longitude = longitude;
    this.options.latitude = latitude;
  }

  setDate(date) {
    this.options.date = new Date(date);
  }
}

export default ObservationExporter;
