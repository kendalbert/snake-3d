import * as THREE from 'three'
import { Vec2 } from './Vec2.js'

type PulserEmit = {pulser: CellPulser, intensity: number}
const WHITE = new THREE.Color(0xffffff)

export class Cell {
  readonly pos: Vec2
  private mesh: THREE.Mesh
  private emits: PulserEmit[] = new Array()

  constructor(scene: THREE.Scene, x: number, z: number) {
    this.pos = new Vec2(x, z)

    const geometry = new THREE.BoxGeometry(1, 1, 1)
    const material = new THREE.MeshStandardMaterial({
      color: WHITE,
      roughness: 0.35,
      metalness: 0.15,
    })

    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.position.set(x, 0, z)
    scene.add(this.mesh)
  }

  reset() {
    this.emits = new Array()
    this.applyEmits()
  }

  receive(emit: PulserEmit) {
    this.emits.push(emit)
  }

  applyEmits() {
    let colorSum = 0.0
    let intensitySum = 0.0
    let maxRadius = 0.0

    for (const emit of this.emits) {
      colorSum += emit.pulser.color.getHex() * emit.intensity
      intensitySum += emit.intensity
      maxRadius = Math.max(maxRadius, emit.pulser.radius * emit.intensity)
    }

    const colorHex = intensitySum ? colorSum / intensitySum : 0.0
    const whiteHex = WHITE.getHex()
    const cellColor = new THREE.Color(
      (intensitySum < 1.0) ? (whiteHex + (colorHex - whiteHex) * intensitySum) : colorHex
    );
    (this.mesh.material as THREE.MeshStandardMaterial).color = cellColor
    this.mesh.position.y = maxRadius
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.MeshStandardMaterial).dispose()
  }
}

export class CellPulser {
  readonly color: THREE.Color
  readonly pos: Vec2
  readonly radius: number

  constructor(color: THREE.Color, pos: Vec2, radius: number) {
    this.color = color
    this.pos = pos
    this.radius = radius
  }

  emit(cells: Cell[]) {
    for (const cell of cells) {
      const center = cell.pos.plus(new Vec2(0.5, 0.5))
      const d = center.minus(this.pos).length()
      if (d >= this.radius + Math.SQRT1_2) continue
      const intensity = d >= this.radius - Math.SQRT1_2
        ? 1
        : Math.min(1, (this.radius - d) / (2 * Math.SQRT1_2))
      if (intensity > 0) cell.receive({ pulser: this, intensity })
    }
  }
}
