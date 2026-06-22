import CelestialRenderer from './renderer.js';
import TimeControl from './timeControl.js';
import ObservationExporter from './exporter.js';
import { getPrecessionCorrection, julianDate, checkEclipse, STAR_DATA, PLANET_DATA } from './ephemeris.js';
import './styles.css';

class Application {
  constructor() {
    this.longitude = 116.3975;
    this.latitude = 39.9087;
    this.currentDate = new Date();
    this.selectedObject = null;
    this.showPrecessionModal = false;
    this.init();
  }

  init() {
    this.createDOM();
    this.initRenderer();
    this.initTimeControl();
    this.initExporter();
    this.bindEvents();
    this.updateScene();
  }

  createDOM() {
    const app = document.getElementById('app');
    if (!app) {
      document.body.innerHTML = '<div id="app"></div>';
    }
    document.getElementById('app').innerHTML = `
      <div id="canvas-container">
        <div class="header">
          <h1>🌌 星空与天体位置可视化</h1>
          <p>WebGL Celestial Position Visualization</p>
        </div>
        <button class="info-btn" id="infoBtn" title="岁差模型说明">ℹ</button>
        <div id="objectInfo" class="object-info-panel" style="display: none;">
          <button class="close-btn" id="closeInfoBtn">×</button>
          <h3 id="infoTitle">天体信息</h3>
          <div id="infoContent"></div>
        </div>
        <div class="export-panel">
          <button class="export-btn" id="exportCurrentBtn">📊 导出当前观测</button>
          <button class="export-btn" id="exportNightBtn">🌙 导出今夜观测计划</button>
          <button class="export-btn" id="exportReportBtn">📋 生成观测报告</button>
        </div>
      </div>
      <div class="control-panel" id="controlPanel"></div>
      <div class="precession-modal" id="precessionModal" style="display: none;">
        <div class="precession-content">
          <button class="close-btn" id="closeModalBtn">×</button>
          <h2>🌍 岁差模型说明</h2>
          <h3>什么是岁差？</h3>
          <p>岁差是地球自转轴在空间中缓慢改变方向的现象，类似于一个旋转中的陀螺的轴会画出一个圆锥面。这种运动是由于太阳、月球和其他行星对地球赤道隆起部分的引力作用引起的。</p>
          
          <h3>岁差的主要影响</h3>
          <ul>
            <li><strong>春分点西移：</strong>春分点在黄道上每年向西移动约50.3角秒，周期约25,772年</li>
            <li><strong>北极星变迁：</strong>现在的北极星是小熊座α星（勾陈一），而公元前3000年是天龙座α星（右枢），公元14,000年将是天琴座α星（织女星）</li>
            <li><strong>黄道星座偏移：</strong>由于岁差，太阳在春分点所在的星座缓慢变化，这也是"黄道十二宫"与实际天文观测不一致的原因</li>
          </ul>

          <h3>本系统采用的简化岁差模型</h3>
          <p>本系统使用IAU 2000岁差模型的简化版本，核心参数包括：</p>
          <div class="formula">ζ = 2306.2181T + 0.30188T² + 0.017998T³ 角秒</div>
          <p>其中 T 为从J2000.0起算的儒略世纪数。</p>
          
          <h3>岁差校正公式</h3>
          <p>对于任意给定日期，我们计算相对于J2000.0历元的岁差改正量：</p>
          <div class="formula">Δα = ζ · cos(δ)<br>Δδ = ζ · sin(α) · sin(δ)</div>
          <p>其中 α 为赤经，δ 为赤纬。</p>

          <h3>岁差周期</h3>
          <p>完整的岁差周期约为25,772年，在这段时间内，地球的自转轴会在天球上画出一个半径约23.5°的圆，这个圆的中心是黄北极。</p>
          
          <h3>注意事项</h3>
          <ul>
            <li>本模型为简化版本，适用于一般科普和教学用途</li>
            <li>对于高精度天文观测（如深空摄影），需要使用更完整的IAU 2006/2000A岁差章动模型</li>
            <li>岁差与章动不同：章动是短周期的微小摆动，主周期约18.6年</li>
          </ul>
          
          <h3>当前岁差改正</h3>
          <div id="currentPrecessionInfo" class="formula"></div>
        </div>
      </div>
    `;
  }

  initRenderer() {
    const canvasContainer = document.getElementById('canvas-container');
    this.renderer = new CelestialRenderer(canvasContainer, {
      longitude: this.longitude,
      latitude: this.latitude,
      date: this.currentDate
    });
    this.renderer.onSelect((userData) => this.onObjectSelect(userData));
  }

