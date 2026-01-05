import * as THREE from 'three';

export class Enemy {
    constructor(scene, position) {
        this.scene = scene;
        this.position = position;
        this.speed = 3.0; // Slow zombie/bot
        this.health = 100;
        this.isDead = false;

        const geometry = new THREE.CapsuleGeometry(0.5, 1, 4, 8);
        const material = new THREE.MeshStandardMaterial({ color: 0xff0000 });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(position);
        this.mesh.userData = { isEnemy: true, parent: this };
        this.mesh.castShadow = true;

        this.scene.add(this.mesh);
    }

    update(delta, playerPosition) {
        if (this.isDead) return;

        // Look at player (ignore Y for movement)
        const target = new THREE.Vector3(playerPosition.x, this.mesh.position.y, playerPosition.z);
        this.mesh.lookAt(target);

        // Move towards player
        const direction = new THREE.Vector3();
        direction.subVectors(target, this.mesh.position).normalize();

        const dist = this.mesh.position.distanceTo(target);
        if (dist > 1.5) { // Stop if close
            this.mesh.position.addScaledVector(direction, this.speed * delta);
        }
    }

    takeDamage(amount) {
        this.health -= amount;

        // Flash white
        this.mesh.material.emissive.setHex(0xffffff);
        setTimeout(() => {
            if (!this.isDead) this.mesh.material.emissive.setHex(0x000000);
        }, 100);

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.isDead = true;
        this.mesh.rotation.x = -Math.PI / 2;
        this.mesh.position.y = 0.5;
        this.mesh.material.color.setHex(0x550000);
        this.mesh.userData.isEnemy = false; // Stop checking collisions
    }
}
