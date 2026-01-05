import * as THREE from 'three';

export class Weapon {
    constructor(camera) {
        this.camera = camera;
        this.shots = []; // Array to store active shots/particles if needed
        this.isShooting = false;
        this.recoil = 0;
        this.recoilRecovery = 10;

        // Weapon Params
        this.fireRate = 0.1; // Seconds between shots
        this.lastShotTime = 0;
        this.ammo = 30;
        this.magSize = 30;
        this.maxAmmo = 90;
        this.damage = 25;
        this.range = 100;
        this.isReloading = false;

        this.createModel();

        // Muzzle Flash Light
        this.flashLight = new THREE.PointLight(0xffaa00, 0, 10);
        this.flashLight.position.set(0, 0.1, -0.5); // At barrel
        this.mesh.add(this.flashLight);
    }

    createModel() {
        const material = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5, metalness: 0.8 });

        // Barrel/Slide
        const slideGeo = new THREE.BoxGeometry(0.05, 0.05, 0.3);
        const slide = new THREE.Mesh(slideGeo, material);
        slide.position.set(0, 0, 0); // Center

        // Handle
        const handleGeo = new THREE.BoxGeometry(0.04, 0.1, 0.05);
        const handle = new THREE.Mesh(handleGeo, material);
        handle.rotation.x = -Math.PI / 8;
        handle.position.set(0, -0.06, 0.1);

        // Group
        this.mesh = new THREE.Group();
        this.mesh.add(slide);
        this.mesh.add(handle);

        // Position relative to camera
        // Right handed: right and down and forward
        this.mesh.position.set(0.2, -0.15, -0.3);

        // Add to camera so it moves with it
        this.camera.add(this.mesh);
    }

    shoot(scene) {
        if (this.ammo <= 0 || this.isReloading) return;

        const now = Date.now() / 1000;
        if (now - this.lastShotTime < this.fireRate) return;

        this.lastShotTime = now;
        this.ammo--;

        // Visuals
        this.applyRecoil();
        this.muzzleFlash();

        // Raycast
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera); // Center of screen

        const intersects = raycaster.intersectObjects(scene.children);

        // Filter out player/weapon if needed, but they are usually not in scene.children root or layer masked
        // For now, simpler.

        for (let i = 0; i < intersects.length; i++) {
            const hit = intersects[i];
            if (hit.object.userData.isEnemy) {
                if (hit.object.userData.parent) {
                    hit.object.userData.parent.takeDamage(this.damage);
                }
                this.createHitMarker(hit.point, scene, 0xff0000);
                break;
            } else if (hit.object !== this.mesh && !this.mesh.getObjectById(hit.object.id)) { // Don't hit self parts
                // Check if it's not part of the gun
                let isGun = false;
                hit.object.traverseAncestors((a) => { if (a === this.mesh) isGun = true; });
                if (isGun) continue;

                // Wall hit
                this.createHitMarker(hit.point, scene, 0xcccccc);
                break;
            }
        }

        return true; // Shot fired
    }

    createHitMarker(position, scene, color) {
        const geo = new THREE.SphereGeometry(0.05, 8, 8);
        const mat = new THREE.MeshBasicMaterial({ color: color });
        const marker = new THREE.Mesh(geo, mat);
        marker.position.copy(position);
        scene.add(marker);

        // Remove after a while
        setTimeout(() => {
            scene.remove(marker);
            geo.dispose();
            mat.dispose();
        }, 2000);
    }

    applyRecoil() {
        // Kick back
        this.mesh.position.z += 0.1;
        this.mesh.rotation.x += 0.2;
    }

    muzzleFlash() {
        this.flashLight.intensity = 2;
        setTimeout(() => {
            this.flashLight.intensity = 0;
        }, 50);
    }

    update(delta) {
        // Return to rest position
        const restPos = new THREE.Vector3(0.2, -0.15, -0.3);
        const restRot = new THREE.Euler(0, 0, 0);

        this.mesh.position.lerp(restPos, delta * this.recoilRecovery);

        // Lerp rotation manually-ish or use clean way
        this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, delta * this.recoilRecovery);

        if (this.isReloading) {
            this.mesh.rotation.x = -Math.PI / 4; // reload pos
        }
    }

    reload() {
        if (this.isReloading || this.ammo === this.magSize || this.maxAmmo <= 0) return;

        this.isReloading = true;

        // Reload time
        setTimeout(() => {
            const needed = this.magSize - this.ammo;
            const available = Math.min(needed, this.maxAmmo);

            this.ammo += available;
            this.maxAmmo -= available;
            this.isReloading = false;
        }, 1500);
    }
}
