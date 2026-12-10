// Simple util class that's simpler and more specialized than THREE.Vector2 where needed
export class Vec2 {
    x;
    z;
    constructor(x, z) {
        this.x = x;
        this.z = z;
    }
    plus(other) {
        return new Vec2(this.x + other.x, this.z + other.z);
    }
    minus(other) {
        return new Vec2(this.x - other.x, this.z - other.z);
    }
    times(factor) {
        return new Vec2(this.x * factor, this.z * factor);
    }
    dividedBy(factor) {
        return this.times(1.0 / factor);
    }
    clamp(from, to) {
        return new Vec2(Math.max(from.x, Math.min(to.x, this.x)), Math.max(from.z, Math.min(to.z, this.z)));
    }
    equals(other) {
        return this.x === other.x && this.z === other.z;
    }
    length() {
        return Math.hypot(this.x, this.z);
    }
    distance(other) {
        return this.minus(other).length();
    }
    normal() {
        return this.dividedBy(this.length());
    }
    static atAngle(theta) {
        return new Vec2(Math.cos(theta), Math.sin(theta));
    }
    copy() {
        return new Vec2(this.x, this.z);
    }
}
