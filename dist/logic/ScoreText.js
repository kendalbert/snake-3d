import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
const FONT_URL = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r186/examples/fonts/droid/droid_sans_mono_regular.typeface.json';
export class ScoreText {
    score = 0;
    material;
    spacing = 0.8;
    group = new THREE.Group();
    chars = [];
    font;
    _previous_score = -1;
    constructor(parent, font, color) {
        this.font = font;
        parent.add(this.group);
        this.material = new THREE.MeshStandardMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.6,
            roughness: 0.3,
            metalness: 0.3,
        });
    }
    reset() {
        this.score = 0;
        this._previous_score = -1;
    }
    static async loadFont() {
        return new FontLoader().loadAsync(FONT_URL);
    }
    // Every time the score changes, rebuild the glyphs (one per digit)
    #rebuildGlyphs() {
        if (this.score === this._previous_score && this.chars.length) {
            this._previous_score = this.score;
            return;
        }
        this._previous_score = this.score;
        for (const char of this.chars) {
            this.group.remove(char);
            char.geometry.dispose();
        }
        this.chars = String(this.score).split('').map((digit, i) => {
            const geometry = new TextGeometry(digit, {
                font: this.font,
                size: 0.8,
                depth: 0.12,
                curveSegments: 8,
                bevelEnabled: true,
                bevelThickness: 0.02,
                bevelSize: 0.02,
                bevelSegments: 2,
            });
            geometry.center();
            const char = new THREE.Mesh(geometry, this.material);
            char.position.x = i;
            this.group.add(char);
            return char;
        });
    }
    placeOnCells(snakePos, snakeAngle, start, topAt) {
        this.#rebuildGlyphs();
        const rightX = -Math.cos(snakeAngle);
        const rightZ = Math.sin(snakeAngle);
        const xAxis = new THREE.Vector3();
        const yAxis = new THREE.Vector3();
        const zAxis = new THREE.Vector3(0, 1, 0);
        const basis = new THREE.Matrix4();
        xAxis.set(rightX, 0, rightZ);
        yAxis.crossVectors(zAxis, xAxis);
        basis.makeBasis(xAxis, yAxis, zAxis);
        this.group.quaternion.setFromRotationMatrix(basis);
        this.group.position.set(snakePos.x, 0, snakePos.z);
        for (let i = 0; i < this.chars.length; i++) {
            const char = this.chars[i];
            if (!char)
                continue;
            const offset = start + i * this.spacing;
            const x = snakePos.x + rightX * offset;
            const z = snakePos.z + rightZ * offset;
            char.position.set(offset, 0, topAt(x, z) + 0.07);
        }
    }
    dispose() {
        for (const char of this.chars)
            char.geometry.dispose();
        this.material.dispose();
    }
}
