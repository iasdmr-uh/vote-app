<script setup lang="ts">
import { es } from '../locale/es'
import ModeratorParticipants from './ModeratorParticipants.vue'
import { useAssembly } from '../useAssembly'

const { assemblyId } = useAssembly()
</script>

<template>
  <section v-if="!assemblyId" class="card"><p class="status-line">{{ es.moderator.screens.noAssembly }}</p></section>
  <ModeratorParticipants v-else />
</template>
