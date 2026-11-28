<script setup lang="ts">
import { es } from '../locale/es'
import ModeratorPresentationBar from './ModeratorPresentationBar.vue'
import { useAssembly } from '../useAssembly'

const { assemblyId, openProjectorWindow } = useAssembly()
</script>

<template>
  <section class="card projector-launch">
    <h2>{{ es.moderator.screens.projector }}</h2>
    <button type="button" class="primary" @click="openProjectorWindow">{{ es.common.openProjector }}</button>
  </section>
  <ModeratorPresentationBar v-if="assemblyId" />
</template>
