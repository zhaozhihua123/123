class Game {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.mario = null;
        this.ground = null;
        this.obstacles = [];
        this.coins = [];
        this.enemies = [];
        this.particles = [];
        this.score = 0;
        this.lives = 3;
        this.time = 400;
        this.gameState = 'start';
        this.keys = {};
        this.animationId = null;
        this.clock = new THREE.Clock();
        this.audioContext = null;
        this.bgmOscillator = null;
        this.bgmGain = null;
        
        this.gravity = -0.08;
        this.jumpForce = 1.5;
        this.moveSpeed = 0.08;
        this.sprintSpeed = 0.12;
        this.maxFallSpeed = -0.15;
        
        this.init();
        this.createLevel();
        this.setupEventListeners();
        this.animate();
    }
    
    init() {
        const canvas = document.getElementById('canvas');
        
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);
        this.scene.fog = new THREE.Fog(0x87CEEB, 20, 60);
        
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 8, 12);
        this.camera.lookAt(0, 3, 0);
        
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 100;
        directionalLight.shadow.camera.left = -30;
        directionalLight.shadow.camera.right = 30;
        directionalLight.shadow.camera.top = 30;
        directionalLight.shadow.camera.bottom = -30;
        this.scene.add(directionalLight);
        
        const skyGeometry = new THREE.SphereGeometry(1000, 32, 32);
        const skyMaterial = new THREE.MeshBasicMaterial({
            color: 0x87CEEB,
            side: THREE.BackSide
        });
        const sky = new THREE.Mesh(skyGeometry, skyMaterial);
        this.scene.add(sky);
        
        this.createClouds();
    }
    
    createClouds() {
        const cloudGeometry = new THREE.SphereGeometry(1, 8, 8);
        const cloudMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
        
        const cloudPositions = [
            [-20, 15, -10], [-5, 12, -5], [10, 18, 0], [25, 14, 5],
            [-30, 20, 10], [15, 16, -15], [-10, 13, 15], [35, 17, -20]
        ];
        
        cloudPositions.forEach(pos => {
            const cloud = new THREE.Group();
            for (let i = 0; i < 5; i++) {
                const part = new THREE.Mesh(cloudGeometry, cloudMaterial);
                part.position.set(
                    (Math.random() - 0.5) * 3,
                    Math.random() * 0.5,
                    (Math.random() - 0.5) * 2
                );
                part.scale.set(1 + Math.random(), 0.8 + Math.random(), 1 + Math.random());
                cloud.add(part);
            }
            cloud.position.set(...pos);
            this.scene.add(cloud);
        });
    }
    
    createMario() {
        this.mario = new THREE.Group();
        
        const bodyGeometry = new THREE.BoxGeometry(0.8, 1.2, 0.6);
        const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0xFF0000 });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 1.8;
        body.castShadow = true;
        body.receiveShadow = true;
        this.mario.add(body);
        
        const headGeometry = new THREE.SphereGeometry(0.5, 16, 16);
        const headMaterial = new THREE.MeshLambertMaterial({ color: 0xFFCC99 });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 3;
        head.castShadow = true;
        head.receiveShadow = true;
        this.mario.add(head);
        
        const hatGeometry = new THREE.CylinderGeometry(0.45, 0.55, 0.3, 16);
        const hatMaterial = new THREE.MeshLambertMaterial({ color: 0xFF0000 });
        const hat = new THREE.Mesh(hatGeometry, hatMaterial);
        hat.position.y = 3.5;
        hat.castShadow = true;
        this.mario.add(hat);
        
        const hatBrimGeometry = new THREE.TorusGeometry(0.55, 0.1, 8, 16);
        const hatBrim = new THREE.Mesh(hatBrimGeometry, hatMaterial);
        hatBrim.position.y = 3.35;
        hatBrim.rotation.x = Math.PI / 2;
        this.mario.add(hatBrim);
        
        const eyeGeometry = new THREE.SphereGeometry(0.1, 8, 8);
        const eyeMaterial = new THREE.MeshLambertMaterial({ color: 0x000000 });
        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-0.2, 3.2, 0.4);
        this.mario.add(leftEye);
        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        rightEye.position.set(0.2, 3.2, 0.4);
        this.mario.add(rightEye);
        
        const mustacheGeometry = new THREE.TorusGeometry(0.3, 0.08, 4, 16);
        const mustacheMaterial = new THREE.MeshLambertMaterial({ color: 0x333333 });
        const mustache = new THREE.Mesh(mustacheGeometry, mustacheMaterial);
        mustache.position.set(0, 2.8, 0.45);
        mustache.rotation.x = -Math.PI / 4;
        this.mario.add(mustache);
        
        const armGeometry = new THREE.BoxGeometry(0.3, 0.8, 0.3);
        const armMaterial = new THREE.MeshLambertMaterial({ color: 0xFFCC99 });
        const leftArm = new THREE.Mesh(armGeometry, armMaterial);
        leftArm.position.set(-0.7, 2, 0);
        leftArm.castShadow = true;
        this.mario.add(leftArm);
        const rightArm = new THREE.Mesh(armGeometry, armMaterial);
        rightArm.position.set(0.7, 2, 0);
        rightArm.castShadow = true;
        this.mario.add(rightArm);
        
        const legGeometry = new THREE.BoxGeometry(0.4, 0.9, 0.4);
        const legMaterial = new THREE.MeshLambertMaterial({ color: 0x0000FF });
        const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
        leftLeg.position.set(-0.3, 0.8, 0);
        leftLeg.castShadow = true;
        this.mario.add(leftLeg);
        const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
        rightLeg.position.set(0.3, 0.8, 0);
        rightLeg.castShadow = true;
        this.mario.add(rightLeg);
        
        const shoeGeometry = new THREE.BoxGeometry(0.45, 0.25, 0.5);
        const shoeMaterial = new THREE.MeshLambertMaterial({ color: 0x000000 });
        const leftShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
        leftShoe.position.set(-0.3, 0.25, 0);
        this.mario.add(leftShoe);
        const rightShoe = new THREE.Mesh(shoeGeometry, shoeMaterial);
        rightShoe.position.set(0.3, 0.25, 0);
        this.mario.add(rightShoe);
        
        this.mario.position.set(0, 0, 0);
        this.mario.velocity = new THREE.Vector3(0, 0, 0);
        this.mario.isJumping = false;
        this.mario.isRunning = false;
        this.mario.rotation.y = 0;
        
        this.scene.add(this.mario);
    }
    
    createLevel() {
        const groundGeometry = new THREE.PlaneGeometry(200, 200);
        const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x567d46 });
        this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.receiveShadow = true;
        this.scene.add(this.ground);
        
        this.createGrass();
        this.createBricks();
        this.createPipes();
        this.createCoins();
        this.createEnemies();
        this.createMario();
    }
    
    createGrass() {
        const grassGeometry = new THREE.CylinderGeometry(0.1, 0.05, 0.5, 8);
        const grassMaterial = new THREE.MeshLambertMaterial({ color: 0x7cb342 });
        
        const grassCount = 500;
        const instancedMesh = new THREE.InstancedMesh(grassGeometry, grassMaterial, grassCount);
        
        const dummy = new THREE.Object3D();
        const matrix = new THREE.Matrix4();
        
        for (let i = 0; i < grassCount; i++) {
            const x = (Math.random() - 0.5) * 100;
            const z = (Math.random() - 0.5) * 100;
            
            dummy.position.set(x, 0.25, z);
            dummy.rotation.y = Math.random() * Math.PI * 2;
            dummy.scale.set(
                0.5 + Math.random() * 0.5,
                0.5 + Math.random() * 0.5,
                0.5 + Math.random() * 0.5
            );
            
            dummy.updateMatrix();
            instancedMesh.setMatrixAt(i, dummy.matrix);
        }
        
        instancedMesh.castShadow = true;
        this.scene.add(instancedMesh);
    }
    
    createBricks() {
        const brickMaterial = new THREE.MeshLambertMaterial({ color: 0xD2691E });
        
        const brickPositions = [
            { x: 5, z: 0, width: 3, height: 2 },
            { x: 12, z: -2, width: 2, height: 3 },
            { x: 18, z: 0, width: 4, height: 1 },
            { x: 25, z: 2, width: 2, height: 4 },
            { x: 32, z: -1, width: 3, height: 2 },
            { x: 38, z: 0, width: 5, height: 1 },
            { x: 45, z: -2, width: 2, height: 3 },
            { x: 52, z: 1, width: 3, height: 2 },
            { x: 58, z: 0, width: 4, height: 1 },
            { x: 65, z: -1, width: 2, height: 4 },
            { x: 72, z: 0, width: 3, height: 2 },
            { x: 78, z: 2, width: 5, height: 1 },
            { x: 85, z: -2, width: 2, height: 3 },
            { x: 92, z: 0, width: 3, height: 2 },
            { x: 98, z: 0, width: 2, height: 5 }
        ];
        
        brickPositions.forEach(pos => {
            for (let w = 0; w < pos.width; w++) {
                for (let h = 0; h < pos.height; h++) {
                    const brickGeometry = new THREE.BoxGeometry(1, 0.5, 1);
                    const brick = new THREE.Mesh(brickGeometry, brickMaterial);
                    brick.position.set(
                        pos.x + w,
                        0.5 + h * 0.5,
                        pos.z
                    );
                    brick.castShadow = true;
                    brick.receiveShadow = true;
                    brick.userData = { type: 'brick' };
                    this.obstacles.push(brick);
                    this.scene.add(brick);
                }
            }
        });
        
        const questionMaterial = new THREE.MeshLambertMaterial({ color: 0xFFD700 });
        const questionPositions = [
            { x: 8, z: 0 },
            { x: 22, z: -2 },
            { x: 35, z: 2 },
            { x: 48, z: -2 },
            { x: 55, z: 1 },
            { x: 68, z: -1 },
            { x: 75, z: 0 },
            { x: 88, z: -2 }
        ];
        
        questionPositions.forEach(pos => {
            const blockGeometry = new THREE.BoxGeometry(1, 1, 1);
            const block = new THREE.Mesh(blockGeometry, questionMaterial);
            block.position.set(pos.x, 1, pos.z);
            block.castShadow = true;
            block.receiveShadow = true;
            block.userData = { type: 'question', hit: false };
            
            const questionGeometry = new THREE.CircleGeometry(0.3, 16);
            const questionMaterialInner = new THREE.MeshBasicMaterial({ color: 0x000000 });
            const question = new THREE.Mesh(questionGeometry, questionMaterialInner);
            question.position.set(0, 0, 0.51);
            question.scale.set(0, 1, 1);
            
            const letter = document.createElement('div');
            letter.textContent = '?';
            letter.style.fontSize = '40px';
            letter.style.fontWeight = 'bold';
            letter.style.color = '#000';
            letter.style.position = 'absolute';
            letter.style.left = '50%';
            letter.style.top = '50%';
            letter.style.transform = 'translate(-50%, -50%)';
            
            this.obstacles.push(block);
            this.scene.add(block);
        });
        
        const platformMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
        const platformPositions = [
            { x: 15, z: 5, width: 4, height: 3 },
            { x: 28, z: -5, width: 3, height: 4 },
            { x: 40, z: 5, width: 5, height: 2 },
            { x: 55, z: -5, width: 4, height: 3 },
            { x: 70, z: 5, width: 3, height: 4 },
            { x: 82, z: -5, width: 5, height: 2 },
            { x: 95, z: 5, width: 4, height: 3 }
        ];
        
        platformPositions.forEach(pos => {
            for (let w = 0; w < pos.width; w++) {
                const platformGeometry = new THREE.BoxGeometry(1, 0.3, 1);
                const platform = new THREE.Mesh(platformGeometry, platformMaterial);
                platform.position.set(
                    pos.x + w,
                    pos.height,
                    pos.z
                );
                platform.castShadow = true;
                platform.receiveShadow = true;
                platform.userData = { type: 'platform' };
                this.obstacles.push(platform);
                this.scene.add(platform);
            }
        });
    }
    
    createPipes() {
        const pipeMaterial = new THREE.MeshLambertMaterial({ color: 0x228B22 });
        const pipeRimMaterial = new THREE.MeshLambertMaterial({ color: 0x32CD32 });
        
        const pipePositions = [
            { x: 10, z: 0, height: 2 },
            { x: 25, z: 2, height: 3 },
            { x: 40, z: -2, height: 2 },
            { x: 55, z: 0, height: 4 },
            { x: 70, z: -1, height: 2 },
            { x: 85, z: 2, height: 3 },
            { x: 95, z: -2, height: 2 }
        ];
        
        pipePositions.forEach(pos => {
            const pipeGroup = new THREE.Group();
            
            for (let h = 0; h < pos.height; h++) {
                const pipeGeometry = new THREE.CylinderGeometry(0.6, 0.6, 1, 16);
                const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
                pipe.position.y = h + 0.5;
                pipe.castShadow = true;
                pipe.receiveShadow = true;
                pipeGroup.add(pipe);
            }
            
            const rimGeometry = new THREE.CylinderGeometry(0.7, 0.6, 0.2, 16);
            const rim = new THREE.Mesh(rimGeometry, pipeRimMaterial);
            rim.position.y = pos.height;
            pipeGroup.add(rim);
            
            pipeGroup.position.set(pos.x, 0, pos.z);
            pipeGroup.userData = { type: 'pipe' };
            this.obstacles.push(pipeGroup);
            this.scene.add(pipeGroup);
        });
    }
    
    createCoins() {
        const coinGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 16);
        const coinMaterial = new THREE.MeshLambertMaterial({ color: 0xFFD700 });
        
        const coinPositions = [
            { x: 6, z: 0, y: 3 },
            { x: 7, z: 0, y: 3 },
            { x: 8, z: 0, y: 3 },
            { x: 14, z: 5, y: 4 },
            { x: 15, z: 5, y: 4 },
            { x: 16, z: 5, y: 4 },
            { x: 22, z: -2, y: 2 },
            { x: 29, z: -5, y: 5 },
            { x: 30, z: -5, y: 5 },
            { x: 35, z: 2, y: 5 },
            { x: 36, z: 2, y: 5 },
            { x: 42, z: 5, y: 3 },
            { x: 43, z: 5, y: 3 },
            { x: 44, z: 5, y: 3 },
            { x: 50, z: -2, y: 4 },
            { x: 57, z: 1, y: 3 },
            { x: 58, z: 1, y: 3 },
            { x: 67, z: -1, y: 5 },
            { x: 68, z: -1, y: 5 },
            { x: 74, z: 0, y: 3 },
            { x: 84, z: 5, y: 3 },
            { x: 85, z: 5, y: 3 },
            { x: 86, z: 5, y: 3 },
            { x: 87, z: -2, y: 4 },
            { x: 94, z: 5, y: 4 },
            { x: 95, z: 5, y: 4 },
            { x: 96, z: 5, y: 4 }
        ];
        
        coinPositions.forEach(pos => {
            const coin = new THREE.Mesh(coinGeometry, coinMaterial);
            coin.position.set(pos.x, pos.y, pos.z);
            coin.rotation.x = Math.PI / 2;
            coin.castShadow = true;
            coin.userData = { 
                type: 'coin', 
                collected: false,
                originalY: pos.y,
                floatOffset: Math.random() * Math.PI * 2
            };
            this.coins.push(coin);
            this.scene.add(coin);
        });
    }
    
    createEnemies() {
        const goombaPositions = [
            { x: 15, z: 0, direction: 1 },
            { x: 28, z: -2, direction: -1 },
            { x: 42, z: 0, direction: 1 },
            { x: 58, z: -1, direction: -1 },
            { x: 75, z: 0, direction: 1 },
            { x: 88, z: -2, direction: -1 },
            { x: 95, z: 0, direction: 1 }
        ];
        
        goombaPositions.forEach(pos => {
            const goomba = new THREE.Group();
            
            const bodyGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
            const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
            const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
            body.position.y = 0.4;
            body.castShadow = true;
            body.receiveShadow = true;
            goomba.add(body);
            
            const eyeGeometry = new THREE.SphereGeometry(0.15, 8, 8);
            const eyeMaterial = new THREE.MeshLambertMaterial({ color: 0xFFFFFF });
            const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
            leftEye.position.set(-0.2, 0.7, 0.35);
            goomba.add(leftEye);
            const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
            rightEye.position.set(0.2, 0.7, 0.35);
            goomba.add(rightEye);
            
            const pupilGeometry = new THREE.SphereGeometry(0.08, 8, 8);
            const pupilMaterial = new THREE.MeshLambertMaterial({ color: 0x000000 });
            const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
            leftPupil.position.set(-0.2, 0.7, 0.42);
            goomba.add(leftPupil);
            const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
            rightPupil.position.set(0.2, 0.7, 0.42);
            goomba.add(rightPupil);
            
            goomba.position.set(pos.x, 0, pos.z);
            goomba.userData = { 
                type: 'goomba', 
                direction: pos.direction,
                speed: 0.03,
                alive: true,
                startX: pos.x
            };
            this.enemies.push(goomba);
            this.scene.add(goomba);
        });
        
        const koopaPositions = [
            { x: 22, z: 0, direction: 1 },
            { x: 48, z: -2, direction: -1 },
            { x: 65, z: 0, direction: 1 },
            { x: 82, z: -2, direction: -1 }
        ];
        
        koopaPositions.forEach(pos => {
            const koopa = new THREE.Group();
            
            const shellGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.6, 16);
            const shellMaterial = new THREE.MeshLambertMaterial({ color: 0x4169E1 });
            const shell = new THREE.Mesh(shellGeometry, shellMaterial);
            shell.position.y = 0.5;
            shell.rotation.z = Math.PI / 2;
            shell.castShadow = true;
            shell.receiveShadow = true;
            koopa.add(shell);
            
            const headGeometry = new THREE.SphereGeometry(0.3, 16, 16);
            const headMaterial = new THREE.MeshLambertMaterial({ color: 0xFFCC99 });
            const head = new THREE.Mesh(headGeometry, headMaterial);
            head.position.set(0, 0.7, 0.35);
            koopa.add(head);
            
            const eyeKGeometry = new THREE.SphereGeometry(0.1, 8, 8);
            const eyeKM = new THREE.MeshLambertMaterial({ color: 0xFFFFFF });
            const leftEyeK = new THREE.Mesh(eyeKGeometry, eyeKM);
            leftEyeK.position.set(-0.15, 0.8, 0.55);
            koopa.add(leftEyeK);
            const rightEyeK = new THREE.Mesh(eyeKGeometry, eyeKM);
            rightEyeK.position.set(0.15, 0.8, 0.55);
            koopa.add(rightEyeK);
            
            koopa.position.set(pos.x, 0, pos.z);
            koopa.userData = { 
                type: 'koopa', 
                direction: pos.direction,
                speed: 0.02,
                alive: true,
                inShell: false,
                startX: pos.x
            };
            this.enemies.push(koopa);
            this.scene.add(koopa);
        });
    }
    
    setupEventListeners() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'Space' || e.code === 'ArrowUp') {
                e.preventDefault();
                this.jump();
            }
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
        document.getElementById('start-btn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.restartGame();
        });
        
        document.getElementById('win-restart-btn').addEventListener('click', () => {
            this.restartGame();
        });
        
        const mobileButtons = ['btn-up', 'btn-down', 'btn-left', 'btn-right', 'btn-jump'];
        mobileButtons.forEach(btnId => {
            const btn = document.getElementById(btnId);
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.handleMobileInput(btnId, true);
            });
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.handleMobileInput(btnId, false);
            });
            btn.addEventListener('mousedown', () => {
                this.handleMobileInput(btnId, true);
            });
            btn.addEventListener('mouseup', () => {
                this.handleMobileInput(btnId, false);
            });
        });
    }
    
    handleMobileInput(btnId, pressed) {
        switch (btnId) {
            case 'btn-up':
                if (pressed) this.jump();
                break;
            case 'btn-down':
                this.keys['ArrowDown'] = pressed;
                break;
            case 'btn-left':
                this.keys['ArrowLeft'] = pressed;
                this.keys['KeyA'] = pressed;
                break;
            case 'btn-right':
                this.keys['ArrowRight'] = pressed;
                this.keys['KeyD'] = pressed;
                break;
            case 'btn-jump':
                if (pressed) this.jump();
                break;
        }
    }
    
    jump() {
        if (!this.mario.isJumping && this.gameState === 'playing') {
            this.mario.velocity.y = this.jumpForce;
            this.mario.isJumping = true;
            this.playSound('jump');
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.time = 400;
        this.mario.position.set(0, 0, 0);
        this.mario.velocity.set(0, 0, 0);
        this.mario.isJumping = false;
        
        document.getElementById('start-screen').style.display = 'none';
        document.getElementById('game-over-screen').style.display = 'none';
        document.getElementById('win-screen').style.display = 'none';
        this.updateUI();
        
        this.initAudio();
        this.playBGM();
    }
    
    restartGame() {
        this.scene.remove(this.mario);
        
        this.obstacles.forEach(obs => this.scene.remove(obs));
        this.obstacles = [];
        
        this.coins.forEach(coin => this.scene.remove(coin));
        this.coins = [];
        
        this.enemies.forEach(enemy => this.scene.remove(enemy));
        this.enemies = [];
        
        this.particles.forEach(p => this.scene.remove(p));
        this.particles = [];
        
        this.createLevel();
        this.startGame();
    }
    
    gameOver() {
        this.gameState = 'gameover';
        this.stopBGM();
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('game-over-screen').style.display = 'flex';
        this.playSound('gameover');
    }
    
    winGame() {
        this.gameState = 'win';
        this.stopBGM();
        document.getElementById('win-score').textContent = this.score;
        document.getElementById('win-screen').style.display = 'flex';
        this.playSound('win');
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('time').textContent = Math.floor(this.time);
        
        const lifeIcons = document.querySelectorAll('.life-icon');
        lifeIcons.forEach((icon, index) => {
            icon.style.opacity = index < this.lives ? 1 : 0.3;
        });
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        const delta = this.clock.getDelta();
        
        this.time -= delta;
        if (this.time <= 0) {
            this.lives--;
            this.time = 400;
            if (this.lives <= 0) {
                this.gameOver();
                return;
            }
            this.mario.position.set(0, 0, 0);
            this.mario.velocity.set(0, 0, 0);
            this.mario.isJumping = false;
        }
        
        this.updateMario();
        this.updateEnemies();
        this.updateCoins();
        this.updateCamera();
        this.checkCollisions();
        this.updateUI();
        
        if (this.mario.position.x >= 100) {
            this.winGame();
        }
        
        if (this.mario.position.y < -5) {
            this.lives--;
            if (this.lives <= 0) {
                this.gameOver();
            } else {
                this.mario.position.set(0, 5, 0);
                this.mario.velocity.set(0, 0, 0);
                this.mario.isJumping = false;
            }
        }
    }
    
    updateMario() {
        let speed = this.moveSpeed;
        if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) {
            speed = this.sprintSpeed;
            this.mario.isRunning = true;
        } else {
            this.mario.isRunning = false;
        }
        
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
            this.mario.position.x -= speed;
            this.mario.rotation.y = Math.PI;
            this.mario.isRunning = true;
        }
        if (this.keys['ArrowRight'] || this.keys['KeyD']) {
            this.mario.position.x += speed;
            this.mario.rotation.y = 0;
            this.mario.isRunning = true;
        }
        
        if (this.keys['ArrowDown'] || this.keys['KeyS']) {
            this.mario.position.z -= speed * 0.5;
        }
        
        this.mario.velocity.y += this.gravity;
        if (this.mario.velocity.y < this.maxFallSpeed) {
            this.mario.velocity.y = this.maxFallSpeed;
        }
        
        this.mario.position.y += this.mario.velocity.y;
        
        const legRotation = Math.sin(Date.now() * 0.01) * 0.5;
        if (this.mario.isRunning && !this.mario.isJumping) {
            this.mario.children[6].rotation.x = legRotation;
            this.mario.children[7].rotation.x = -legRotation;
            this.mario.children[4].rotation.x = legRotation * 0.5;
            this.mario.children[5].rotation.x = -legRotation * 0.5;
        } else if (!this.mario.isJumping) {
            this.mario.children[6].rotation.x = 0;
            this.mario.children[7].rotation.x = 0;
            this.mario.children[4].rotation.x = 0;
            this.mario.children[5].rotation.x = 0;
        }
        
        if (this.mario.isJumping) {
            this.mario.children[4].rotation.x = Math.PI / 3;
            this.mario.children[5].rotation.x = Math.PI / 3;
        }
    }
    
    updateEnemies() {
        this.enemies.forEach(enemy => {
            if (!enemy.userData.alive) return;
            
            const data = enemy.userData;
            
            if (data.type === 'goomba') {
                enemy.position.x += data.speed * data.direction;
                
                const patrolRadius = 5;
                if (enemy.position.x > data.startX + patrolRadius || 
                    enemy.position.x < data.startX - patrolRadius) {
                    data.direction *= -1;
                }
                
                enemy.rotation.y = data.direction > 0 ? 0 : Math.PI;
            }
            
            if (data.type === 'koopa') {
                enemy.position.x += data.speed * data.direction;
                
                const patrolRadius = 8;
                if (enemy.position.x > data.startX + patrolRadius || 
                    enemy.position.x < data.startX - patrolRadius) {
                    data.direction *= -1;
                }
                
                enemy.rotation.y = data.direction > 0 ? 0 : Math.PI;
            }
        });
    }
    
    updateCoins() {
        this.coins.forEach(coin => {
            if (!coin.userData.collected) {
                const time = Date.now() * 0.003;
                coin.position.y = coin.userData.originalY + Math.sin(time + coin.userData.floatOffset) * 0.1;
                coin.rotation.z += 0.05;
            }
        });
    }
    
    updateCamera() {
        const targetX = this.mario.position.x;
        const targetZ = this.mario.position.z + 12;
        
        this.camera.position.x += (targetX - this.camera.position.x) * 0.05;
        this.camera.position.z += (targetZ - this.camera.position.z) * 0.05;
        this.camera.position.y = Math.max(6, 8 - this.mario.velocity.y * 2);
        
        this.camera.lookAt(this.mario.position.x, this.mario.position.y + 2, this.mario.position.z);
    }
    
    checkCollisions() {
        const marioBox = new THREE.Box3().setFromObject(this.mario);
        
        let highestGround = 0;
        let onGround = false;
        
        this.obstacles.forEach(obs => {
            const obsBox = new THREE.Box3().setFromObject(obs);
            
            if (marioBox.intersectsBox(obsBox)) {
                const marioCenter = new THREE.Vector3();
                marioBox.getCenter(marioCenter);
                const obsCenter = new THREE.Vector3();
                obsBox.getCenter(obsCenter);
                
                const diff = new THREE.Vector3().subVectors(marioCenter, obsCenter);
                
                if (Math.abs(diff.x) > Math.abs(diff.y) && Math.abs(diff.x) > Math.abs(diff.z)) {
                    if (diff.x > 0) {
                        this.mario.position.x = obsBox.max.x + 0.4;
                    } else {
                        this.mario.position.x = obsBox.min.x - 0.4;
                    }
                    marioBox.setFromObject(this.mario);
                } else if (Math.abs(diff.z) > Math.abs(diff.y)) {
                    if (diff.z > 0) {
                        this.mario.position.z = obsBox.max.z + 0.3;
                    } else {
                        this.mario.position.z = obsBox.min.z - 0.3;
                    }
                    marioBox.setFromObject(this.mario);
                } else {
                    if (diff.y > 0) {
                        const groundY = obsBox.max.y + 0.6;
                        if (groundY > highestGround) {
                            highestGround = groundY;
                            onGround = true;
                        }
                        
                        if (obs.userData.type === 'question' && !obs.userData.hit) {
                            obs.userData.hit = true;
                            this.score += 100;
                            this.createParticles(obs.position, 0xFFD700);
                            obs.material.color.setHex(0xCCCCCC);
                        }
                    } else {
                        this.mario.position.y = obsBox.min.y - 1.2;
                        this.mario.velocity.y = 0;
                        marioBox.setFromObject(this.mario);
                    }
                }
            }
        });
        
        if (this.mario.velocity.y <= 0) {
            if (onGround && this.mario.position.y >= highestGround - 0.1) {
                this.mario.position.y = highestGround;
                this.mario.velocity.y = 0;
                this.mario.isJumping = false;
            } else if (this.mario.position.y <= 0.8) {
                this.mario.position.y = 0.8;
                this.mario.velocity.y = 0;
                this.mario.isJumping = false;
            }
        }
        
        this.coins.forEach(coin => {
            if (!coin.userData.collected) {
                const coinBox = new THREE.Box3().setFromObject(coin);
                
                if (marioBox.intersectsBox(coinBox)) {
                    coin.userData.collected = true;
                    coin.visible = false;
                    this.score += 200;
                    this.createParticles(coin.position, 0xFFD700);
                    this.playSound('coin');
                }
            }
        });
        
        this.enemies.forEach(enemy => {
            if (!enemy.userData.alive) return;
            
            const enemyBox = new THREE.Box3().setFromObject(enemy);
            
            if (marioBox.intersectsBox(enemyBox)) {
                const marioBottom = marioBox.min.y;
                const enemyTop = enemyBox.max.y;
                
                if (marioBottom < enemyTop + 0.2 && this.mario.velocity.y < 0) {
                    enemy.userData.alive = false;
                    enemy.visible = false;
                    this.score += enemy.userData.type === 'goomba' ? 100 : 200;
                    this.createParticles(enemy.position, 0xFF6347);
                    this.playSound('stomp');
                    
                    this.mario.velocity.y = 0.8;
                    this.mario.isJumping = true;
                } else {
                    this.lives--;
                    if (this.lives <= 0) {
                        this.gameOver();
                    } else {
                        this.mario.position.set(Math.max(0, this.mario.position.x - 5), 5, 0);
                        this.mario.velocity.set(0, 0, 0);
                        this.mario.isJumping = false;
                    }
                }
            }
        });
    }
    
    createParticles(position, color) {
        const particleGeometry = new THREE.SphereGeometry(0.1, 8, 8);
        const particleMaterial = new THREE.MeshLambertMaterial({ color });
        
        for (let i = 0; i < 10; i++) {
            const particle = new THREE.Mesh(particleGeometry, particleMaterial);
            particle.position.set(
                position.x + (Math.random() - 0.5) * 0.5,
                position.y + (Math.random() - 0.5) * 0.5,
                position.z + (Math.random() - 0.5) * 0.5
            );
            
            particle.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.05,
                    Math.random() * 0.05,
                    (Math.random() - 0.5) * 0.05
                ),
                life: 1
            };
            
            this.particles.push(particle);
            this.scene.add(particle);
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            particle.position.add(particle.userData.velocity);
            particle.userData.velocity.y += this.gravity * 0.5;
            particle.userData.life -= 0.02;
            particle.scale.setScalar(particle.userData.life);
            
            if (particle.userData.life <= 0) {
                this.scene.remove(particle);
                this.particles.splice(i, 1);
            }
        }
    }
    
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        this.update();
        this.updateParticles();
        this.renderer.render(this.scene, this.camera);
    }
    
    initAudio() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }
    
    playBGM() {
        if (!this.audioContext) return;
        
        this.stopBGM();
        
        const notes = [523.25, 587.33, 659.25, 523.25, 523.25, 587.33, 659.25, 523.25];
        let noteIndex = 0;
        
        const playNote = () => {
            if (this.gameState !== 'playing') return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.value = notes[noteIndex % notes.length];
            oscillator.type = 'triangle';
            
            gainNode.gain.setValueAtTime(0.05, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.2);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.2);
            
            noteIndex++;
            this.bgmIntervalId = setTimeout(playNote, 250);
        };
        
        playNote();
    }
    
    stopBGM() {
        if (this.bgmIntervalId) {
            clearTimeout(this.bgmIntervalId);
            this.bgmIntervalId = null;
        }
    }
    
    playSound(type) {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        switch (type) {
            case 'jump':
                oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(600, this.audioContext.currentTime + 0.1);
                oscillator.type = 'square';
                gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.15);
                break;
            case 'coin':
                oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.1);
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.2);
                break;
            case 'kill':
                oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(50, this.audioContext.currentTime + 0.3);
                oscillator.type = 'sawtooth';
                gainNode.gain.setValueAtTime(0.15, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.3);
                break;
            case 'stomp':
                oscillator.frequency.setValueAtTime(100, this.audioContext.currentTime);
                oscillator.type = 'square';
                gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.1);
                break;
            case 'gameover':
                oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.5);
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 1);
                break;
            case 'win':
                oscillator.frequency.setValueAtTime(523.25, this.audioContext.currentTime);
                setTimeout(() => {
                    const osc2 = this.audioContext.createOscillator();
                    const gain2 = this.audioContext.createGain();
                    osc2.connect(gain2);
                    gain2.connect(this.audioContext.destination);
                    osc2.frequency.value = 659.25;
                    osc2.type = 'sine';
                    gain2.gain.setValueAtTime(0.15, this.audioContext.currentTime);
                    gain2.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.3);
                    osc2.start(this.audioContext.currentTime);
                    osc2.stop(this.audioContext.currentTime + 0.3);
                }, 200);
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.15, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.3);
                break;
        }
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.5);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new Game();
});