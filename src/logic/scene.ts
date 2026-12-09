import { shallowRef, ref, type Ref } from 'vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

import { PlayerHand, type HandRecord } from './PlayerHand.js'
import { Cell } from './cells.js'
import { Snake } from './Snake.js'
import { SceneInterface } from './SceneInterface.js'
import { ScoreText } from './ScoreText.js'
import { Vec2 } from './Vec2.js'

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
  private composer: EffectComposer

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
    this.composer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  #cellTopAt(x: number, z: number) {
    const cellX = Math.min(this.height - 1, Math.max(0, Math.round(x)))
    const cellZ = Math.min(this.width - 1, Math.max(0, Math.round(z)))
    return this.cells[cellX * this.width + cellZ]?.top ?? 0.5
  }

  constructor(canvas: HTMLCanvasElement, handCanvas: HTMLCanvasElement, width: number, height: number) {
    // Scene, camera, renderer, composer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x000000)
    // scene.add(new THREE.AmbientLight(0xffffff, 0.3))

    const pivot = new THREE.Object3D()
    scene.add(pivot)

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
    camera.position.set(0, 15, -20)
    pivot.add(camera)

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

    const composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.05, 0.05, 0.5)
    composer.addPass(bloom)
    composer.addPass(new OutputPass())

    this.canvas = canvas
    this.camera = camera
    this.renderer = renderer
    this.composer = composer

    // Rest
    this.#resize()
    const resizeObserver = new ResizeObserver(() => this.#resize())
    resizeObserver.observe(canvas)

    const timer = new THREE.Timer()
    timer.connect(document)

    const toUpdate = new Set<Update>()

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

    this.snake = new Snake()
    this.toUpdate.add((delta, int) => this.snake.update(delta, int))

    this.hand = new PlayerHand(handCanvas)
    this.toUpdate.add(() => {
        const r = this.hand.tick();
        if (r !== this.lastHandRecord.value) this.lastHandRecord.value = r
    })
  }

  async init() {
    const font = await ScoreText.loadFont()
    this.scoreText = new ScoreText(this.scene, font)
    await this.hand.start()
    this.lastHandRecord.value = null
  }

  start() {
    // Reset objects
    this.snake.reset(this.height/4, this.width/2)
    this.scoreText?.reset()
    this.timer.reset()

    // Set main loop
    const int: SceneInterface = {
      getCells: () => this.cells,
      getWorldDims: () => new Vec2(this.height, this.width),
      getHandRecord: () => this.lastHandRecord.value,
      addScore: (score) => (this.scoreText) ? this.scoreText.score += score : undefined
    }

    this.renderer.setAnimationLoop((time) => {
      this.timer.update(time)
      const delta = this.timer.getDelta()

      if (this.snake.dead) {
        if (this.scoreText) this.lastScore.value = this.scoreText.score
        this.bestScore.value = Math.max(this.bestScore.value, this.lastScore.value)
        this.start()
      }

      for (const cell of this.cells) cell.reset()
      for (const update of this.toUpdate) update(delta, int)
      for (const cell of this.cells) cell.applyEmits(this.width, this.height)

      this.pivot.position.set(this.snake.pos.x, 0, this.snake.pos.z)
      this.pivot.rotation.y = Math.PI / 2 - this.snake.theta

      const start = this.snake.radius + 2.0
      this.scoreText?.placeOnCells(this.snake.pos, this.pivot.rotation.y, start, (x, z) => this.#cellTopAt(x, z))

      this.camera.lookAt(this.snake.pos.x, 1.5, this.snake.pos.z)
      this.composer.render()
      // this.renderer.render(scene, camera)
    })
  }

  dispose() {
    this.resizeObserver.disconnect()
    this.renderer.setAnimationLoop(null)
    this.composer.dispose()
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
