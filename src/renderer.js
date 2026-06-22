import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STAR_DATA, CONSTELLATION_DATA, PLANET_DATA, getStarPosition, getPlanetPosition, getEclipticPoints, getCelestialEquatorPoints, checkEclipse, getPrecessionCorrection } from './ephemeris.js';
import { altAzToVector3, raDecToVector3, formatDegrees, getCompassDirection } from './coordinates.js';

class CelestialRenderer {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      longitude: 116.3975,
      latitude: 39.9087,
      date: new Date(),
      showStars: true,
      showPlanets: true,
      showConstellations: true,
      showEcliptic: true,
      showEquator: true,
      showGrid: true,
      showCompass: true,
      starScale: 1,
      ...options
    };
    this.starMeshes = [];
    this.planetMeshes = {};
    this.constellationLines = [];
    this.selectedObject = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.init();
  }

  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000011);
    this.scene.fog = new THREE.Fog(0x000011, 50, 200);

    this.camera = new THREE.PerspectiveCamera(60, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
    this.camera.position.set(0, 0, 1);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.5;
    this.controls.maxDistance = 2;
    this.controls.zoomSpeed = 0.8;
    this.controls.rotateSpeed = 0.5;

    this.createSkyDome();
    this.createStars();
    this.createPlanets();
    this.createConstellations();
    this.createReferenceLines();
    this.createCompass();
    this.createGround();
    this.setupEventListeners();
    this.animate();
  }

  createSkyDome() {
    const skyGeometry = new THREE.SphereGeometry(90, 64, 64);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x000033) },
        bottomColor: { value: new THREE.Color(0x000011) },
        offset: { value: 33 },
        exponent: { value: 0.6 }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    this.sky = new THREE.Mesh(skyGeometry, skyMaterial);
    this.scene.add(this.sky);
  }

  createStars() {
    const starGroup = new THREE.Group();
    starGroup.name = 'stars';
    const precession = getPrecessionCorrection(this.options.date);
    STAR_DATA.forEach((star, index) => {
      const pos = getStarPosition(star, this.options.date, this.options.longitude, this.options.latitude, precession);
      if (pos.visible) {
        const vector = altAzToVector3(pos.alt, pos.az, 80);
        const brightness = Math.max(0, (6 - star.mag) / 6);
        const size = Math.max(0.3, brightness * 2.5) * this.options.starScale;
        const color = this.getStarColor(star.spectral);
        const geometry = new THREE.SphereGeometry(size * 0.15, 8, 8);
        const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: brightness });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(vector);
        mesh.userData = { type: 'star', data: star, position: pos };
        const glowGeometry = new THREE.SphereGeometry(size * 0.5, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: brightness * 0.3 });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        glow.position.copy(vector);
        starGroup.add(glow);
        starGroup.add(mesh);
        this.starMeshes.push(mesh);
      }
    });
    this.scene.add(starGroup);
    this.starGroup = starGroup;
    this.addBackgroundStars(starGroup);
  }

  addBackgroundStars(group) {
    const count = 500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 75 + Math.random() * 10;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const brightness = Math.random() * 0.6 + 0.2;
      colors[i * 3] = 0.8 + Math.random() * 0.2;
      colors[i * 3 + 1] = 0.85 + Math.random() * 0.15;
      colors[i * 3 + 2] = 1.0;
      sizes[i] = brightness * 0.3;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    const material = new THREE.PointsMaterial({
      size: 0.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true
    });
    const points = new THREE.Points(geometry, material);
    group.add(points);
  }

  getStarColor(spectralType) {
    const colors = {
      'O': 0x9bb0ff, 'B': 0xaabfff, 'A': 0xcad7ff,
      'F': 0xf8f7ff, 'G': 0xfff4ea, 'K': 0xffd2a1, 'M': 0xffa07a
    };
    const type = spectralType.charAt(0);
    return colors[type] || 0xffffff;
  }

  createPlanets() {
    const planetGroup = new THREE.Group();
    planetGroup.name = 'planets';
    Object.keys(PLANET_DATA).forEach(planetId => {
      const planetData = PLANET_DATA[planetId];
      const pos = getPlanetPosition(planetId, this.options.date);
      const precession = getPrecessionCorrection(this.options.date);
      const ra = pos.ra + precession;
      const horizontalPos = getStarPosition({ ra: ra * 12 / Math.PI, dec: pos.dec * 180 / Math.PI }, this.options.date, this.options.longitude, this.options.latitude, 0);
      if (horizontalPos.visible) {
        const vector = altAzToVector3(horizontalPos.alt, horizontalPos.az, 75);
        const geometry = new THREE.SphereGeometry(planetData.radius * 10, 32, 32);
        const material = new THREE.MeshBasicMaterial({ color: planetData.color });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(vector);
        mesh.userData = { type: 'planet', data: planetData, id: planetId, position: horizontalPos };
        if (planetId === 'saturn') {
          const ringGeometry = new THREE.RingGeometry(planetData.radius * 12, planetData.radius * 18, 64);
          const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xddcc88, side: THREE.DoubleSide, transparent: true, opacity: 0.7 });
          const ring = new THREE.Mesh(ringGeometry, ringMaterial);
          ring.rotation.x = Math.PI / 2.5;
          mesh.add(ring);
        }
        if (planetId === 'sun') {
          const glowGeometry = new THREE.SphereGeometry(planetData.radius * 15, 32, 32);
          const glowMaterial = new THREE.MeshBasicMaterial({ color: 0xffdd00, transparent: true, opacity: 0.3 });
          const glow = new THREE.Mesh(glowGeometry, glowMaterial);
          mesh.add(glow);
        }
        planetGroup.add(mesh);
        this.planetMeshes[planetId] = mesh;
      }
    });
    this.scene.add(planetGroup);
    this.planetGroup = planetGroup;
  }

  createConstellations() {
    const constellationGroup = new THREE.Group();
    constellationGroup.name = 'constellations';
    const precession = getPrecessionCorrection(this.options.date);
    CONSTELLATION_DATA.forEach(constellation => {
      const starPositions = constellation.stars.map(starId => {
        const star = STAR_DATA.find(s => s.id === starId);
        if (!star) return null;
        const pos = getStarPosition(star, this.options.date, this.options.longitude, this.options.latitude, precession);
        return pos.visible ? altAzToVector3(pos.alt, pos.az, 80) : null;
      }).filter(p => p !== null);
      if (starPositions.length >= 2) {
        constellation.lines.forEach(([startIdx, endIdx]) => {
          if (starPositions[startIdx] && starPositions[endIdx]) {
            const points = [starPositions[startIdx], starPositions[endIdx]];
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const material = new THREE.LineBasicMaterial({ color: 0x4466aa, transparent: true, opacity: 0.5 });
            const line = new THREE.Line(geometry, material);
            line.userData = { type: 'constellation', data: constellation };
            constellationGroup.add(line);
            this.constellationLines.push(line);
          }
        });
      }
    });
    this.scene.add(constellationGroup);
    this.constellationGroup = constellationGroup;
  }

  createReferenceLines() {
    this.referenceGroup = new THREE.Group();
    this.referenceGroup.name = 'reference';
    const eclipticPoints = getEclipticPoints();
    const precession = getPrecessionCorrection(this.options.date);
    const ecliptic3DPoints = eclipticPoints.map(p => {
      const ra = p.ra + precession;
      const horizontalPos = getStarPosition({ ra: ra * 12 / Math.PI, dec: p.dec * 180 / Math.PI }, this.options.date, this.options.longitude, this.options.latitude, 0);
      return altAzToVector3(horizontalPos.alt, horizontalPos.az, 85);
    });
    const eclipticGeometry = new THREE.BufferGeometry().setFromPoints(ecliptic3DPoints);
    const eclipticMaterial = new THREE.LineDashedMaterial({ color: 0xffcc44, dashSize: 2, gapSize: 1, transparent: true, opacity: 0.7 });
    const eclipticLine = new THREE.Line(eclipticGeometry, eclipticMaterial);
    eclipticLine.computeLineDistances();
    this.referenceGroup.add(eclipticLine);
    const equatorPoints = getCelestialEquatorPoints();
    const equator3DPoints = equatorPoints.map(p => {
      const ra = p.ra + precession;
      const horizontalPos = getStarPosition({ ra: ra * 12 / Math.PI, dec: p.dec * 180 / Math.PI }, this.options.date, this.options.longitude, this.options.latitude, 0);
      return altAzToVector3(horizontalPos.alt, horizontalPos.az, 85);
    });
    const equatorGeometry = new THREE.BufferGeometry().setFromPoints(equator3DPoints);
    const equatorMaterial = new THREE.LineDashedMaterial({ color: 0x44aaff, dashSize: 2, gapSize: 1, transparent: true, opacity: 0.7 });
    const equatorLine = new THREE.Line(equatorGeometry, equatorMaterial);
    equatorLine.computeLineDistances();
    this.referenceGroup.add(equatorLine);
    this.createGridLines();
    this.scene.add(this.referenceGroup);
  }

  createGridLines() {
    const gridGroup = new THREE.Group();
    for (let dec = -80; dec <= 80; dec += 20) {
      const points = [];
      for (let ra = 0; ra <= 360; ra += 10) {
        const precession = getPrecessionCorrection(this.options.date);
        const horizontalPos = getStarPosition({ ra: ra / 15, dec }, this.options.date, this.options.longitude, this.options.latitude, precession);
        if (horizontalPos.visible) {
          points.push(altAzToVector3(horizontalPos.alt, horizontalPos.az, 85));
        }
      }
      if (points.length > 1) {
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: 0x224466, transparent: true, opacity: 0.2 });
        const line = new THREE.Line(geometry, material);
        gridGroup.add(line);
      }
    }
    for (let ra = 0; ra < 360; ra += 30) {
      const points = [];
      for (let dec = -80; dec <= 80; dec += 5) {
        const precession = getPrecessionCorrection(this.options.date);
        const horizontalPos = getStarPosition({ ra: ra / 15, dec }, this.options.date, this.options.longitude, this.options.latitude, precession);
        if (horizontalPos.visible) {
          points.push(altAzToVector3(horizontalPos.alt, horizontalPos.az, 85));
        }
      }
      if (points.length > 1) {
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: 0x224466, transparent: true, opacity: 0.2 });
        const line = new THREE.Line(geometry, material);
        gridGroup.add(line);
      }
    }
    this.referenceGroup.add(gridGroup);
  }

  createCompass() {
    this.compassGroup = new THREE.Group();
    this.compassGroup.name = 'compass';
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const labels = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const vector = altAzToVector3(0, angle, 50);
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 32;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], 32, 20);
      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.position.copy(vector);
      sprite.scale.set(3, 1.5, 1);
      this.compassGroup.add(sprite);
    }
    this.scene.add(this.compassGroup);
  }

  createGround() {
    const groundGeometry = new THREE.CircleGeometry(60, 64);
    const groundMaterial = new THREE.MeshBasicMaterial({ color: 0x1a1a2e, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    this.scene.add(ground);
  }

  setupEventListeners() {
    window.addEventListener('resize', () => this.onResize());
    this.renderer.domElement.addEventListener('click', (e) => this.onClick(e));
    this.renderer.domElement.addEventListener('mousemove', (e) => this.onMouseMove(e));
  }

  onResize() {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }

  onMouseMove(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.updateHover();
  }

  updateHover() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const allMeshes = [...this.starMeshes, ...Object.values(this.planetMeshes)];
    const intersects = this.raycaster.intersectObjects(allMeshes);
    if (intersects.length > 0) {
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  onClick(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const allMeshes = [...this.starMeshes, ...Object.values(this.planetMeshes)];
    const intersects = this.raycaster.intersectObjects(allMeshes);
    if (intersects.length > 0) {
      this.selectedObject = intersects[0].object;
      this.highlightSelected();
      if (this.onSelectCallback) {
        this.onSelectCallback(this.selectedObject.userData);
      }
    } else {
      this.clearSelection();
    }
  }

  highlightSelected() {
    this.clearSelection();
    if (this.selectedObject) {
      const highlightGeometry = new THREE.RingGeometry(0.3, 0.5, 32);
      const highlightMaterial = new THREE.MeshBasicMaterial({ color: 0x00ffff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
      this.selectionRing = new THREE.Mesh(highlightGeometry, highlightMaterial);
      this.selectionRing.position.copy(this.selectedObject.position);
      this.selectionRing.lookAt(this.camera.position);
      this.scene.add(this.selectionRing);
    }
  }

  clearSelection() {
    if (this.selectionRing) {
      this.scene.remove(this.selectionRing);
      this.selectionRing = null;
    }
    this.selectedObject = null;
  }

  onSelect(callback) {
    this.onSelectCallback = callback;
  }

  update(options = {}) {
    Object.assign(this.options, options);
    this.clearScene();
    this.createStars();
    this.createPlanets();
    this.createConstellations();
    this.createReferenceLines();
    const eclipseInfo = checkEclipse(this.options.date);
    return eclipseInfo;
  }

  clearScene() {
    if (this.starGroup) this.scene.remove(this.starGroup);
    if (this.planetGroup) this.scene.remove(this.planetGroup);
    if (this.constellationGroup) this.scene.remove(this.constellationGroup);
    if (this.referenceGroup) this.scene.remove(this.referenceGroup);
    this.starMeshes = [];
    this.planetMeshes = {};
    this.constellationLines = [];
    this.clearSelection();
  }

  setVisibility(layer, visible) {
    switch (layer) {
      case 'stars':
        if (this.starGroup) this.starGroup.visible = visible;
        break;
      case 'planets':
        if (this.planetGroup) this.planetGroup.visible = visible;
        break;
      case 'constellations':
        if (this.constellationGroup) this.constellationGroup.visible = visible;
        break;
      case 'ecliptic':
        if (this.referenceGroup) this.referenceGroup.children[0].visible = visible;
        break;
      case 'equator':
        if (this.referenceGroup) this.referenceGroup.children[1].visible = visible;
        break;
      case 'grid':
        if (this.referenceGroup) this.referenceGroup.children[2].visible = visible;
        break;
      case 'compass':
        if (this.compassGroup) this.compassGroup.visible = visible;
        break;
    }
  }

  getObjectInfo(userData) {
    if (!userData) return null;
    const { type, data, position } = userData;
    const altDeg = position.alt * 180 / Math.PI;
    const azDeg = position.az * 180 / Math.PI;
    return {
      type,
      name: data.name || data.id,
      altitude: altDeg,
      azimuth: azDeg,
      direction: getCompassDirection(position.az),
      altitudeStr: formatDegrees(altDeg),
      azimuthStr: formatDegrees(azDeg),
      magnitude: data.mag,
      spectral: data.spectral,
      data
    };
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    if (this.selectionRing && this.selectedObject) {
      this.selectionRing.lookAt(this.camera.position);
    }
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.renderer.dispose();
    this.container.removeChild(this.renderer.domElement);
  }
}

export default CelestialRenderer;
