import { Cell } from "./cells";
import { HandRecord } from "./PlayerHand";

export interface SceneInterface {
  getCells: () => Cell[]
  getHandRecord: () => HandRecord | null | undefined
  addScore: (score: number) => void
}
