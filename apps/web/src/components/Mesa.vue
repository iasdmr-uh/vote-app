<script setup lang="ts">
import { es } from '../locale/es'
import ActaImpresa from './ActaImpresa.vue'
import ModeratorAssemblyScreen from './ModeratorAssemblyScreen.vue'
import ModeratorAttendanceScreen from './ModeratorAttendanceScreen.vue'
import ModeratorConfirmDialog from './ModeratorConfirmDialog.vue'
import ModeratorMenu from './ModeratorMenu.vue'
import ModeratorProjectorScreen from './ModeratorProjectorScreen.vue'
import ModeratorVotingScreen from './ModeratorVotingScreen.vue'
import { useAssembly } from '../useAssembly'
import { useMesa } from '../useMesa'

const { syncing, state, moderatorAuthState, printingActa, mesaScreen, refresh } = useAssembly()
const { moderatorCredential, signInModerator } = useMesa()
</script>

<template>
  <ModeratorConfirmDialog />
  <section v-if="moderatorAuthState === 'validating'" class="card join-card" aria-live="polite">
    <h1>{{ es.moderator.verifyingAccess }}</h1>
  </section>
  <section v-else-if="moderatorAuthState === 'validation_error'" class="validation-state">
    <header class="validation-heading"><h1>{{ es.moderator.validationErrorHeading }}</h1></header>
    <section class="card join-card validation-card">
      <h2>{{ es.moderator.validationFailed }}</h2>
      <button class="primary" :disabled="syncing" @click="refresh()">{{ syncing ? es.moderator.retrying : es.moderator.retryValidation }}</button>
    </section>
  </section>
  <section v-else-if="moderatorAuthState !== 'authenticated'" class="card join-card">
    <h1>{{ es.moderator.title }}</h1>
    <form @submit.prevent="signInModerator"><label>{{ es.moderator.credentialLabel }}<input v-model="moderatorCredential" type="password" autocomplete="current-password" required /></label><button class="primary">{{ es.moderator.continue }}</button></form>
  </section>
  <div v-else-if="moderatorAuthState === 'authenticated' && mesaScreen" class="mesa-shell">
    <ModeratorMenu />
    <div class="mesa-screen">
      <ModeratorAssemblyScreen v-if="mesaScreen === 'assembly'" />
      <ModeratorVotingScreen v-else-if="mesaScreen === 'voting'" />
      <ModeratorAttendanceScreen v-else-if="mesaScreen === 'attendance'" />
      <ModeratorProjectorScreen v-else />
    </div>
  </div>
  <ActaImpresa v-if="printingActa && moderatorAuthState === 'authenticated' && state?.rounds" :state="state" />
</template>
