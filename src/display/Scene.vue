<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref } from 'vue'
import { Scene } from 'public-logic'

const canvas = ref<HTMLCanvasElement>()
let controller = ref<Scene>()

onMounted(() => controller.value = new Scene(canvas.value!, 20, 20))
onBeforeUnmount(() => controller.value!.dispose())
</script>

<template>
  <div class="scene-stage">
    <canvas ref="canvas" />
    <slot />
  </div>
</template>

<style>
.scene-stage {
  min-height: 100vh;
  min-width: 100vw;
  display: grid;
  place-items: center;
}

.scene-stage canvas {
  display: block;
  width: min(80%, 960px);
  height: min(80%, 540px);
  background: #202020;
}
</style>
