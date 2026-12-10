import { EnemySnake } from './EnemySnake.js';
export class EnemyNest {
    enemies = new Array();
    elapsedTime = 0.0;
    getSnapshots() {
        return this.enemies.flatMap(enemy => enemy.getSnapshots());
    }
    reset() {
        this.enemies = new Array();
        this.elapsedTime = 0.0;
    }
    update(delta, scene) {
        const snakeLength = scene.getSnakeLength();
        const n = this.enemies.length + 1;
        for (const enemy of this.enemies) {
            enemy.length = snakeLength / n;
            enemy.update(delta, scene);
        }
        this.elapsedTime += delta;
        if (this.elapsedTime > 60 * n || snakeLength >= 80 * n) {
            this.enemies.push(new EnemySnake(scene.getWorldDims()));
        }
    }
}
