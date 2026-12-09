import * as THREE from 'three'
import { Vec2 } from './Vec2.js'

type PulserEmit = {pulser: CellPulser, intensity: number}
const DEFAULT_COLOR = new THREE.Color(0x000000)
const WALL_COLOR = new THREE.Color(0xbb0000)
const EMISSIVE_GAIN = 2

export class Cell {
  readonly pos: Vec2
  top: number = 0.5
  private mesh: THREE.Mesh
  private emits: PulserEmit[] = new Array()

  constructor(scene: THREE.Scene, x: number, z: number) {
    this.pos = new Vec2(x, z)

    const geometry = new THREE.BoxGeometry(1, 1, 1)
    const material = new THREE.MeshStandardMaterial({
      color: DEFAULT_COLOR,
      emissive: 0x000000,
      roughness: 0.35,
      metalness: 0.15,
    })

    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.position.set(x, 0, z)
    scene.add(this.mesh)
  }

  reset() {
    this.emits = new Array()
  }

  receive(emit: PulserEmit) {
    this.emits.push(emit)
  }

  applyEmits(height: number, width: number) {
    let emissionColor = new THREE.Color(0x000000)
    let intensitySum = 0.0
    let depth = 0.0

    if ( // if border, red and high
      this.mesh.position.x === 0 || this.mesh.position.x === height - 1 ||
      this.mesh.position.z === 0 || this.mesh.position.z === width - 1
    ) {
      emissionColor = WALL_COLOR
      intensitySum = 1.0
      depth = 1.0
    } else { // if not border, look at pulsers
      for (const emit of this.emits) {
        emissionColor.r += emit.pulser.color.r * emit.intensity
        emissionColor.g += emit.pulser.color.g * emit.intensity
        emissionColor.b += emit.pulser.color.b * emit.intensity
        intensitySum += emit.intensity
        depth = Math.max(depth, emit.pulser.radius * emit.intensity)
      }

      if (intensitySum > 0) emissionColor.multiplyScalar(1 / intensitySum)
    }

    const t = Math.min(1, intensitySum)
    const material = this.mesh.material as THREE.MeshStandardMaterial
    material.color = DEFAULT_COLOR.clone().lerp(emissionColor, t)
    material.emissive.copy(emissionColor)
    material.emissiveIntensity = t * EMISSIVE_GAIN

    this.mesh.position.y = 0.5 + depth
    this.top = this.mesh.position.y + 0.5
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
      // Compute intensity
      const dx = Math.max(Math.abs(cell.pos.x + 0.5 - this.pos.x) - 0.5, 0)
      const dz = Math.max(Math.abs(cell.pos.z + 0.5 - this.pos.z) - 0.5, 0)
      const d = Math.hypot(dx, dz)
      if (d >= this.radius) continue // or intensity at 0
      const intensity = 1 - d / this.radius

      cell.receive({ pulser: this, intensity })
    }
  }
}
