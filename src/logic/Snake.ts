import * as THREE from 'three'
import { Vec2 } from './Vec2.js'
import { Cell, CellPulser } from './cells.js'
import { SceneInterface } from './SceneInterface.js'

const INITIAL_LENGTH = 10

export class Snake {
	pos: Vec2 = new Vec2(0, 0)
  theta: number = 0.0
  dead: boolean = true
	
  readonly radius: number = 0.6
	private length: number = INITIAL_LENGTH
	private density: number = 0.5
	private speed: number = 7.0
  private dirSpeed: number = 2.5
	
	private posSnapshots: Vec2[] = new Array() // previous positions of the head, which form the tail
  private elapsedTime = 0.0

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
    let color = new THREE.Color(0x00ff00)
    for (const snap of this.posSnapshots.concat([this.pos]).reverse()) {
      const pulser = new CellPulser(color.clone(), snap, this.radius)
      color.offsetHSL(0.005 * this.density, 0, 0) // rainbow gradient
      pulser.emit(cells)
    }
  }

  #checkDeath(scene: SceneInterface) {
    if (this.dead) return
    this.dead = true

    // Collision with border
    const worldDims = scene.getWorldDims()
    if (
      this.pos.x <= this.radius || this.pos.x >= worldDims.x - this.radius ||
      this.pos.z <= this.radius || this.pos.z >= worldDims.z - this.radius
    ) return

    // Collision with enemy snake
    for (const snap of scene.getEnemySnakeSnapshots()) {
      if (this.pos.minus(snap).length() < 1.2*this.radius) return
    }

    // Collision with itself
    for (const snap of this.posSnapshots.toReversed().slice(1.6*this.radius/this.density + 1)) {
      if (this.pos.minus(snap).length() < 1.2*this.radius) return
    }
    this.dead = false
  }

  #addScore(delta: number, scene: SceneInterface) {
    if (this.dead) return

    // Collect coin
    if (scene.tryGrabCoin(this.pos, this.radius)) {
      this.length += 10
      scene.addScore(200)
    }
    
    // Gain score over time
    this.elapsedTime += delta
    while (this.elapsedTime > 0.5) {
      this.elapsedTime -= 0.5
      scene.addScore(5)
    }
  }

  getLength(): number {
    return this.length
  }

  reset(pos: Vec2) {
    this.pos = pos
    this.length = INITIAL_LENGTH
    this.theta = 0.0
    this.elapsedTime = 0.0
    this.posSnapshots = new Array()
    this.dead = false
  }
	
	update(delta: number, scene: SceneInterface) {
    this.#checkDeath(scene)
    this.#addScore(delta, scene)

    // Update angle
    const record = scene.getHandRecord()
    const handednessDir = record ? (record.leftHand ? -1 : 1) : 0
    const indexRad = record ? handednessDir * record.indexRad : 0
    const steer = record
      ? handednessDir * Math.min(1.0, Math.max(-1.0, (indexRad / (Math.PI / 8) + 1.0)))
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
