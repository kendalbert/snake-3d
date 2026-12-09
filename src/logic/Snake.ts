import * as THREE from 'three'
import { Vec2 } from './Vec2.js'
import { Cell, CellPulser } from './cells.js'
import { SceneInterface } from './SceneInterface.js'

export class Snake {
	pos: Vec2
	
	length: number = 5
  width: number = 1.7
	density: number = 0.8
	speed: number = 10.0
  dirSpeed: number = 2.0
	theta: number = 0.0
	
	posSnapshots: Vec2[] = new Array()

  constructor(x: number, z: number) {
    this.pos = new Vec2(x, z)
  }
	
	update(delta: number, scene: SceneInterface) {
    // Update angle
    const record = scene.getHandRecord()
    const indexRad = record ? (record.leftHand ? -1 : 1) * record.indexRad : 0
    const steer = record
      ? Math.min(1.0, Math.max(-1.0, (indexRad / (Math.PI / 8) + 1.0)))
      : 0.0

    this.theta += steer * this.dirSpeed * delta
    // if (record && record.thumbExtended) this.theta = 0.0

    // Update position
		this.pos = this.pos.plus(
      Vec2.atAngle(this.theta).times(this.speed * delta)
    )
		
    // Update tail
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

    // Display head + tail
    const cells = scene.getCells()
    const pulser = new CellPulser(new THREE.Color(0x00ff00), this.pos, this.width)
    pulser.emit(cells)
    for (const snap of this.posSnapshots) {
      const pulser = new CellPulser(new THREE.Color(0x00aa00), snap, this.width)
      pulser.emit(cells)
    }
	}
}
