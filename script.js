/* ==========================================================================
   TECHFEST — ENTER THE NEXT DIMENSION
   Core 3D Engine & Interactive Logic (Three.js + GSAP + Raycasting)
   ========================================================================== */

(function () {
    'use strict';

    // --------------------------------------------------------------------------
    // 1. Global State & DOM References
    // --------------------------------------------------------------------------
    const canvas = document.getElementById('webgl-canvas');
    const hudTooltip = document.getElementById('hud-tooltip');
    const hudTitle = document.getElementById('hud-title');
    const hudDesc = document.getElementById('hud-desc');
    const hudMetric = document.getElementById('hud-metric');
    const progressBar = document.getElementById('progress-bar');
    const navLinks = document.querySelectorAll('.nav-link');
    const trackNodes = document.querySelectorAll('.node');
    const cursorDot = document.getElementById('cursor-dot');
    const cursorRing = document.getElementById('cursor-ring');
    const soundToggle = document.getElementById('sound-toggle');

    let scene, camera, renderer;
    let clock = new THREE.Clock();
    let raycaster = new THREE.Raycaster();
    let mouse = new THREE.Vector2(-1000, -1000);
    let targetMouse = new THREE.Vector2(0, 0);
    let cursorCoords = { x: 0, y: 0, ringX: 0, ringY: 0 };
    
    // Interactive Raycast Objects Registry
    const interactiveObjects = [];
    let hoveredObject = null;

    // Scroll & Camera Choreography
    let scrollProgress = 0;
    let targetScrollProgress = 0;

    // Audio Engine State
    let audioContext = null;
    let isAudioOn = false;
    let ambientOscillator = null;

    // --------------------------------------------------------------------------
    // 2. Camera Zone Path Waypoints
    // --------------------------------------------------------------------------
    const zoneWaypoints = [
        // Zone 0: Hero / Arrival
        { pos: new THREE.Vector3(0, 4, 18), lookAt: new THREE.Vector3(0, 2, 0) },
        // Zone 1: Innovation (AI Core & Quantum Chip)
        { pos: new THREE.Vector3(-12, 6, -20), lookAt: new THREE.Vector3(-16, 4, -35) },
        // Zone 2: Creator Hub (Creative Prisms & Tech Creator)
        { pos: new THREE.Vector3(14, 8, -55), lookAt: new THREE.Vector3(18, 5, -70) },
        // Zone 3: Gaming Zone (Arcade Energy Core)
        { pos: new THREE.Vector3(-10, 5, -95), lookAt: new THREE.Vector3(-14, 3, -110) },
        // Zone 4: Future Horizon (Monolithic Warp Portal)
        { pos: new THREE.Vector3(0, 12, -135), lookAt: new THREE.Vector3(0, 6, -160) },
        // Zone 5: Final Stage (Techfest Emblem & Stage)
        { pos: new THREE.Vector3(0, 6, -185), lookAt: new THREE.Vector3(0, 4, -205) }
    ];

    let currentCamPos = zoneWaypoints[0].pos.clone();
    let currentLookAt = zoneWaypoints[0].lookAt.clone();

    // --------------------------------------------------------------------------
    // 3. Materials Factory
    // --------------------------------------------------------------------------
    let materials = {};

    function initMaterials() {
        materials.obsidianFloor = new THREE.MeshStandardMaterial({
            color: 0x06080d,
            roughness: 0.15,
            metalness: 0.85
        });

        materials.cyanEmissive = new THREE.MeshStandardMaterial({
            color: 0x00f0ff,
            emissive: 0x00f0ff,
            emissiveIntensity: 1.5,
            roughness: 0.2
        });

        materials.tealMetal = new THREE.MeshStandardMaterial({
            color: 0x14b8a6,
            metalness: 0.8,
            roughness: 0.25
        });

        materials.goldEmissive = new THREE.MeshStandardMaterial({
            color: 0xe6c894,
            emissive: 0xdfb15b,
            emissiveIntensity: 1.2,
            metalness: 0.7,
            roughness: 0.3
        });

        materials.graphiteDark = new THREE.MeshStandardMaterial({
            color: 0x121620,
            metalness: 0.9,
            roughness: 0.35
        });

        materials.glassTranslucent = new THREE.MeshPhysicalMaterial({
            color: 0x141923,
            transmission: 0.85,
            opacity: 0.9,
            transparent: true,
            roughness: 0.1,
            ior: 1.5,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1
        });
    }

    // --------------------------------------------------------------------------
    // 4. Initialize Three.js Scene
    // --------------------------------------------------------------------------
    function initScene() {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x06080d);
        scene.fog = new THREE.FogExp2(0x06080d, 0.011);

        camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.copy(currentCamPos);
        camera.lookAt(currentLookAt);

        renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
            powerPreference: "high-performance"
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        initMaterials();
        initLighting();
        initEnvironmentGrid();
        initParticles();
        
        // Build 6 Zone Environments & Procedural Characters
        buildZone0Hero();
        buildZone1Innovation();
        buildZone2Creator();
        buildZone3Gaming();
        buildZone4Future();
        buildZone5Stage();
    }

    // --------------------------------------------------------------------------
    // 5. Lighting Setup
    // --------------------------------------------------------------------------
    function initLighting() {
        // Soft Slate Ambient Light
        const ambientLight = new THREE.AmbientLight(0x0f172a, 1.2);
        scene.add(ambientLight);

        // Main Directional Light (Casts Shadow)
        const dirLight = new THREE.DirectionalLight(0xe2e8f0, 1.4);
        dirLight.position.set(20, 40, 20);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 150;
        dirLight.shadow.camera.left = -50;
        dirLight.shadow.camera.right = 50;
        dirLight.shadow.camera.top = 50;
        dirLight.shadow.camera.bottom = -50;
        scene.add(dirLight);

        // Cyan Rim Point Light
        const cyanLight = new THREE.PointLight(0x00f0ff, 3, 60);
        cyanLight.position.set(-15, 10, -10);
        scene.add(cyanLight);

        // Champagne Gold Point Light
        const goldLight = new THREE.PointLight(0xe6c894, 2.5, 60);
        goldLight.position.set(15, 12, -40);
        scene.add(goldLight);
    }

    // --------------------------------------------------------------------------
    // 6. Infinite Dark Grid Environment Floor
    // --------------------------------------------------------------------------
    function initEnvironmentGrid() {
        // Ground Plane with Shadow Receiving
        const planeGeo = new THREE.PlaneGeometry(600, 600);
        const ground = new THREE.Mesh(planeGeo, materials.obsidianFloor);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -2;
        ground.receiveShadow = true;
        scene.add(ground);

        // Cyber Grid Lines
        const gridHelper = new THREE.GridHelper(600, 120, 0x00f0ff, 0x1e293b);
        gridHelper.position.y = -1.98;
        gridHelper.material.opacity = 0.25;
        gridHelper.material.transparent = true;
        scene.add(gridHelper);
    }

    // --------------------------------------------------------------------------
    // 7. Sophisticated 2,500 Particle System
    // --------------------------------------------------------------------------
    let particleSystem, particlePositions, particleVelocities;
    const PARTICLE_COUNT = 2500;

    function initParticles() {
        const geometry = new THREE.BufferGeometry();
        particlePositions = new Float32Array(PARTICLE_COUNT * 3);
        particleVelocities = new Float32Array(PARTICLE_COUNT * 3);
        const colors = new Float32Array(PARTICLE_COUNT * 3);

        const colorCyan = new THREE.Color(0x00f0ff);
        const colorTeal = new THREE.Color(0x14b8a6);
        const colorGold = new THREE.Color(0xe6c894);

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            // Spread particles across the long 3D world tunnel
            particlePositions[i * 3] = (Math.random() - 0.5) * 120;
            particlePositions[i * 3 + 1] = Math.random() * 40 - 2;
            particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 250 - 80;

            particleVelocities[i * 3] = (Math.random() - 0.5) * 0.02;
            particleVelocities[i * 3 + 1] = Math.random() * 0.02 + 0.005;
            particleVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;

            // Palette Mix
            let mixedColor = colorCyan;
            const rand = Math.random();
            if (rand > 0.6) mixedColor = colorTeal;
            if (rand > 0.85) mixedColor = colorGold;

            colors[i * 3] = mixedColor.r;
            colors[i * 3 + 1] = mixedColor.g;
            colors[i * 3 + 2] = mixedColor.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // Soft Canvas Texture for Particles
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(8, 8, 8, 0, Math.PI * 2);
        ctx.fill();

        const texture = new THREE.CanvasTexture(canvas);

        const particleMaterial = new THREE.PointsMaterial({
            size: 0.5,
            vertexColors: true,
            map: texture,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        particleSystem = new THREE.Points(geometry, particleMaterial);
        scene.add(particleSystem);
    }

    function updateParticles() {
        if (!particleSystem) return;
        const positions = particleSystem.geometry.attributes.position.array;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            positions[i * 3] += particleVelocities[i * 3];
            positions[i * 3 + 1] += particleVelocities[i * 3 + 1];
            positions[i * 3 + 2] += particleVelocities[i * 3 + 2];

            // Reset bounds
            if (positions[i * 3 + 1] > 38) positions[i * 3 + 1] = 0;
            if (Math.abs(positions[i * 3]) > 60) positions[i * 3] *= -0.9;
        }

        particleSystem.geometry.attributes.position.needsUpdate = true;
    }

    // --------------------------------------------------------------------------
    // 8. Procedural Stylized Blocky 3D Characters (Original Avatar Rigs)
    // --------------------------------------------------------------------------
    let characterExplorer, characterEngineer, characterCreator;

    // Helper: Create Blocky Character Model
    function createBlockyCharacter(options) {
        const group = new THREE.Group();

        // Colors
        const jacketMat = new THREE.MeshStandardMaterial({ color: options.jacketColor || 0x121620, roughness: 0.3, metalness: 0.7 });
        const accentMat = new THREE.MeshStandardMaterial({ color: options.accentColor || 0x00f0ff, emissive: options.accentColor || 0x00f0ff, emissiveIntensity: 0.8 });
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
        const visorMat = new THREE.MeshStandardMaterial({ color: options.visorColor || 0x00f0ff, emissive: options.visorColor || 0x00f0ff, emissiveIntensity: 1.5 });

        // Torso / Jacket
        const torso = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.8), jacketMat);
        torso.position.y = 1.55;
        torso.castShadow = true;
        group.add(torso);

        // Tech Chest Core Light
        const chestLight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), accentMat);
        chestLight.position.set(0, 1.75, 0.42);
        group.add(chestLight);

        // Head
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 2.7, 0);
        
        const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), bodyMat);
        headMesh.castShadow = true;
        headGroup.add(headMesh);

        // Glowing Visor
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.2), visorMat);
        visor.position.set(0, 0.1, 0.42);
        headGroup.add(visor);

        // Extra Accessory (Headphones or Helmet antenna)
        if (options.hasHeadphones) {
            const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 8, 24, Math.PI), accentMat);
            band.rotation.x = Math.PI / 2;
            band.position.y = 0.3;
            headGroup.add(band);

            const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 12), accentMat);
            cupL.rotation.z = Math.PI / 2;
            cupL.position.set(-0.5, 0, 0);
            headGroup.add(cupL);

            const cupR = cupL.clone();
            cupR.position.set(0.5, 0, 0);
            headGroup.add(cupR);
        }

        group.add(headGroup);

        // Arms
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.2, 0.35), jacketMat);
        armL.position.set(-0.85, 1.4, 0);
        armL.castShadow = true;
        group.add(armL);

        const armR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.2, 0.35), jacketMat);
        armR.position.set(0.85, 1.4, 0);
        armR.castShadow = true;
        group.add(armR);

        // Legs
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.4), bodyMat);
        legL.position.set(-0.35, 0.6, 0);
        legL.castShadow = true;
        group.add(legL);

        const legR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.4), bodyMat);
        legR.position.set(0.35, 0.6, 0);
        legR.castShadow = true;
        group.add(legR);

        // Backpack accessory
        if (options.hasBackpack) {
            const pack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.4), jacketMat);
            pack.position.set(0, 1.6, -0.55);
            group.add(pack);

            const tube1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8), accentMat);
            tube1.position.set(-0.25, 1.6, -0.78);
            group.add(tube1);

            const tube2 = tube1.clone();
            tube2.position.set(0.25, 1.6, -0.78);
            group.add(tube2);
        }

        // Return group and internal body parts for idle animation
        return {
            mesh: group,
            head: headGroup,
            armL: armL,
            armR: armR,
            legL: legL,
            legR: legR,
            torso: torso
        };
    }

    // --------------------------------------------------------------------------
    // 9. Zone 0: Hero / Arrival (Central Energy Core)
    // --------------------------------------------------------------------------
    let energyCoreGroup, innerPlasmaOrb;

    function buildZone0Hero() {
        energyCoreGroup = new THREE.Group();
        energyCoreGroup.position.set(0, 3, 0);

        // Inner Plasma Orb
        const orbGeo = new THREE.IcosahedronGeometry(2, 4);
        innerPlasmaOrb = new THREE.Mesh(orbGeo, materials.cyanEmissive);
        innerPlasmaOrb.castShadow = true;
        energyCoreGroup.add(innerPlasmaOrb);

        // Concentric Gyro Rings
        const ringGeo1 = new THREE.TorusGeometry(3.2, 0.12, 16, 100);
        const ring1 = new THREE.Mesh(ringGeo1, materials.tealMetal);
        energyCoreGroup.add(ring1);

        const ringGeo2 = new THREE.TorusGeometry(4.2, 0.1, 16, 100);
        const ring2 = new THREE.Mesh(ringGeo2, materials.goldEmissive);
        ring2.rotation.x = Math.PI / 3;
        energyCoreGroup.add(ring2);

        const ringGeo3 = new THREE.TorusGeometry(5.2, 0.08, 16, 100);
        const ring3 = new THREE.Mesh(ringGeo3, materials.glassTranslucent);
        ring3.rotation.y = Math.PI / 4;
        energyCoreGroup.add(ring3);

        scene.add(energyCoreGroup);

        // Register Core as Interactive Object
        innerPlasmaOrb.userData = {
            title: "TECHFEST Energy Core",
            desc: "Central plasma matrix generating power for the entire 3D digital realm.",
            metric: "OUTPUT: 1.21 GW / STABLE",
            type: "hero_core"
        };
        interactiveObjects.push(innerPlasmaOrb);

        // Floating TECHFEST 3D Title Cubes Emblem
        const titleGroup = new THREE.Group();
        titleGroup.position.set(0, 9, 0);

        const letterBoxMat = new THREE.MeshStandardMaterial({
            color: 0x141923,
            metalness: 0.9,
            roughness: 0.1,
            emissive: 0x00f0ff,
            emissiveIntensity: 0.3
        });

        // Create 8 floating tech blocks forming the TECHFEST emblem top banner
        for (let i = 0; i < 8; i++) {
            const block = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), letterBoxMat);
            block.position.set((i - 3.5) * 1.6, Math.sin(i * 0.8) * 0.4, 0);
            block.rotation.set(0.2, i * 0.3, 0);
            block.castShadow = true;
            titleGroup.add(block);
        }
        scene.add(titleGroup);
    }

    // --------------------------------------------------------------------------
    // 10. Zone 1: Innovation Zone (AI Brain & Quantum Chip)
    // --------------------------------------------------------------------------
    function buildZone1Innovation() {
        const group = new THREE.Group();
        group.position.set(-16, 3, -35);

        // 1. AI Neural Brain Lattice
        const brainGroup = new THREE.Group();
        brainGroup.position.set(-4, 3, 0);

        const nodeGeo = new THREE.SphereGeometry(0.25, 16, 16);
        const nodeMat = materials.cyanEmissive;

        const nodes = [];
        const nodeCount = 28;

        for (let i = 0; i < nodeCount; i++) {
            const node = new THREE.Mesh(nodeGeo, nodeMat);
            const u = Math.random();
            const v = Math.random();
            const theta = u * 2.0 * Math.PI;
            const phi = Math.acos(2.0 * v - 1.0);
            const r = 2 + Math.random() * 0.8;

            node.position.set(
                r * Math.sin(phi) * Math.cos(theta),
                r * Math.sin(phi) * Math.sin(theta),
                r * Math.cos(phi)
            );
            brainGroup.add(node);
            nodes.push(node);
        }

        // Connect Neural Nodes with Glowing Lines
        const lineGeo = new THREE.BufferGeometry();
        const linePositions = [];

        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                if (nodes[i].position.distanceTo(nodes[j].position) < 2.5) {
                    linePositions.push(
                        nodes[i].position.x, nodes[i].position.y, nodes[i].position.z,
                        nodes[j].position.x, nodes[j].position.y, nodes[j].position.z
                    );
                }
            }
        }

        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
        const lineMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.5 });
        const brainLines = new THREE.LineSegments(lineGeo, lineMat);
        brainGroup.add(brainLines);

        // Make Neural Brain Interactive
        const brainHitSphere = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 16), new THREE.MeshBasicMaterial({ visible: false }));
        brainGroup.add(brainHitSphere);
        brainHitSphere.userData = {
            title: "Neural Synapse Lattice",
            desc: "Real-time AI neural network computing autonomous system subroutines.",
            metric: "SYNAPSE RATE: 4.8 TB/s",
            type: "brain"
        };
        interactiveObjects.push(brainHitSphere);

        group.add(brainGroup);

        // 2. Quantum Processor Chip Model
        const chipGroup = new THREE.Group();
        chipGroup.position.set(4, 2, 0);

        const chipBase = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 4), materials.graphiteDark);
        chipBase.castShadow = true;
        chipGroup.add(chipBase);

        const chipCore = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 1.8), materials.goldEmissive);
        chipCore.position.y = 0.2;
        chipGroup.add(chipCore);

        // Golden Pins
        for (let i = -1.8; i <= 1.8; i += 0.4) {
            const pin1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.5), materials.tealMetal);
            pin1.position.set(i, 0, 2.15);
            chipGroup.add(pin1);

            const pin2 = pin1.clone();
            pin2.position.set(i, 0, -2.15);
            chipGroup.add(pin2);
        }

        chipCore.userData = {
            title: "Sub-Nanometer Quantum Processor",
            desc: "Silicon-photonic chip operating at 0.01 Kelvin for zero-resistance quantum state calculation.",
            metric: "QUBITS: 1,024 ACTIVE",
            type: "chip"
        };
        interactiveObjects.push(chipCore);

        group.add(chipGroup);

        // 3. Avatar 2: Robotics & AI Engineer
        characterEngineer = createBlockyCharacter({
            jacketColor: 0x0f172a,
            accentColor: 0x14b8a6,
            visorColor: 0x00f0ff,
            hasBackpack: true
        });
        characterEngineer.mesh.position.set(0, 0, 3);
        characterEngineer.mesh.rotation.y = 0.4;
        group.add(characterEngineer.mesh);

        characterEngineer.torso.userData = {
            title: "Robotics Engineer Avatar",
            desc: "Autonomous system designer maintaining quantum computing arrays in the Techfest world.",
            metric: "STATUS: COMPILING CODE",
            type: "engineer"
        };
        interactiveObjects.push(characterEngineer.torso);

        scene.add(group);
    }

    // --------------------------------------------------------------------------
    // 11. Zone 2: Creator Zone (Floating Prisms & Tech Creator)
    // --------------------------------------------------------------------------
    let creativePrisms = [];

    function buildZone2Creator() {
        const group = new THREE.Group();
        group.position.set(18, 4, -70);

        // Floating Creative Geometries
        const geometries = [
            new THREE.IcosahedronGeometry(1.5, 0),
            new THREE.DodecahedronGeometry(1.4, 0),
            new THREE.OctahedronGeometry(1.6, 0)
        ];

        for (let i = 0; i < 5; i++) {
            const geo = geometries[i % geometries.length];
            const mat = (i % 2 === 0) ? materials.goldEmissive : materials.cyanEmissive;
            const prism = new THREE.Mesh(geo, mat);
            
            prism.position.set(
                (i - 2) * 3.5,
                Math.sin(i * 1.2) * 2 + 3,
                (Math.random() - 0.5) * 4
            );
            prism.rotation.set(Math.random(), Math.random(), 0);
            prism.castShadow = true;

            prism.userData = {
                title: `Creative Geometry #${i + 1}`,
                desc: "Procedurally generated 3D shape responding to interactive design shaders.",
                metric: "HARMONIC INDEX: " + (0.92 + i * 0.02).toFixed(2),
                type: "prism"
            };
            interactiveObjects.push(prism);
            creativePrisms.push(prism);

            group.add(prism);
        }

        // Avatar 3: Playful Tech Creator
        characterCreator = createBlockyCharacter({
            jacketColor: 0x1e1b4b,
            accentColor: 0xe6c894,
            visorColor: 0x14b8a6,
            hasHeadphones: true
        });
        characterCreator.mesh.position.set(-2, 0, 2);
        characterCreator.mesh.rotation.y = -0.5;
        group.add(characterCreator.mesh);

        scene.add(group);
    }

    // --------------------------------------------------------------------------
    // 12. Zone 3: Gaming Zone (Arcade Energy Core)
    // --------------------------------------------------------------------------
    let arcadeCoreMesh;

    function buildZone3Gaming() {
        const group = new THREE.Group();
        group.position.set(-14, 3, -110);

        // Futuristic Cyber Controller Arcade Orb
        const arcadeGroup = new THREE.Group();
        
        const coreGeo = new THREE.OctahedronGeometry(2.5, 2);
        arcadeCoreMesh = new THREE.Mesh(coreGeo, materials.cyanEmissive);
        arcadeCoreMesh.castShadow = true;
        arcadeGroup.add(arcadeCoreMesh);

        // Orbital Energy Ring
        const ringGeo = new THREE.TorusGeometry(3.8, 0.15, 16, 60);
        const energyRing = new THREE.Mesh(ringGeo, materials.goldEmissive);
        energyRing.rotation.x = Math.PI / 4;
        arcadeGroup.add(energyRing);

        arcadeCoreMesh.userData = {
            title: "Cyber Arcade Core",
            desc: "Ultra-low latency real-time gaming node processing 240 FPS spatial rendering.",
            metric: "PING: 0.4 ms",
            type: "arcade"
        };
        interactiveObjects.push(arcadeCoreMesh);

        group.add(arcadeGroup);
        scene.add(group);
    }

    // --------------------------------------------------------------------------
    // 13. Zone 4: Future Horizon (Monoliths & Warp Portal)
    // --------------------------------------------------------------------------
    function buildZone4Future() {
        const group = new THREE.Group();
        group.position.set(0, 4, -160);

        // Background Monolithic Spires
        for (let i = -3; i <= 3; i++) {
            if (i === 0) continue; // Leave middle open for portal
            const height = 25 + Math.abs(i) * 6;
            const spire = new THREE.Mesh(new THREE.BoxGeometry(4, height, 4), materials.graphiteDark);
            spire.position.set(i * 12, height / 2 - 4, -20);
            spire.castShadow = true;
            group.add(spire);

            // Glowing Spire Cap Light
            const cap = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.8, 4.1), materials.cyanEmissive);
            cap.position.set(i * 12, height - 4, -20);
            group.add(cap);
        }

        // Giant Energy Warp Ring Portal
        const portalRing = new THREE.Mesh(new THREE.TorusGeometry(8, 0.4, 24, 100), materials.goldEmissive);
        portalRing.position.set(0, 8, -10);
        group.add(portalRing);

        portalRing.userData = {
            title: "Warp Energy Portal",
            desc: "High-dimensional gateway connecting future computing networks.",
            metric: "DIMENSION: 4TH SHIFT",
            type: "portal"
        };
        interactiveObjects.push(portalRing);

        // Avatar 1: Futuristic Explorer
        characterExplorer = createBlockyCharacter({
            jacketColor: 0x06080d,
            accentColor: 0x00f0ff,
            visorColor: 0x00f0ff,
            hasBackpack: false
        });
        characterExplorer.mesh.position.set(4, 0, 2);
        characterExplorer.mesh.rotation.y = -0.3;
        group.add(characterExplorer.mesh);

        scene.add(group);
    }

    // --------------------------------------------------------------------------
    // 14. Zone 5: Final Stage Platform (TECHFEST Grand Finale)
    // --------------------------------------------------------------------------
    function buildZone5Stage() {
        const group = new THREE.Group();
        group.position.set(0, 0, -205);

        // Large Elevated Stage Platform
        const stageGeo = new THREE.CylinderGeometry(14, 16, 2, 32);
        const stageMesh = new THREE.Mesh(stageGeo, materials.graphiteDark);
        stageMesh.position.y = 1;
        stageMesh.receiveShadow = true;
        group.add(stageMesh);

        // Glowing Trim Ring
        const trimRing = new THREE.Mesh(new THREE.TorusGeometry(14.2, 0.2, 16, 60), materials.cyanEmissive);
        trimRing.rotation.x = Math.PI / 2;
        trimRing.position.y = 2;
        group.add(trimRing);

        // 4 Light Pillars surrounding the stage
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 18, 16), materials.tealMetal);
            pillar.position.set(Math.cos(angle) * 11, 10, Math.sin(angle) * 11);
            group.add(pillar);

            const pillarTop = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 16), materials.goldEmissive);
            pillarTop.position.set(Math.cos(angle) * 11, 19, Math.sin(angle) * 11);
            group.add(pillarTop);
        }

        scene.add(group);
    }

    // --------------------------------------------------------------------------
    // 15. Scroll Choreography & Interpolation Engine
    // --------------------------------------------------------------------------
    function updateScrollState() {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (totalHeight <= 0) return;

        targetScrollProgress = Math.min(Math.max(window.scrollY / totalHeight, 0), 1);
    }

    function updateCameraPath() {
        // Smoothly interpolate scrollProgress towards targetScrollProgress
        scrollProgress += (targetScrollProgress - scrollProgress) * 0.06;

        // Update UI Progress Bar Height
        if (progressBar) {
            progressBar.style.height = (scrollProgress * 100).toFixed(1) + '%';
        }

        // Map scrollProgress [0..1] onto 5 segment ranges across the 6 waypoints
        const segmentCount = zoneWaypoints.length - 1;
        const scaledProgress = scrollProgress * segmentCount;
        const index = Math.floor(scaledProgress);
        const t = scaledProgress - index;

        let p1, p2, l1, l2;

        if (index >= segmentCount) {
            p1 = zoneWaypoints[segmentCount].pos;
            p2 = zoneWaypoints[segmentCount].pos;
            l1 = zoneWaypoints[segmentCount].lookAt;
            l2 = zoneWaypoints[segmentCount].lookAt;
        } else {
            p1 = zoneWaypoints[index].pos;
            p2 = zoneWaypoints[index + 1].pos;
            l1 = zoneWaypoints[index].lookAt;
            l2 = zoneWaypoints[index + 1].lookAt;
        }

        // Smooth cubic ease for segment transition
        const easeT = t * t * (3 - 2 * t);

        const targetPos = new THREE.Vector3().lerpVectors(p1, p2, easeT);
        const targetLook = new THREE.Vector3().lerpVectors(l1, l2, easeT);

        // Add subtle mouse parallax offset to camera position
        targetPos.x += targetMouse.x * 1.5;
        targetPos.y += targetMouse.y * 1.0;

        currentCamPos.lerp(targetPos, 0.08);
        currentLookAt.lerp(targetLook, 0.08);

        camera.position.copy(currentCamPos);
        camera.lookAt(currentLookAt);

        // Update Active Nav Node UI
        const currentZoneIndex = Math.min(Math.round(scaledProgress), 5);
        updateActiveUI(currentZoneIndex);
    }

    function updateActiveUI(zoneIndex) {
        navLinks.forEach((link, i) => {
            if (i === zoneIndex) link.classList.add('active');
            else link.classList.remove('active');
        });

        trackNodes.forEach((node, i) => {
            if (i === zoneIndex) node.classList.add('active');
            else node.classList.remove('active');
        });
    }

    // --------------------------------------------------------------------------
    // 16. Raycasting & 3D Hover/Click Interaction
    // --------------------------------------------------------------------------
    function updateRaycasting() {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(interactiveObjects, true);

        if (intersects.length > 0) {
            const hit = intersects[0].object;
            const data = hit.userData;

            if (hoveredObject !== hit) {
                // Reset previous hover object
                if (hoveredObject) resetHoverState(hoveredObject);

                hoveredObject = hit;
                applyHoverState(hit, data);
            }
        } else {
            if (hoveredObject) {
                resetHoverState(hoveredObject);
                hoveredObject = null;
            }
        }
    }

    function applyHoverState(mesh, data) {
        document.body.classList.add('cursor-hover');
        
        // Scale bump animation using GSAP
        gsap.to(mesh.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.3 });

        if (mesh.material && mesh.material.emissiveIntensity !== undefined) {
            gsap.to(mesh.material, { emissiveIntensity: 2.5, duration: 0.3 });
        }

        // Show HUD Tooltip
        if (data && data.title) {
            hudTitle.textContent = data.title;
            hudDesc.textContent = data.desc;
            hudMetric.textContent = data.metric;
            hudTooltip.classList.remove('hidden');
        }

        // Play subtle hover sound blip if audio is on
        playSynthSound(600, 0.05);
    }

    function resetHoverState(mesh) {
        document.body.classList.remove('cursor-hover');
        gsap.to(mesh.scale, { x: 1.0, y: 1.0, z: 1.0, duration: 0.3 });

        if (mesh.material && mesh.material.emissiveIntensity !== undefined) {
            gsap.to(mesh.material, { emissiveIntensity: 1.2, duration: 0.3 });
        }

        hudTooltip.classList.add('hidden');
    }

    // --------------------------------------------------------------------------
    // 17. Procedural Web Audio API Synthesizer
    // --------------------------------------------------------------------------
    function initAudio() {
        if (!audioContext) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioContext = new AudioContext();
        }

        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
    }

    function toggleAudio() {
        initAudio();
        isAudioOn = !isAudioOn;

        if (isAudioOn) {
            soundToggle.classList.add('active');
            soundToggle.querySelector('.audio-label').textContent = 'AUDIO ON';
            startAmbientDrone();
            playSynthSound(880, 0.1);
        } else {
            soundToggle.classList.remove('active');
            soundToggle.querySelector('.audio-label').textContent = 'AUDIO OFF';
            stopAmbientDrone();
        }
    }

    function startAmbientDrone() {
        if (!audioContext || ambientOscillator) return;
        ambientOscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        ambientOscillator.type = 'sine';
        ambientOscillator.frequency.setValueAtTime(55, audioContext.currentTime); // Low A hum
        gain.gain.setValueAtTime(0.04, audioContext.currentTime);

        ambientOscillator.connect(gain);
        gain.connect(audioContext.destination);
        ambientOscillator.start();
    }

    function stopAmbientDrone() {
        if (ambientOscillator) {
            ambientOscillator.stop();
            ambientOscillator = null;
        }
    }

    function playSynthSound(freq, duration) {
        if (!isAudioOn || !audioContext) return;
        try {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, audioContext.currentTime);

            gain.gain.setValueAtTime(0.05, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

            osc.connect(gain);
            gain.connect(audioContext.destination);

            osc.start();
            osc.stop(audioContext.currentTime + duration);
        } catch (e) {
            // Ignore audio errors gracefully
        }
    }

    // --------------------------------------------------------------------------
    // 18. Custom Cursor Smoothing Loop
    // --------------------------------------------------------------------------
    function updateCustomCursor() {
        if (!cursorDot || !cursorRing) return;

        cursorCoords.x += (targetMouse.x * (window.innerWidth / 2) + window.innerWidth / 2 - cursorCoords.x) * 0.2;
        cursorCoords.y += (-targetMouse.y * (window.innerHeight / 2) + window.innerHeight / 2 - cursorCoords.y) * 0.2;

        cursorCoords.ringX += (cursorCoords.x - cursorCoords.ringX) * 0.15;
        cursorCoords.ringY += (cursorCoords.y - cursorCoords.ringY) * 0.15;

        cursorDot.style.transform = `translate(${cursorCoords.x}px, ${cursorCoords.y}px) translate(-50%, -50%)`;
        cursorRing.style.transform = `translate(${cursorCoords.ringX}px, ${cursorCoords.ringY}px) translate(-50%, -50%)`;
    }

    // --------------------------------------------------------------------------
    // 19. Main Animation Loop
    // --------------------------------------------------------------------------
    function animate() {
        requestAnimationFrame(animate);

        const elapsedTime = clock.getElapsedTime();

        // 1. Rotate Energy Core (Zone 0)
        if (energyCoreGroup) {
            energyCoreGroup.rotation.y = elapsedTime * 0.3;
            if (innerPlasmaOrb) {
                innerPlasmaOrb.rotation.x = elapsedTime * 0.5;
                innerPlasmaOrb.position.y = Math.sin(elapsedTime * 2) * 0.2;
            }
        }

        // 2. Animate Creative Prisms (Zone 2)
        creativePrisms.forEach((prism, i) => {
            prism.rotation.x = elapsedTime * (0.4 + i * 0.1);
            prism.rotation.y = elapsedTime * (0.3 + i * 0.1);
            prism.position.y = Math.sin(elapsedTime * 1.5 + i) * 0.5 + 3;
        });

        // 3. Animate Arcade Core (Zone 3)
        if (arcadeCoreMesh) {
            arcadeCoreMesh.rotation.y = elapsedTime * 0.8;
            arcadeCoreMesh.rotation.z = Math.sin(elapsedTime) * 0.2;
        }

        // 4. Character Idle Animations
        if (characterEngineer) {
            characterEngineer.mesh.position.y = Math.sin(elapsedTime * 2) * 0.15;
            characterEngineer.head.rotation.y = Math.sin(elapsedTime * 1.2) * 0.2;
            characterEngineer.armR.rotation.x = Math.sin(elapsedTime * 3) * 0.3 - 0.5; // Typing gesture
        }

        if (characterCreator) {
            characterCreator.mesh.position.y = Math.sin(elapsedTime * 2.5) * 0.18;
            characterCreator.head.rotation.z = Math.sin(elapsedTime * 1.5) * 0.1;
        }

        if (characterExplorer) {
            characterExplorer.mesh.position.y = Math.sin(elapsedTime * 1.8) * 0.12;
            characterExplorer.head.rotation.y = Math.sin(elapsedTime * 0.8) * 0.25;
        }

        // 5. Update Particles, Camera & Raycaster
        updateParticles();
        updateCameraPath();
        updateRaycasting();
        updateCustomCursor();

        renderer.render(scene, camera);
    }

    // --------------------------------------------------------------------------
    // 20. Event Listeners & Interactions
    // --------------------------------------------------------------------------
    function initEvents() {
        // Mouse Move
        window.addEventListener('mousemove', (e) => {
            targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

            mouse.x = targetMouse.x;
            mouse.y = targetMouse.y;
        });

        // Scroll
        window.addEventListener('scroll', updateScrollState, { passive: true });

        // Window Resize
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // Audio Toggle
        if (soundToggle) {
            soundToggle.addEventListener('click', toggleAudio);
        }

        // Navigation Link Clicks
        navLinks.forEach((link) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('href');
                const targetSec = document.querySelector(targetId);
                if (targetSec) {
                    targetSec.scrollIntoView({ behavior: 'smooth' });
                    playSynthSound(750, 0.1);
                }
            });
        });

        // Track Node Clicks
        trackNodes.forEach((node) => {
            node.addEventListener('click', () => {
                const idx = parseInt(node.getAttribute('data-index'), 10);
                const sections = document.querySelectorAll('.story-section');
                if (sections[idx]) {
                    sections[idx].scrollIntoView({ behavior: 'smooth' });
                    playSynthSound(750, 0.1);
                }
            });
        });

        // CTA Buttons
        const btnExplore = document.getElementById('btn-explore');
        const btnEnter = document.getElementById('btn-enter');
        const btnReplay = document.getElementById('btn-replay');

        if (btnExplore) {
            btnExplore.addEventListener('click', () => {
                const innovationSec = document.getElementById('innovation');
                if (innovationSec) innovationSec.scrollIntoView({ behavior: 'smooth' });
                playSynthSound(880, 0.15);
            });
        }

        if (btnEnter) {
            btnEnter.addEventListener('click', () => {
                const innovationSec = document.getElementById('innovation');
                if (innovationSec) innovationSec.scrollIntoView({ behavior: 'smooth' });
                playSynthSound(900, 0.15);
            });
        }

        if (btnReplay) {
            btnReplay.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                playSynthSound(1000, 0.2);
            });
        }

        // Click on 3D objects
        window.addEventListener('click', () => {
            if (hoveredObject) {
                playSynthSound(1200, 0.15);
                
                // Color pulse wave on click
                if (hoveredObject.material && hoveredObject.material.color) {
                    const originalHex = hoveredObject.material.color.getHex();
                    hoveredObject.material.color.setHex(0xffffff);
                    setTimeout(() => {
                        hoveredObject.material.color.setHex(originalHex);
                    }, 150);
                }
            }
        });
    }

    // --------------------------------------------------------------------------
    // 21. Startup Initialization
    // --------------------------------------------------------------------------
    window.addEventListener('DOMContentLoaded', () => {
        initScene();
        initEvents();
        updateScrollState();
        animate();
    });

})();
