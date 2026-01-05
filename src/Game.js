import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Weapon } from './Weapon.js';
import { Enemy } from './Enemy.js';

export class Game {
    constructor() {
        this.app = document.getElementById('app');
        this.instructions = document.getElementById('instructions');

        // UI Elements
        this.ammoDisplay = document.getElementById('ammo');
        this.healthDisplay = document.getElementById('health');

        // Player Stats
        this.health = 100;
        this.isDead = false;

        // Flags
        this.isLocked = false;

        // Time
        this.clock = new THREE.Clock();

        this.init();
        this.setupInputs();
        this.createScene();
        this.animate();
    }

    init() {
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.app.appendChild(this.renderer.domElement);

        // Camera
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.y = 1.6; // Eye height
        this.scene = new THREE.Scene(); // Create scene BEFORE adding camera
        this.scene.add(this.camera);

        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
        this.scene.fog = new THREE.Fog(0x87CEEB, 0, 750);

        // Lights
        const light = new THREE.HemisphereLight(0xeeeeff, 0x777788, 0.75);
        this.scene.add(light);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1);
        dirLight.position.set(50, 200, 100);
        dirLight.castShadow = true;
        this.scene.add(dirLight);

        // Resize handler
        window.addEventListener('resize', () => this.onWindowResize(), false);

        // Weapon
        this.weapon = new Weapon(this.camera);

        // Enemies
        this.enemies = [];
        this.spawnEnemies();
    }

    setupInputs() {
        this.controls = new PointerLockControls(this.camera, document.body);

        this.instructions.addEventListener('click', () => {
            this.controls.lock();
        });

        this.controls.addEventListener('lock', () => {
            this.instructions.style.display = 'none';
            this.isLocked = true;
        });

        this.controls.addEventListener('unlock', () => {
            this.instructions.style.display = 'block';
            this.isLocked = false;
        });

        // Keyboard
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.canJump = false;

        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();

        const onKeyDown = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW':
                    this.moveForward = true;
                    break;
                case 'ArrowLeft':
                case 'KeyA':
                    this.moveLeft = true;
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    this.moveBackward = true;
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    this.moveRight = true;
                    break;
                case 'Space':
                    if (this.canJump === true) this.velocity.y += 350;
                    this.canJump = false;
                    break;
            }
        };

        const onKeyUp = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW':
                    this.moveForward = false;
                    break;
                case 'ArrowLeft':
                case 'KeyA':
                    this.moveLeft = false;
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    this.moveBackward = false;
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    this.moveRight = false;
                    break;
                case 'KeyR':
                    if (this.weapon) {
                        this.weapon.reload(); // Need to implement
                        this.updateUI();
                    }
                    break;
            }
        };

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);

        // Mouse Click
        document.addEventListener('mousedown', () => {
            if (this.isLocked && this.weapon) {
                const fired = this.weapon.shoot(this.scene);
                if (fired) this.updateUI();
            }
        });
    }

    createScene() {
        // Floor
        const floorGeometry = new THREE.PlaneGeometry(2000, 2000, 100, 100);
        const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x555555 });
        floorMaterial.wireframe = false;

        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        this.scene.add(floor);

        // Random Boxes
        const boxGeometry = new THREE.BoxGeometry(20, 20, 20);
        const boxMaterial = new THREE.MeshStandardMaterial({ color: 0xcd853f }); // Peru color (crate-ish)

        for (let i = 0; i < 50; i++) {
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.position.x = Math.floor(Math.random() * 20 - 10) * 20;
            box.position.y = 10;
            box.position.z = Math.floor(Math.random() * 20 - 10) * 20;
            this.scene.add(box);
        }
    }

    spawnEnemies() {
        this.enemies.push(new Enemy(this.scene, new THREE.Vector3(0, 2, -20)));
        for (let i = 0; i < 5; i++) {
            const x = Math.floor(Math.random() * 40 - 20) * 10;
            const z = Math.floor(Math.random() * 40 - 20) * 10;
            this.enemies.push(new Enemy(this.scene, new THREE.Vector3(x, 2, z)));
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.isLocked === true) {
            const delta = this.clock.getDelta();

            this.velocity.x -= this.velocity.x * 10.0 * delta;
            this.velocity.z -= this.velocity.z * 10.0 * delta;
            this.velocity.y -= 9.8 * 100.0 * delta; // 100.0 = mass

            this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
            this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
            this.direction.normalize(); // this ensures consistent movements in all directions

            if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * 400.0 * delta;
            if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * 400.0 * delta;

            this.controls.moveRight(-this.velocity.x * delta);
            this.controls.moveForward(-this.velocity.z * delta);

            this.controls.getObject().position.y += (this.velocity.y * delta); // new behavior

            if (this.controls.getObject().position.y < 1.6) {
                this.velocity.y = 0;
                this.controls.getObject().position.y = 1.6;
                this.canJump = true;
            }

            if (this.weapon) {
                this.weapon.update(delta);
            }

            // Update Enemies
            const playerPos = this.camera.position; // Approximate
            this.enemies.forEach(enemy => {
                enemy.update(delta, playerPos);

                // Attack Player
                if (!enemy.isDead && enemy.mesh.position.distanceTo(playerPos) < 1.0) {
                    this.takeDamage(10 * delta); // DPS
                }
            });
        }

        this.renderer.render(this.scene, this.camera);
    }

    updateUI() {
        if (this.weapon) this.ammoDisplay.innerText = `${this.weapon.ammo} / ${this.weapon.maxAmmo}`;
        this.healthDisplay.innerText = `HP: ${Math.ceil(this.health)}`;
    }

    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            this.die();
        }
        this.updateUI();

        // Red flash (simple CSS)
        document.body.style.backgroundColor = 'red';
        setTimeout(() => document.body.style.backgroundColor = '#242424', 50);
    }

    die() {
        if (this.isDead) return;
        this.isDead = true;
        this.controls.unlock();
        this.instructions.innerText = "GAME OVER - Click to Retry";
        this.instructions.style.display = 'block';

        // Reset on click?
        this.instructions.onclick = () => location.reload();
    }
}
