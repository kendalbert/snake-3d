<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, ref } from 'vue'
import { SceneClass } from 'public-logic'

const canvas = ref<HTMLCanvasElement>()
const handCanvas = ref<HTMLCanvasElement>()

const controller = shallowRef<SceneClass>()
const handError = ref("")
const handLog = computed(() => {
  const h = controller.value?.lastHandRecord?.value
  if (h === undefined) return "Loading..."
  else if (h === null) return "No hand detected."
  else return "" // `Thumb ${h.thumbExtended}\nIndex ${h.indexRad?.toPrecision(4)}`
})

onMounted(async () => {
  controller.value = new SceneClass(canvas.value!, handCanvas.value!, 60, 60)
  try { await controller.value.init() } catch (e) { handError.value = (e as Error).message }
  controller.value.start()
})

onBeforeUnmount(() => controller.value?.dispose())
</script>

<template>
  <div id="scene">
    <h1>SNAKE 3D</h1>
    <div id="scores">Last score: {{ controller?.lastScore }} | Best score: {{ controller?.bestScore }}</div>
    <canvas ref="canvas" />
  </div>

  <div id="cam-corner">
    <canvas ref="handCanvas" />
    <div id="hand-log">{{ handLog }}</div>
    <div v-if="handError" id="hand-log">{{ handError }}</div>
  </div>
</template>

<style>
#scene {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  min-width: 100vw;
  min-height: 100vh;
}
#scene canvas {
  position: relative;
  width: max(90%, 960px);
  height: max(90%, 540px);
  background: #202020;
  border-radius: 16px;
}

#scores {
  font-weight: bold;
}

#cam-corner {
  position: fixed;
  top: 8px;
  right: 8px;
  width: 240px;
  max-height: 180px;
  z-index: 1;
}
#cam-corner canvas {
  width: 240px;
  height: 180px;
  background: #000;
  border-radius: 16px;
}
#hand-log {
  color: #0a0;
  white-space: pre-wrap;
}
</style>
