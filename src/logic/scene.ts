import { shallowRef, type Ref } from 'vue'
import * as THREE from 'three'
import { PlayerHand, type HandRecord } from './PlayerHand.js'
import { Cell } from './cells.js'
import { Snake } from './Snake.js'
import { SceneInterface } from './SceneInterface.js'
import { Vec2 } from './Vec2.js'

type Update = (delta: number, int: SceneInterface) => void

export class Scene {
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer

  private canvas: HTMLCanvasElement
  private resizeObserver: ResizeObserver
  private timer: THREE.Timer

  readonly width: number
  readonly height: number
  private toUpdate: Set<Update>
  private snake: Snake
  private cells: Cell[]
  private hand: PlayerHand
  readonly lastHandRecord: Ref<HandRecord | null | undefined> = shallowRef(undefined) // for logs

  #resize() {
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  constructor(canvas: HTMLCanvasElement, handCanvas: HTMLCanvasElement, width: number, height: number) {
    // Scene, camera, renderer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x202020)
    scene.add(new THREE.AmbientLight(0xffffff, 1))

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
    camera.position.set(10, 2, 10)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

    // Rest
    const resizeObserver = new ResizeObserver(() => this.#resize())
    resizeObserver.observe(canvas)

    const timer = new THREE.Timer()
    timer.connect(document)

    const toUpdate = new Set<Update>()

    const int: SceneInterface = {
      getCells: () => this.cells,
      getHandRecord: () => this.lastHandRecord.value
    }
    renderer.setAnimationLoop((time) => {
      timer.update(time)
      const delta = timer.getDelta()

      for (const cell of this.cells) cell.reset()
      for (const update of toUpdate) update(delta, int)
      for (const cell of this.cells) cell.applyEmits()

      const behind = Vec2.atAngle(this.snake.theta).times(-20)
      const front = Vec2.atAngle(this.snake.theta).times(5)
      camera.position.set(this.snake.pos.x + behind.x, 15, this.snake.pos.z + behind.z)
      camera.lookAt(this.snake.pos.x + front.x, 3, this.snake.pos.z + front.z)
      renderer.render(scene, camera)
    })

    const cells: Cell[] = []
    for (let x = 0; x < height; x++) {
      for (let z = 0; z < width; z++) {
        const cell = new Cell(scene, x, z)
        cells[x * width + z] = cell
      }
    }

    this.scene = scene
    this.camera = camera
    this.renderer = renderer
    this.canvas = canvas
    this.resizeObserver = resizeObserver
    this.timer = timer
    this.width = width
    this.height = height
    this.toUpdate = toUpdate
    this.cells = cells

    this.snake = new Snake(this.height/4, this.width/2)
    this.toUpdate.add((delta, int) => this.snake.update(delta, int))

    this.hand = new PlayerHand(handCanvas)
    this.toUpdate.add(() => {
        const r = this.hand.tick();
        if (r !== this.lastHandRecord.value) this.lastHandRecord.value = r
    })
  }

  async start() {
    await this.hand.start()
    this.lastHandRecord.value = null
  }

  dispose() {
    this.resizeObserver.disconnect()
    this.renderer.setAnimationLoop(null)
    this.renderer.dispose()

    this.timer.disconnect()
    this.timer.dispose()

    this.toUpdate.clear()
    this.hand.dispose()
    this.scene.clear()

    for (const cell of this.cells) {
      cell.dispose()
    }
  }
}
