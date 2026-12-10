import * as THREE from 'three';
import { Vec2 } from './Vec2.js';
import { CellPulser } from './cells.js';
export class Coin {
    color = new THREE.Color(0xffff00);
    radius = 1.6;
    pos = new Vec2(0, 0);
    worldDims;
    constructor(worldDims) {
        this.worldDims = worldDims;
    }
    tryGetGrabbed(audioSource, byPos, byRadius) {
        if (byPos.distance(this.pos) < byRadius + this.radius) {
            this.reset();
            audioSource.playPingAt(this.pos);
            return true;
        }
        return false;
    }
    reset() {
        this.pos = new Vec2((Math.random() * 0.8 + 0.1) * this.worldDims.x, (Math.random() * 0.8 + 0.1) * this.worldDims.z);
    }
    update(scene) {
        new CellPulser(this.color, this.pos, this.radius).emit(scene.getCells());
    }
}
