import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import type { Landmark } from '@mediapipe/tasks-vision'

const HAND_CONNECTIONS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
                         [9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

export type HandRecord = { leftHand: boolean, thumbExtended: boolean; indexRad: number }

export class PlayerHand {
  private landmarker: HandLandmarker | undefined
  private video = document.createElement('video') // create here so it doesn't show up on the screen
  private ctx: CanvasRenderingContext2D

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
    this.video.muted = true
    this.video.playsInline = true
  }

  async start() {
    this.video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
    await this.video.play()

    // Init media pipeline
    const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm')
    this.landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 1,
    })
  }

  // Draw the hand on top of the camera capture
  #draw(ctx: CanvasRenderingContext2D, lm: Landmark[]) {
    const w = ctx.canvas.width, h = ctx.canvas.height
    ctx.save()
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
    if (this.video.readyState >= 2) ctx.drawImage(this.video, 0, 0, w, h)
    else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h) }
    ctx.restore()
    if (!lm.length) return
    ctx.fillStyle = '#e1611e'
    ctx.strokeStyle = '#e1611e'
    for (const l of lm) {
      ctx.beginPath()
      ctx.arc((1 - l.x) * w, l.y * h, 4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.beginPath()
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.moveTo((1 - lm[a].x) * w, lm[a].y * h)
      ctx.lineTo((1 - lm[b].x) * w, lm[b].y * h)
    }
    ctx.stroke()
  }

  // Only the index angle is used due to time constraints
  #describe(lm: Landmark[], handedness: string): HandRecord {
    const leftHand = handedness === 'Left'
    const thumbExtended = leftHand ? lm[4].x < lm[3].x : lm[4].x > lm[3].x

    const dx = lm[6].x - lm[8].x
    const dy = lm[6].y - lm[8].y
    const indexRad = Math.atan2(dx, dy)

    return { leftHand, thumbExtended, indexRad }
  }

  // Used to update the scene's `lastHandRecord` field, which is used by the frontend to indicate if the hand is detected
  tick(): HandRecord | null | undefined {
    if (!this.landmarker || this.video.readyState < 2) return undefined

    this.#draw(this.ctx, [])  // webcam background every frame
    const result = this.landmarker.detectForVideo(this.video, performance.now())
    if (!result.landmarks.length) return null

    const lm = result.landmarks[0]
    this.#draw(this.ctx, lm)
    const handedness = result.handedness[0]?.[0]?.categoryName ?? ''
    return this.#describe(lm, handedness)
  }

  dispose() {
    const stream = this.video.srcObject as MediaStream | null
    stream?.getTracks().forEach(t => t.stop())
    this.video.pause()
    this.video.srcObject = null
  }
}
