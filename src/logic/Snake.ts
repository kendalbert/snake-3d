import * as THREE from 'three'
import { Vec2 } from './Vec2.js'
import { Cell, CellPulser } from './cells.js'
import { SceneInterface } from './SceneInterface.js'

export class Snake {
	pos: Vec2
  theta: number = 0.0
  dead: boolean = false
	
  readonly radius: number = 0.6
	private length: number = 50
	private density: number = 0.5
	private speed: number = 7.0
  private dirSpeed: number = 2.5
	
	private posSnapshots: Vec2[] = new Array()
  private elapsedTime = 0.0

  constructor(x: number, z: number) {
    this.pos = new Vec2(x, z)
  }

  #updateSnapshots() {
    let last = this.posSnapshots.at(-1)
    if (!last) {
      this.posSnapshots.push(this.pos)
      last = this.pos
    }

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
    while (this.posSnapshots.length > this.length) this.posSnapshots.shift()
  }

  #display(cells: Cell[]) {
    const pulser = new CellPulser(new THREE.Color(0x00ff00), this.pos, this.radius)
    pulser.emit(cells)
    for (const snap of this.posSnapshots) {
      const pulser = new CellPulser(new THREE.Color(0x00aa00), snap, this.radius)
      pulser.emit(cells)
    }
  }

  #checkDeath() {
    if (this.dead) return

    this.dead = true
    for (const snap of this.posSnapshots.slice(1, -1)) {
      if (this.pos.minus(snap).length() < this.density) return
    }
    this.dead = false
  }

  #addScore(delta: number, scene: SceneInterface) {
    if (this.dead) return
    
    this.elapsedTime += delta
    while (this.elapsedTime > 1.0) {
      this.elapsedTime -= 1.0
      scene.addScore(20)
    }
  }
	
	update(delta: number, scene: SceneInterface) {
    this.#checkDeath()
    this.#addScore(delta, scene)

    // Update angle
    const record = scene.getHandRecord()
    const indexRad = record ? (record.leftHand ? -1 : 1) * record.indexRad : 0
    const steer = record
      ? Math.min(1.0, Math.max(-1.0, (indexRad / (Math.PI / 8) + 1.0)))
      : 0.0

    if (!this.dead) this.theta += steer * this.dirSpeed * delta

    // Update position
		if (!this.dead) this.pos = this.pos.plus(
      Vec2.atAngle(this.theta).times(this.speed * delta)
    )
		
    // Update tail
		this.#updateSnapshots()

    // Display head + tail
    this.#display(scene.getCells())
	}
}
