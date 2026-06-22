import { julianDate, siderealTime, RAD_TO_DEG } from './ephemeris.js';

class TimeControl {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      date: new Date(),
      longitude: 116.3975,
      latitude: 39.9087,
      timeSpeed: 1,
      isPlaying: false,
      onUpdate: null,
      onLocationChange: null,
      ...options
    };
    this.currentDate = new Date(this.options.date);
    this.playInterval = null;
    this.init();
  }

  init() {
    this.createUI();
    this.updateDisplay();
  }

  createUI() {
    this.container.innerHTML = `
      <div class="time-control-panel">
        <div class="panel-section">
          <h3 class="panel-title">📍 观测位置</h3>
          <div class="input-row">
            <label>经度 (°E)</label>
            <input type="number" id="longitude" value="${this.options.longitude}" step="0.1" min="-180" max="180">
          </div>
          <div class="input-row">
            <label>纬度 (°N)</label>
            <input type="number" id="latitude" value="${this.options.latitude}" step="0.1" min="-90" max="90">
          </div>
          <div class="preset-buttons">
            <button class="preset-btn" data-lon="116.3975" data-lat="39.9087">北京</button>
            <button class="preset-btn" data-lon="121.4737" data-lat="31.2304">上海</button>
            <button class="preset-btn" data-lon="113.2644" data-lat="23.1291">广州</button>
            <button class="preset-btn" data-lon="-74.0060" data-lat="40.7128">纽约</button>
            <button class="preset-btn" data-lon="-0.1276" data-lat="51.5072">伦敦</button>
            <button class="preset-btn" data-lon="139.6917" data-lat="35.6895">东京</button>
          </div>
        </div>

        <div class="panel-section">
          <h3 class="panel-title">⏰ 时间控制</h3>
          <div class="input-row">
            <label>日期</label>
            <input type="date" id="dateInput">
          </div>
          <div class="input-row">
            <label>时间</label>
            <input type="time" id="timeInput" step="1">
          </div>
          <div class="time-display">
            <div class="time-info">
              <span class="label">儒略日:</span>
              <span id="julianDay">--</span>
            </div>
            <div class="time-info">
              <span class="label">恒星时:</span>
              <span id="siderealTime">--</span>
            </div>
          </div>
          <div class="time-controls">
            <button id="btnNow" class="ctrl-btn">现在</button>
            <button id="btnPlay" class="ctrl-btn play-btn">▶ 播放</button>
            <button id="btnStop" class="ctrl-btn" disabled>⏹ 停止</button>
          </div>
          <div class="input-row">
            <label>时间速度: <span id="speedValue">1x</span></label>
            <input type="range" id="speedControl" min="-3" max="3" step="0.1" value="0">
          </div>
          <div class="time-buttons">
            <button class="time-btn" data-step="-3600">◀ 1时</button>
            <button class="time-btn" data-step="-60">◀ 1分</button>
            <button class="time-btn" data-step="-1">◀ 1秒</button>
            <button class="time-btn" data-step="1">1秒 ▶</button>
            <button class="time-btn" data-step="60">1分 ▶</button>
            <button class="time-btn" data-step="3600">1时 ▶</button>
          </div>
        </div>

        <div class="panel-section">
          <h3 class="panel-title">🌌 显示图层</h3>
          <div class="checkbox-group">
            <label class="checkbox-label">
              <input type="checkbox" id="showStars" checked>
              <span>恒星</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="showPlanets" checked>
              <span>行星</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="showConstellations" checked>
              <span>星座连线</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="showEcliptic" checked>
              <span>黄道（黄色虚线）</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="showEquator" checked>
              <span>天赤道（蓝色虚线）</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="showGrid">
              <span>赤经赤纬网格</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="showCompass" checked>
              <span>方位罗盘</span>
            </label>
          </div>
          <div class="input-row">
            <label>星星大小: <span id="starScaleValue">1.0x</span></label>
            <input type="range" id="starScale" min="0.5" max="3" step="0.1" value="1">
          </div>
        </div>

        <div class="panel-section">
          <h3 class="panel-title">🌑 日月食检测</h3>
          <div id="eclipseStatus" class="eclipse-status no-eclipse">
            当前时间无日食或月食
          </div>
        </div>
      </div>
    `;
    this.bindEvents();
  }

  bindEvents() {
    const lonInput = this.container.querySelector('#longitude');
    const latInput = this.container.querySelector('#latitude');
    lonInput.addEventListener('change', (e) => {
      this.options.longitude = parseFloat(e.target.value);
      if (this.options.onLocationChange) {
        this.options.onLocationChange(this.options.longitude, this.options.latitude);
      }
    });
    latInput.addEventListener('change', (e) => {
      this.options.latitude = parseFloat(e.target.value);
      if (this.options.onLocationChange) {
        this.options.onLocationChange(this.options.longitude, this.options.latitude);
      }
    });
    this.container.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lon = parseFloat(btn.dataset.lon);
        const lat = parseFloat(btn.dataset.lat);
        lonInput.value = lon;
        latInput.value = lat;
        this.options.longitude = lon;
        this.options.latitude = lat;
        if (this.options.onLocationChange) {
          this.options.onLocationChange(lon, lat);
        }
      });
    });
    const dateInput = this.container.querySelector('#dateInput');
    const timeInput = this.container.querySelector('#timeInput');
    dateInput.addEventListener('change', (e) => this.updateDateFromInputs());
    timeInput.addEventListener('change', (e) => this.updateDateFromInputs());
    dateInput.value = this.formatDate(this.currentDate);
    timeInput.value = this.formatTime(this.currentDate);
    this.container.querySelector('#btnNow').addEventListener('click', () => {
      this.currentDate = new Date();
      this.updateDateInputs();
      this.notifyUpdate();
    });
    this.container.querySelector('#btnPlay').addEventListener('click', () => this.togglePlay());
    this.container.querySelector('#btnStop').addEventListener('click', () => this.stopPlay());
    const speedControl = this.container.querySelector('#speedControl');
    speedControl.addEventListener('input', (e) => {
      const exp = parseFloat(e.target.value);
      this.options.timeSpeed = Math.pow(10, exp);
      this.container.querySelector('#speedValue').textContent = this.formatSpeed(this.options.timeSpeed);
    });
    this.container.querySelectorAll('.time-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const step = parseInt(btn.dataset.step);
        this.currentDate = new Date(this.currentDate.getTime() + step * 1000);
        this.updateDateInputs();
        this.notifyUpdate();
      });
    });
    this.container.querySelectorAll('.checkbox-group input').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        const layer = e.target.id.replace('show', '').toLowerCase();
        if (this.options.onLayerChange) {
          this.options.onLayerChange(layer, e.target.checked);
        }
      });
    });
    const starScale = this.container.querySelector('#starScale');
    starScale.addEventListener('input', (e) => {
      const scale = parseFloat(e.target.value);
      this.container.querySelector('#starScaleValue').textContent = `${scale.toFixed(1)}x`;
      if (this.options.onStarScaleChange) {
        this.options.onStarScaleChange(scale);
      }
    });
  }

  updateDateFromInputs() {
    const dateInput = this.container.querySelector('#dateInput');
    const timeInput = this.container.querySelector('#timeInput');
    const [year, month, day] = dateInput.value.split('-').map(Number);
    const [hours, minutes, seconds = 0] = timeInput.value.split(':').map(Number);
    this.currentDate = new Date(year, month - 1, day, hours, minutes, seconds);
    this.notifyUpdate();
  }

  updateDateInputs() {
    const dateInput = this.container.querySelector('#dateInput');
    const timeInput = this.container.querySelector('#timeInput');
    dateInput.value = this.formatDate(this.currentDate);
    timeInput.value = this.formatTime(this.currentDate);
    this.updateDisplay();
  }

  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }

  formatSpeed(speed) {
    if (Math.abs(speed) >= 1) {
      return `${speed.toFixed(1)}x`;
    } else {
      return `${(1/speed).toFixed(0)}s per real s`;
    }
  }

  updateDisplay() {
    const jd = julianDate(this.currentDate);
    const lst = siderealTime(this.currentDate, this.options.longitude);
    this.container.querySelector('#julianDay').textContent = jd.toFixed(4);
    this.container.querySelector('#siderealTime').textContent = this.formatSiderealTime(lst);
  }

  formatSiderealTime(lst) {
    const hours = lst * 12 / Math.PI;
    const h = Math.floor(hours);
    const minutes = (hours - h) * 60;
    const m = Math.floor(minutes);
    const s = (minutes - m) * 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
  }

  togglePlay() {
    if (this.options.isPlaying) {
      this.stopPlay();
    } else {
      this.startPlay();
    }
  }

  startPlay() {
    this.options.isPlaying = true;
    const playBtn = this.container.querySelector('#btnPlay');
    const stopBtn = this.container.querySelector('#btnStop');
    playBtn.disabled = true;
    playBtn.classList.add('active');
    stopBtn.disabled = false;
    let lastTime = performance.now();
    this.playInterval = setInterval(() => {
      const now = performance.now();
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      this.currentDate = new Date(this.currentDate.getTime() + delta * this.options.timeSpeed * 1000);
      this.updateDateInputs();
      this.notifyUpdate();
    }, 50);
  }

  stopPlay() {
    this.options.isPlaying = false;
    if (this.playInterval) {
      clearInterval(this.playInterval);
      this.playInterval = null;
    }
    const playBtn = this.container.querySelector('#btnPlay');
    const stopBtn = this.container.querySelector('#btnStop');
    playBtn.disabled = false;
    playBtn.classList.remove('active');
    stopBtn.disabled = true;
  }

  setDate(date) {
    this.currentDate = new Date(date);
    this.updateDateInputs();
    this.notifyUpdate();
  }

  getDate() {
    return new Date(this.currentDate);
  }

  setLocation(longitude, latitude) {
    this.options.longitude = longitude;
    this.options.latitude = latitude;
    this.container.querySelector('#longitude').value = longitude;
    this.container.querySelector('#latitude').value = latitude;
    this.updateDisplay();
  }

  updateEclipseStatus(eclipseInfo) {
    const statusEl = this.container.querySelector('#eclipseStatus');
    if (eclipseInfo.isSolarEclipse) {
      statusEl.className = 'eclipse-status solar-eclipse';
      statusEl.innerHTML = `
        <div class="eclipse-icon">🌑</div>
        <div class="eclipse-text">
          <strong>日食发生中!</strong><br>
          太阳: RA ${eclipseInfo.sunRa.toFixed(2)}°, Dec ${eclipseInfo.sunDec.toFixed(2)}°<br>
          月球: RA ${eclipseInfo.moonRa.toFixed(2)}°, Dec ${eclipseInfo.moonDec.toFixed(2)}°
        </div>
      `;
    } else if (eclipseInfo.isLunarEclipse) {
      statusEl.className = 'eclipse-status lunar-eclipse';
      statusEl.innerHTML = `
        <div class="eclipse-icon">🌕</div>
        <div class="eclipse-text">
          <strong>月食发生中!</strong><br>
          太阳: RA ${eclipseInfo.sunRa.toFixed(2)}°, Dec ${eclipseInfo.sunDec.toFixed(2)}°<br>
          月球: RA ${eclipseInfo.moonRa.toFixed(2)}°, Dec ${eclipseInfo.moonDec.toFixed(2)}°
        </div>
      `;
    } else {
      statusEl.className = 'eclipse-status no-eclipse';
      statusEl.innerHTML = `
        <div class="eclipse-icon">✨</div>
        <div class="eclipse-text">
          当前时间无日食或月食<br>
          <small>角距离: ${eclipseInfo.angularSeparation.toFixed(2)}°</small>
        </div>
      `;
    }
  }

  notifyUpdate() {
    this.updateDisplay();
    if (this.options.onUpdate) {
      this.options.onUpdate(new Date(this.currentDate));
    }
  }

  onUpdate(callback) {
    this.options.onUpdate = callback;
  }

  onLocationChange(callback) {
    this.options.onLocationChange = callback;
  }

  onLayerChange(callback) {
    this.options.onLayerChange = callback;
  }

  onStarScaleChange(callback) {
    this.options.onStarScaleChange = callback;
  }

  destroy() {
    this.stopPlay();
  }
}

export default TimeControl;
