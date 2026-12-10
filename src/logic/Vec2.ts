// Simple util class that's simpler and more specialized than THREE.Vector2 where needed
export class Vec2 {
	readonly x: number
	readonly z: number
	
	constructor(x: number, z: number) {
		this.x = x
		this.z = z
	}
	
	plus(other: Vec2): Vec2 {
		return new Vec2(this.x + other.x, this.z + other.z)
	}
	
	minus(other: Vec2): Vec2 {
		return new Vec2(this.x - other.x, this.z - other.z)
	}
	
	times(factor: number): Vec2 {
		return new Vec2(this.x * factor, this.z * factor)
	}
	
	dividedBy(factor: number): Vec2 {
		return this.times(1.0/factor)
	}

  clamp(from: Vec2, to: Vec2): Vec2 {
    return new Vec2(
      Math.max(from.x, Math.min(to.x, this.x)),
      Math.max(from.z, Math.min(to.z, this.z))
    )
  }

  equals(other: Vec2): boolean {
    return this.x === other.x && this.z === other.z
  }

	length(): number {
		return Math.hypot(this.x, this.z)
	}

  distance(other: Vec2): number {
    return this.minus(other).length()
  }

  normal(): Vec2 {
      return this.dividedBy(this.length())
  }
	
	static atAngle(theta: number): Vec2 {
		return new Vec2(Math.cos(theta), Math.sin(theta))
	}
	
	copy(): Vec2 {
		return new Vec2(this.x, this.z)
	}
}
