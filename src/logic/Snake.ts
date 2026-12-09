import * as THREE from 'three'
import { Vec2 } from './Vec2.js'
import { Cell, CellPulser } from './cells.js'
import { SceneInterface } from './SceneInterface.js'

const INITIAL_LENGTH = 50

export class Snake {
	pos: Vec2 = new Vec2(0, 0)
  theta: number = 0.0
  dead: boolean = true
	
  readonly radius: number = 0.6
	private length: number = INITIAL_LENGTH
	private density: number = 0.5
	private speed: number = 7.0
  private dirSpeed: number = 2.5
	
	private posSnapshots: Vec2[] = new Array()
  private elapsedTime = 0.0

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

  #checkDeath(worldDims: Vec2) {
    if (this.dead) return
    this.dead = true

    // Collision with border
    if (
      this.pos.x <= 1 + this.radius || this.pos.x >= worldDims.x - 1 - this.radius ||
      this.pos.z <= 1 + this.radius || this.pos.z >= worldDims.z - 1 - this.radius
    ) return

    // Collision with itself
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

  reset(x: number, z: number) {
    this.pos = new Vec2(x, z)
    this.length = INITIAL_LENGTH
    this.elapsedTime = 0.0
    this.posSnapshots = new Array()
    this.dead = false
  }
	
	update(delta: number, scene: SceneInterface) {
    this.#checkDeath(scene.getWorldDims())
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
