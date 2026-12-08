import { shallowRef, type Ref } from 'vue'
import * as THREE from 'three'
import { PlayerHand, type HandRecord } from './PlayerHand.js'

type Animate = (delta: number) => void

class Cell {
  mesh: THREE.Mesh

  constructor(x: number, z: number) {
    const r = x/19
    const g = z/19

    const geometry = new THREE.BoxGeometry(1, 1, 1)
    const material = new THREE.MeshStandardMaterial({
      color: (r * 255 << 16) | (g * 255 << 8),
      roughness: 0.35,
      metalness: 0.15,
    })

    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.position.set(x, 0, z)
  }
}

export class Scene {
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer

  private canvas: HTMLCanvasElement
  private resizeObserver: ResizeObserver
  private timer: THREE.Timer

  private width: number
  private height: number
  private toAnimate: Set<Animate>
  private cells: Cell[][]
  private hand: PlayerHand
  lastHandRecord: Ref<HandRecord | null | undefined> = shallowRef(undefined) // for logs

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

    const toAnimate = new Set<Animate>()

    renderer.setAnimationLoop((time) => {
      timer.update(time)
      const delta = timer.getDelta()

      camera.rotateOnAxis(new THREE.Vector3(0, 1, 0), delta * Math.PI / 20)
      for (const anim of toAnimate) anim(delta)
      renderer.render(scene, camera)
    })

    const cells: Cell[][] = []
    for (let x = 0; x < height; x++) {
      cells[x] = []
      for (let z = 0; z < width; z++) {
        const cell = new Cell(x, z)
        cells[x][z] = cell
        scene.add(cell.mesh)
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
    this.toAnimate = toAnimate
    this.cells = cells

    this.hand = new PlayerHand(handCanvas)
    this.toAnimate.add(() => {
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

    this.toAnimate.clear()
    this.hand.dispose()
    this.scene.clear()

    for (const row of this.cells) {
      for (const cell of row) {
        cell.mesh.geometry.dispose();
        (cell.mesh.material as THREE.MeshStandardMaterial).dispose()
      }
    }
  }
}
