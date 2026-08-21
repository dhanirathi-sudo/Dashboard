/**
 * 3D WebGL Sales Graph Engine using Three.js & OrbitControls
 * Interactive 3D Bar & Surface Visualization for Sales Revenue
 */

window.Chart3D = (function() {
  let scene, camera, renderer, controls;
  let barsGroup = null;
  let autoRotate = true;
  let activeDataset = null;
  let animationId = null;

  function init(dataset) {
    activeDataset = dataset;
    const canvas = document.getElementById('salesChart3D');
    const container = document.getElementById('canvas-3d-container');
    if (!canvas || !container || typeof THREE === 'undefined') return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Create Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0F172A); // Dark navy slate 3D backdrop
    scene.fog = new THREE.FogExp2(0x0F172A, 0.015);

    // 2. Camera Setup
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(30, 25, 45);

    // 3. Renderer Setup
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 4. OrbitControls
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.maxPolarAngle = Math.PI / 2.05; // Prevent camera going under floor
      controls.minDistance = 15;
      controls.maxDistance = 90;
    }

    // 5. Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(20, 40, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    scene.add(dirLight);

    const roseLight = new THREE.PointLight(0xF43F5E, 1.5, 60);
    roseLight.position.set(-15, 20, -10);
    scene.add(roseLight);

    // 6. Ground Shadow & Grid Plane
    const gridHelper = new THREE.GridHelper(60, 20, 0xF43F5E, 0x334155);
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    const planeGeo = new THREE.PlaneGeometry(80, 80);
    const planeMat = new THREE.ShadowMaterial({ opacity: 0.3 });
    const shadowPlane = new THREE.Mesh(planeGeo, planeMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.01;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // 7. Render 3D Bars Group
    render3DBars(dataset);

    // 8. Bind Overlay Controls
    bindControls();

    // 9. Resize Listener
    window.addEventListener('resize', onWindowResize);

    // 10. Start Animation Loop
    animate();
  }

  function render3DBars(dataset) {
    if (barsGroup) scene.remove(barsGroup);

    barsGroup = new THREE.Group();
    const regions = dataset.regions || [];
    const timeSeries = dataset.time_series || [];

    const regionColors = [0xF43F5E, 0xFB7185, 0xE11D48, 0xFDA4AF, 0xBE123C];

    const numRegions = Math.min(regions.length, 5);
    const numDataPoints = Math.min(timeSeries.length, 12);

    const barWidth = 1.8;
    const spacingX = 3.5;
    const spacingZ = 4.5;

    const startX = -((numDataPoints * spacingX) / 2);
    const startZ = -((numRegions * spacingZ) / 2);

    for (let r = 0; r < numRegions; r++) {
      const reg = regions[r];
      const colorHex = regionColors[r % regionColors.length];

      for (let t = 0; t < numDataPoints; t++) {
        const item = timeSeries[t];
        // Calculate height proportional to revenue
        const baseRev = item ? item.revenue : 12000;
        const regionMultiplier = (reg.share_pct / 20.0);
        const normalizedRev = (baseRev * regionMultiplier) / 1000.0; // scale factor
        const barHeight = Math.max(normalizedRev * 0.8, 1.2);

        const geometry = new THREE.BoxGeometry(barWidth, barHeight, barWidth);
        const material = new THREE.MeshStandardMaterial({
          color: colorHex,
          roughness: 0.25,
          metalness: 0.3,
          emissive: colorHex,
          emissiveIntensity: 0.12
        });

        const barMesh = new THREE.Mesh(geometry, material);
        const posX = startX + t * spacingX;
        const posZ = startZ + r * spacingZ;

        barMesh.position.set(posX, barHeight / 2, posZ);
        barMesh.castShadow = true;
        barMesh.receiveShadow = true;

        barMesh.userData = {
          region: reg.name,
          date: item ? item.date : '',
          revenue: (baseRev * regionMultiplier).toFixed(2)
        };

        barsGroup.add(barMesh);
      }
    }

    scene.add(barsGroup);
  }

  function bindControls() {
    const rotateBtn = document.getElementById('btn-3d-rotate');
    const resetBtn = document.getElementById('btn-3d-reset');

    if (rotateBtn) {
      rotateBtn.addEventListener('click', () => {
        autoRotate = !autoRotate;
        rotateBtn.classList.toggle('active', autoRotate);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        camera.position.set(30, 25, 45);
        if (controls) controls.target.set(0, 0, 0);
      });
    }
  }

  function animate() {
    animationId = requestAnimationFrame(animate);

    if (autoRotate && barsGroup) {
      barsGroup.rotation.y += 0.003;
    }

    if (controls) controls.update();
    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  function onWindowResize() {
    const container = document.getElementById('canvas-3d-container');
    if (!container || !renderer || !camera) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  function update(dataset) {
    activeDataset = dataset;
    if (scene) {
      render3DBars(dataset);
    }
  }

  return {
    init,
    update
  };
})();
