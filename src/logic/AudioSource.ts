import * as THREE from 'three'
import { Vec2 } from './Vec2'

const PING_SOUND_FILE = "./assets/sunovia-sonar-ping.mp3"

// Used to play a "ping" sound spacially from anywhere on the scene
export class AudioSource {
  private listener = new THREE.AudioListener()
  private origin = new THREE.Object3D()
  private sound: THREE.PositionalAudio

  constructor(parent: THREE.Object3D, listenerParent: THREE.Object3D) {
    parent.add(this.origin)
    listenerParent.add(this.listener)

    const sound = new THREE.PositionalAudio(this.listener)
    sound.setVolume(15)
    sound.setRefDistance(5)
    sound.setRolloffFactor(1)
    sound.setDistanceModel('inverse')
    sound.setDirectionalCone(200, 400, 0.3)
    this.sound = sound
    this.origin.add(sound);
  }

  playPingAt(pos: Vec2) {
    this.origin.position.set(pos.x, 0, pos.z)

    new THREE.AudioLoader().load(PING_SOUND_FILE, data => {
      this.sound.stop()
      this.sound.setBuffer(data)
      this.sound.play()
    })
  }
}
