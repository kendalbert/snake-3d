import * as THREE from 'three'
import { Vec2 } from './Vec2.js'
import { Cell, CellPulser } from './cells.js'
import { SceneInterface } from './SceneInterface.js'

export class EnemySnake {
  private radius: number = 0.6
  private density: number = 0.5
  private speed: number = 7.0
  private dirSpeed: number = 2.5
  
  length: number = 0
  private pos: Vec2
  private theta: number = 0.0
  private dtheta: number = 0.0
  private posSnapshots: Vec2[] = new Array() // previous positions of the head, which form the tail
  private deltaAcc = 0.0

  constructor(worldDims: Vec2) {
    // Spawn from a random wall
    const r = Math.random()
    if      (r < 0.25) this.pos = new Vec2(0, worldDims.z * Math.random())
    else if (r < 0.5)  this.pos = new Vec2(worldDims.x - 1, worldDims.z * Math.random())
    else if (r < 0.75) this.pos = new Vec2(worldDims.x * Math.random(), 0)
    else               this.pos = new Vec2(worldDims.x * Math.random(), worldDims.z - 1)
  }

  #updateSnapshots() {
    let last = this.posSnapshots.at(-1)
    if (!last) {
      this.posSnapshots.push(this.pos)
      last = this.pos
    }

    // Add snapshot(s) if head is too far from the last one
    let diff = this.pos.minus(last)
    let diffLen = diff.length()
    while (diffLen > this.density) {
      const normalized = diff.normal().times(this.density)
      this.posSnapshots.push(last.plus(normalized))
      
      last = this.posSnapshots.at(-1)
      if (!last) break
      diff = this.pos.minus(last)
      diffLen = diff.length()
    }
    // Remove snapshots until the snake has length equal to `this.length`
    while (this.posSnapshots.length > this.length) this.posSnapshots.shift()
  }

  #display(cells: Cell[]) {
    let t = 0.0 // accumulated density
    for (const snap of this.posSnapshots.concat([this.pos]).reverse()) {
      t += this.density

      const color = (t < 10) ? new THREE.Color(0x110022).lerp(new THREE.Color(0x990000), t**2/100) : new THREE.Color(0x990000)
      const hsl = {h: 0, s: 0, l: 0}
      color.getHSL(hsl)
      color.setHSL(hsl.h, hsl.s, 0.4 + 0.2*(-Math.cos(t/3)+1)/2)

      const pulser = new CellPulser(color, snap, this.radius)
      pulser.emit(cells)
    }
  }

  getSnapshots(): Vec2[] {
    return this.posSnapshots
  }
  
  update(delta: number, scene: SceneInterface) {
    this.deltaAcc += delta

    // Update angle
    this.dtheta += (Math.random() * 2 - 1) * delta * 5
    this.dtheta = Math.max(-1.0, Math.min(1.0, this.dtheta))
    if (this.deltaAcc > 0.5) {
      if (Math.random() < 0.4) {
        this.dtheta = -this.dtheta / 2
      }
      this.deltaAcc -= 0.5
    }
    this.theta += this.dtheta * this.dirSpeed * delta

    // Update position
    this.pos = this.pos.plus(
      Vec2.atAngle(this.theta).times(this.speed * delta)
    )

    const clamped = this.pos.clamp(new Vec2(0, 0), scene.getWorldDims())
    if (!this.pos.equals(clamped)) this.theta += Math.PI / 2
    this.pos = clamped
    
    // Update tail
    this.#updateSnapshots()

    // Display head + tail
    this.#display(scene.getCells())
  }
}
