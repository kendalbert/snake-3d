import * as THREE from 'three';
import { Vec2 } from './Vec2.js';
const DEFAULT_COLOR = new THREE.Color(0x000000);
const WALL_COLOR = new THREE.Color(0x990000);
const EMISSIVE_GAIN = 2;
// Main object used for visuals
export class Cell {
    pos;
    top = 0.5;
    mesh;
    emits = new Array();
    constructor(scene, x, z) {
        this.pos = new Vec2(x, z);
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const material = new THREE.MeshStandardMaterial({
            color: DEFAULT_COLOR,
            emissive: 0x000000,
            roughness: 0.35,
            metalness: 0.15,
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(x, 0, z);
        scene.add(this.mesh);
    }
    reset() {
        this.emits = new Array();
    }
    receive(emit) {
        this.emits.push(emit);
    }
    // Process all the visual requests that touches that cell
    applyEmits(height, width) {
        let emissionColor = new THREE.Color(0x000000);
        let intensitySum = 0.0;
        let depth = 0.0;
        if ( // if border, red and high
        this.mesh.position.x === 0 || this.mesh.position.x === height - 1 ||
            this.mesh.position.z === 0 || this.mesh.position.z === width - 1) {
            emissionColor = WALL_COLOR;
            intensitySum = 1.0;
            depth = 1.0;
        }
        else { // if not border, look at pulsers
            for (const emit of this.emits) {
                emissionColor.r += emit.pulser.color.r * emit.intensity;
                emissionColor.g += emit.pulser.color.g * emit.intensity;
                emissionColor.b += emit.pulser.color.b * emit.intensity;
                intensitySum += emit.intensity;
                depth = Math.max(depth, emit.pulser.radius * emit.intensity);
            }
            if (intensitySum > 0)
                emissionColor.multiplyScalar(1 / intensitySum);
        }
        const t = Math.min(1, intensitySum);
        const material = this.mesh.material;
        material.color = DEFAULT_COLOR.clone().lerp(emissionColor, t);
        material.emissive.copy(emissionColor);
        material.emissiveIntensity = t * EMISSIVE_GAIN;
        this.mesh.position.y = 0.5 + depth;
        this.top = this.mesh.position.y + 0.5;
    }
    dispose() {
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
    }
}
// Used to request a visual change on the cell grid
export class CellPulser {
    color;
    pos;
    radius;
    constructor(color, pos, radius) {
        this.color = color;
        this.pos = pos;
        this.radius = radius;
    }
    // Emits with less intensity if farther away from the cell
    emit(cells) {
        for (const cell of cells) {
            // Compute intensity
            const dx = Math.max(Math.abs(cell.pos.x + 0.5 - this.pos.x) - 0.5, 0);
            const dz = Math.max(Math.abs(cell.pos.z + 0.5 - this.pos.z) - 0.5, 0);
            const d = Math.hypot(dx, dz);
            if (d >= this.radius)
                continue; // or intensity at 0
            const intensity = 1 - d / this.radius;
            cell.receive({ pulser: this, intensity });
        }
    }
}
