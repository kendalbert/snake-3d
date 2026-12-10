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
import { Coin } from './Coin.js'
import { AudioSource } from './AudioSource.js'
import { EnemySnake } from './EnemySnake.js'

type Update = (delta: number, int: SceneInterface) => void

export class Scene {
  readonly width: number
  readonly height: number
  readonly lastHandRecord: Ref<HandRecord | null | undefined> = shallowRef(undefined) // for logs
  readonly lastScore: Ref<number> = ref(0)
  readonly bestScore: Ref<number> = ref(0)

  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  private renderer: THREE.WebGLRenderer
  private composer: EffectComposer

  private canvas: HTMLCanvasElement
  private resizeObserver: ResizeObserver
  private timer = new THREE.Timer()
  private coinAudio: AudioSource

  private toUpdate = new Set<Update>()
  private cells: Cell[] = new Array()
  private snake = new Snake()
  private enemySnake = new EnemySnake()
  private pivot = new THREE.Object3D()
  private scoreText?: ScoreText
  private lengthText?: ScoreText
  private coin: Coin
  private hand: PlayerHand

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
    this.scene.background = new THREE.Color(0x000000)

    this.scene.add(this.pivot)
    this.camera.position.set(0, 15, -20)
    this.pivot.add(this.camera)

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

    const composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(this.scene, this.camera))
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.05, 0.05, 0.5)
    composer.addPass(bloom)
    composer.addPass(new OutputPass())

    this.canvas = canvas
    this.renderer = renderer
    this.composer = composer

    // Other utils
    this.#resize()
    const resizeObserver = new ResizeObserver(() => this.#resize())
    resizeObserver.observe(canvas)

    this.timer.connect(document)

    this.coinAudio = new AudioSource(this.scene, this.camera)

    this.resizeObserver = resizeObserver
    this.width = width
    this.height = height

    // World objects
    for (let x = 0; x < height; x++) {
      for (let z = 0; z < width; z++) {
        const cell = new Cell(this.scene, x, z)
        this.cells[x * width + z] = cell
      }
    }

    this.hand = new PlayerHand(handCanvas)
    this.toUpdate.add(() => {
        const r = this.hand.tick();
        if (r !== this.lastHandRecord.value) this.lastHandRecord.value = r
    })

    this.toUpdate.add((delta, int) => this.snake.update(delta, int))
    this.toUpdate.add((delta, int) => this.enemySnake.update(delta, int))

    this.coin = new Coin(new Vec2(this.height, this.width))
    this.toUpdate.add((_delta, int) => this.coin.update(int))
  }

  async init() {
    const font = await ScoreText.loadFont()
    this.scoreText = new ScoreText(this.scene, font, 0xffffff)
    this.lengthText = new ScoreText(this.scene, font, 0xffff88)
    this.toUpdate.add(() => { // show scores
      const start = this.snake.radius + 2.5
      this.scoreText?.placeOnCells(this.snake.pos, this.pivot.rotation.y, start, (x, z) => this.#cellTopAt(x, z))

      const backward = Vec2.atAngle(this.snake.theta).times(-1.4)
      if (this.lengthText) this.lengthText.score = this.snake.getLength() / 10
      this.lengthText?.placeOnCells(this.snake.pos.plus(backward), this.pivot.rotation.y, start, (x, z) => this.#cellTopAt(x, z))
    })

    await this.hand.start()
    this.lastHandRecord.value = null
  }

  start() {
    // Reset objects
    this.snake.reset(new Vec2(this.height/4, this.width/2))
    this.enemySnake.reset(new Vec2(this.height * Math.random(), this.width * Math.random()))
    this.scoreText?.reset()
    this.coin.reset()
    this.timer.reset()

    // Set update interface
    const int: SceneInterface = {
      getCells: () => this.cells,
      getWorldDims: () => new Vec2(this.height, this.width),

      getHandRecord: () => this.lastHandRecord.value,

      addScore: (score) => (this.scoreText) ? this.scoreText.score += score : undefined,
      tryGrabCoin: (pos, radius) => this.coin.tryGetGrabbed(this.coinAudio, pos, radius),
      playPingAt: (pos) => this.coinAudio.playPingAt(pos),

      getSnakeLength: () => this.snake.getLength(),
      getEnemySnakeSnapshots: () => this.enemySnake.getSnapshots()
    }

    // Set main loop
    this.renderer.setAnimationLoop((time) => {
      this.timer.update(time)
      const delta = this.timer.getDelta()

      if (this.snake.dead) {
        if (this.lengthText) this.lastScore.value = this.lengthText.score
        this.bestScore.value = Math.max(this.bestScore.value, this.lastScore.value)
        this.start()
      }

      for (const cell of this.cells) cell.reset()
      for (const update of this.toUpdate) update(delta, int) // hand, textScores, snake...
      for (const cell of this.cells) cell.applyEmits(this.width, this.height)

      this.pivot.position.set(this.snake.pos.x, 0, this.snake.pos.z)
      this.pivot.rotation.y = Math.PI / 2 - this.snake.theta
      this.camera.lookAt(this.snake.pos.x, 1.5, this.snake.pos.z)
      this.composer.render()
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
