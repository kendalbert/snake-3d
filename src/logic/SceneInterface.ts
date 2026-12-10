import { Cell } from "./cells";
import { HandRecord } from "./PlayerHand";
import { Vec2 } from "./Vec2";

// Interface used so other elements can interact with the scene through their `update` method with limited access
export interface SceneInterface {
  getCells: () => Cell[]
  getWorldDims: () => Vec2

  getHandRecord: () => HandRecord | null | undefined

  addScore: (score: number) => void
  tryGrabCoin: (pos: Vec2, radius: number) => boolean
  playPingAt: (pos: Vec2) => void

  getSnakeLength: () => number
  getEnemySnakeSnapshots: () => Vec2[]
}
