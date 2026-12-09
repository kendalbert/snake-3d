import * as THREE from 'three'
import { Vec2 } from './Vec2.js'
import { SceneInterface } from './SceneInterface.js'
import { CellPulser } from './cells.js'
import { AudioSource } from './AudioSource.js'

export class Coin {
  private color = new THREE.Color(0xffff00)
  private radius = 1.6

  private pos = new Vec2(0, 0)
  private worldDims: Vec2

  constructor(worldDims: Vec2) {
    this.worldDims = worldDims
  }

  tryGetGrabbed(audioSource: AudioSource, byPos: Vec2, byRadius: number): boolean {
    if (byPos.distance(this.pos) < byRadius + this.radius) {
      this.reset()
      audioSource.playPingAt(this.pos)
      return true
    }
    return false
  }

  reset() {
    this.pos = new Vec2(
      (Math.random() * 0.8 + 0.1) * this.worldDims.x,
      (Math.random() * 0.8 + 0.1) * this.worldDims.z
    )
  }

  update(scene: SceneInterface) {
    new CellPulser(this.color, this.pos, this.radius).emit(scene.getCells())
  }
}