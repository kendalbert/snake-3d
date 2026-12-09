import { shallowRef, ref, type Ref } from 'vue'
import * as THREE from 'three'
import { PlayerHand, type HandRecord } from './PlayerHand.js'
import { Cell } from './cells.js'
import { Snake } from './Snake.js'
import { SceneInterface } from './SceneInterface.js'
import { ScoreText } from './ScoreText.js'

type Update = (delta: number, int: SceneInterface) => void

export class Scene {
  readonly width: number
  readonly height: number
  readonly lastHandRecord: Ref<HandRecord | null | undefined> = shallowRef(undefined) // for logs
  readonly lastScore: Ref<number> = ref(0)
  readonly bestScore: Ref<number> = ref(0)

  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer

  private canvas: HTMLCanvasElement
  private resizeObserver: ResizeObserver
  private timer: THREE.Timer

  private toUpdate: Set<Update>
  private snake: Snake
  private cells: Cell[]
  private hand: PlayerHand
  private pivot: THREE.Object3D
  private scoreText?: ScoreText

  #resize() {
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  #cellTopAt(x: number, z: number) {
    const cellX = Math.min(this.height - 1, Math.max(0, Math.round(x)))
    const cellZ = Math.min(this.width - 1, Math.max(0, Math.round(z)))
    return this.cells[cellX * this.width + cellZ]?.top ?? 0.5
  }

  constructor(canvas: HTMLCanvasElement, handCanvas: HTMLCanvasElement, width: number, height: number) {
    // Scene, camera, renderer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x202020)
    scene.add(new THREE.AmbientLight(0xffffff, 1))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2)
    keyLight.position.set(10, 20, 10)
    scene.add(keyLight)

    const pivot = new THREE.Object3D()
    scene.add(pivot)

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
    camera.position.set(0, 15, -20)
    pivot.add(camera)

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

    // Rest
    this.canvas = canvas
    this.camera = camera
    this.renderer = renderer
    this.#resize()
    const resizeObserver = new ResizeObserver(() => this.#resize())
    resizeObserver.observe(canvas)

    const timer = new THREE.Timer()
    timer.connect(document)

    const toUpdate = new Set<Update>()

    const int: SceneInterface = {
      getCells: () => this.cells,
      getHandRecord: () => this.lastHandRecord.value,
      addScore: (score) => (this.scoreText) ? this.scoreText.score += score : undefined
    }
    renderer.setAnimationLoop((time) => {
      timer.update(time)
      const delta = timer.getDelta()

      if (this.snake.dead) {
        if (this.scoreText) this.lastScore.value = this.scoreText.score
        this.bestScore.value = Math.max(this.bestScore.value, this.lastScore.value)
        return
      }

      for (const cell of this.cells) cell.reset()
      for (const update of toUpdate) update(delta, int)
      for (const cell of this.cells) cell.applyEmits()

      this.pivot.position.set(this.snake.pos.x, 0, this.snake.pos.z)
      this.pivot.rotation.y = Math.PI / 2 - this.snake.theta

      const start = this.snake.width + 2.0
      this.scoreText?.placeOnCells(this.snake.pos, this.pivot.rotation.y, start, (x, z) => this.#cellTopAt(x, z))

      camera.lookAt(this.snake.pos.x, 1.5, this.snake.pos.z)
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
    this.resizeObserver = resizeObserver
    this.timer = timer
    this.width = width
    this.height = height
    this.toUpdate = toUpdate
    this.cells = cells
    this.pivot = pivot

    this.snake = new Snake(this.height/4, this.width/2)
    this.toUpdate.add((delta, int) => this.snake.update(delta, int))

    this.hand = new PlayerHand(handCanvas)
    this.toUpdate.add(() => {
        const r = this.hand.tick();
        if (r !== this.lastHandRecord.value) this.lastHandRecord.value = r
    })
  }

  async start() {
    const font = await ScoreText.loadFont()
    this.scoreText = new ScoreText(this.scene, font)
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
    this.scoreText?.dispose()
    this.scene.clear()

    for (const cell of this.cells) {
      cell.dispose()
    }
  }
}