  initTimeControl() {
    const controlPanel = document.getElementById('controlPanel');
    this.timeControl = new TimeControl(controlPanel, {
      longitude: this.longitude,
      latitude: this.latitude,
      date: this.currentDate,
      onUpdate: (date) => this.onDateUpdate(date),
      onLocationChange: (lon, lat) => this.onLocationChange(lon, lat),
      onLayerChange: (layer, visible) => this.onLayerChange(layer, visible),
      onStarScaleChange: (scale) => this.onStarScaleChange(scale)
    });
  }

  initExporter() {
    this.exporter = new ObservationExporter({
      longitude: this.longitude,
      latitude: this.latitude,
      date: this.currentDate
    });
  }

  bindEvents() {
    document.getElementById('closeInfoBtn').addEventListener('click', () => {
      this.hideObjectInfo();
    });
    document.getElementById('exportCurrentBtn').addEventListener('click', () => {
      this.exportCurrentObservations();
    });
    document.getElementById('exportNightBtn').addEventListener('click', () => {
      this.exportNightPlan();
    });
    document.getElementById('exportReportBtn').addEventListener('click', () => {
      this.generateAndShowReport();
    });
    document.getElementById('infoBtn').addEventListener('click', () => {
      this.showPrecessionModal = true;
      this.updatePrecessionInfo();
      document.getElementById('precessionModal').style.display = 'flex';
    });
    document.getElementById('closeModalBtn').addEventListener('click', () => {
      this.showPrecessionModal = false;
      document.getElementById('precessionModal').style.display = 'none';
    });
    document.getElementById('precessionModal').addEventListener('click', (e) => {
      if (e.target.id === 'precessionModal') {
        this.showPrecessionModal = false;
        document.getElementById('precessionModal').style.display = 'none';
      }
    });
  }

  onDateUpdate(date) {
    this.currentDate = new Date(date);
    this.exporter.setDate(this.currentDate);
    this.updateScene();
  }

  onLocationChange(lon, lat) {
    this.longitude = lon;
    this.latitude = lat;
    this.exporter.setLocation(lon, lat);
    this.updateScene();
  }

  onLayerChange(layer, visible) {
    this.renderer.setVisibility(layer, visible);
  }

  onStarScaleChange(scale) {
    this.renderer.update({ starScale: scale });
  }

  onObjectSelect(userData) {
    if (!userData) {
      this.hideObjectInfo();
      return;
    }
    this.selectedObject = userData;
    this.showObjectInfo(userData);
    this.exporter.setDate(this.currentDate);
  }

  showObjectInfo(userData) {
    const info = this.renderer.getObjectInfo(userData);
    if (!info) return;
    const panel = document.getElementById('objectInfo');
    const title = document.getElementById('infoTitle');
    const content = document.getElementById('infoContent');
    const typeLabel = info.type === 'star' ? '⭐ 恒星' : '🪐 行星';
    title.textContent = `${typeLabel}: ${info.name}`;
    let html = `
      <div class="info-row">
        <span class="label">方位角:</span>
        <span class="value">${info.azimuthStr}</span>
      </div>
      <div class="info-row">
        <span class="label">高度角:</span>
        <span class="value">${info.altitudeStr}</span>
      </div>
      <div class="info-row">
        <span class="label">方位:</span>
        <span class="value direction">${info.direction}</span>
      </div>
    `;
    if (info.magnitude !== undefined) {
      html += `
        <div class="info-row">
          <span class="label">视星等:</span>
          <span class="value magnitude">${info.magnitude.toFixed(2)}</span>
        </div>
      `;
    }
    if (info.spectral) {
      html += `
        <div class="info-row">
          <span class="label">光谱型:</span>
          <span class="value">${info.spectral}</span>
        </div>
      `;
    }
    html += `
      <div class="info-row">
        <span class="label">观测时间:</span>
        <span class="value">${this.formatDateTime(this.currentDate)}</span>
      </div>
      <div class="info-row">
        <span class="label">观测位置:</span>
        <span class="value">${this.longitude.toFixed(4)}°E, ${this.latitude.toFixed(4)}°N</span>
      </div>
    `;
    const exportBtn = document.createElement('div');
    exportBtn.innerHTML = `
      <button class="export-btn" style="width: 100%; margin-top: 12px;" id="exportRiseSetBtn">
        📈 导出${info.name}升降时间表
      </button>
    `;
    content.innerHTML = html;
    content.appendChild(exportBtn.firstElementChild);
    document.getElementById('exportRiseSetBtn').addEventListener('click', () => {
      const objectType = userData.type;
      const objectId = userData.id || userData.data.id;
      this.exporter.exportRiseSetTable(objectId, objectType, this.currentDate);
    });
    panel.style.display = 'block';
  }

  hideObjectInfo() {
    document.getElementById('objectInfo').style.display = 'none';
    this.selectedObject = null;
  }

  updateScene() {
    const eclipseInfo = this.renderer.update({
      longitude: this.longitude,
      latitude: this.latitude,
      date: this.currentDate
    });
    this.timeControl.updateEclipseStatus(eclipseInfo);
    if (this.showPrecessionModal) {
      this.updatePrecessionInfo();
    }
  }

  updatePrecessionInfo() {
    const precession = getPrecessionCorrection(this.currentDate);
    const jd = julianDate(this.currentDate);
    const T = (jd - 2451545.0) / 36525;
    const infoEl = document.getElementById('currentPrecessionInfo');
    infoEl.innerHTML = `
      当前儒略日: JD ${jd.toFixed(4)}<br>
      距J2000.0: ${T.toFixed(4)} 儒略世纪<br>
      岁差改正量: ${(precession * 180 / Math.PI * 3600).toFixed(2)} 角秒<br>
      相当于: ${(precession * 180 / Math.PI * 60).toFixed(2)} 角分
    `;
  }

  exportCurrentObservations() {
    try {
      this.exporter.setDate(this.currentDate);
      this.exporter.exportCurrentView(`current_observations_${this.getTimestamp()}.csv`);
      this.showNotification('✅ 当前观测数据已导出', 'success');
    } catch (error) {
      this.showNotification('❌ 导出失败: ' + error.message, 'error');
    }
  }

  exportNightPlan() {
    try {
      const targetObjects = this.getDefaultTargets();
      this.exporter.setDate(this.currentDate);
      this.exporter.exportNightPlan(targetObjects, `night_plan_${this.getTimestamp()}.csv`);
      this.showNotification('✅ 今夜观测计划已导出', 'success');
    } catch (error) {
      this.showNotification('❌ 导出失败: ' + error.message, 'error');
    }
  }

  generateAndShowReport() {
    try {
      this.exporter.setDate(this.currentDate);
      const report = this.exporter.generateObservationReport();
      const csvContent = this.exporter.exportToCSV(report.allObservations, `observation_report_${this.getTimestamp()}.csv`);
      const bestTargets = report.bestTargets.map(t => `${t.name} (${t.magnitude.toFixed(2)}等)`).join(', ');
      this.showNotification(`
        ✅ 观测报告已导出<br>
        📊 可见天体: ${report.summary.totalVisibleObjects}<br>
        ⭐ 可见恒星: ${report.summary.visibleStars}<br>
        🪐 可见行星: ${report.summary.visiblePlanets}<br>
        🌟 最佳观测目标: ${bestTargets}
      `, 'success');
    } catch (error) {
      this.showNotification('❌ 生成报告失败: ' + error.message, 'error');
    }
  }

  getDefaultTargets() {
    const targets = [];
    STAR_DATA.slice(0, 10).forEach(star => {
      targets.push({ type: 'star', id: star.id });
    });
    ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].forEach(planet => {
      targets.push({ type: 'planet', id: planet });
    });
    return targets;
  }

  showNotification(message, type = 'info') {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
      existingNotification.remove();
    }
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = message;
    notification.style.cssText = `
      position: fixed;
      top: 80px;
      left: 50%;
      transform: translateX(-50%);
      padding: 16px 24px;
      background: rgba(15, 15, 40, 0.95);
      border: 1px solid ${type === 'success' ? 'rgba(100, 255, 150, 0.5)' : 'rgba(255, 100, 100, 0.5)'};
      border-radius: 8px;
      color: #ffffff;
      font-size: 14px;
      line-height: 1.6;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(10px);
      z-index: 2000;
      animation: slideDown 0.3s ease;
    `;
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideDown {
        from { opacity: 0; transform: translate(-50%, -20px); }
        to { opacity: 1; transform: translate(-50%, 0); }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(notification);
    setTimeout(() => {
      notification.style.animation = 'slideDown 0.3s ease reverse';
      setTimeout(() => notification.remove(), 300);
    }, 5000);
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

  getTimestamp() {
    const now = new Date();
    return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  }

  destroy() {
    if (this.renderer) this.renderer.destroy();
    if (this.timeControl) this.timeControl.destroy();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new Application();
});

export default Application;
