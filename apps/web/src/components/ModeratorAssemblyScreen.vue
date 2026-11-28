<script setup lang="ts">
import { es } from '../locale/es'
import { useAssembly } from '../useAssembly'
import { useMesa } from '../useMesa'

const {
  loading, state, assemblyId, completedAssemblies, liveAssembly, assemblyStatus, round, completionTime, formatDateTime,
} = useAssembly()
const {
  assemblyName, assemblyPeriod, assemblyStatusLabels, secrecyCleanupPendingRounds, voteOpen, otherPendingActas, openCompletedAssembly, openLiveAssembly,
  showPendingActas, retrySecrecyCleanup, completeAssembly, printActa, downloadActaSpreadsheet, downloadOperatorLog, deleteAssemblyData, createAssembly,
} = useMesa()
</script>

<template>
  <template v-if="!assemblyId">
    <section v-if="completedAssemblies.length" class="card after-assembly">
      <h2>{{ es.moderator.completedWithData }}</h2>
      <ul class="participant-list">
        <li v-for="item in completedAssemblies" :key="item.id">
          <span>{{ item.name }}<template v-if="item.completedAt"> · {{ formatDateTime(item.completedAt) }}</template></span>
          <button class="secondary" @click="openCompletedAssembly(item.id)">{{ es.moderator.openActaAndDelete }}</button>
        </li>
      </ul>
    </section>
    <section v-if="liveAssembly" class="card">
      <p class="eyebrow">{{ es.moderator.activeAssemblyEyebrow }}</p>
      <h2>{{ liveAssembly.name }}</h2>
      <button class="primary" @click="openLiveAssembly">{{ es.moderator.backToActive }}</button>
    </section>
    <section v-else class="card">
      <h2>{{ es.moderator.createAssembly }}</h2>
      <form @submit.prevent="createAssembly">
        <div class="assembly-fields">
          <label>{{ es.moderator.name }}<input v-model="assemblyName" required /></label>
          <label>{{ es.moderator.period }}<input v-model="assemblyPeriod" maxlength="60" :placeholder="es.moderator.periodPlaceholder" /></label>
        </div>
        <button class="primary" :disabled="loading">{{ es.moderator.createAssembly }}</button>
      </form>
    </section>
  </template>
  <template v-else>
    <p v-if="otherPendingActas.length" class="status-line pending-actas">{{ es.moderator.pendingActas(otherPendingActas.length) }} <button class="link-button" @click="showPendingActas">{{ es.moderator.viewPendingActas }}</button></p>
    <section v-if="secrecyCleanupPendingRounds.length" class="notice error" role="alert">
      <strong>{{ es.moderator.secrecyPending }}</strong> ({{ secrecyCleanupPendingRounds.map((item) => item.title).join(', ') }}).
      <button v-if="!voteOpen" class="secondary" :disabled="loading" @click="retrySecrecyCleanup">{{ es.moderator.retryCleanup }}</button>
    </section>
    <template v-if="assemblyStatus === 'completed'">
      <section class="status-panel assembly-completed" role="status"><span class="status-dot"></span><div><strong>{{ es.common.assemblyEnded }}</strong><p v-if="completionTime">{{ completionTime }}</p></div></section>
      <section class="card after-assembly">
        <p class="eyebrow">{{ es.moderator.afterAssemblyEyebrow }}</p>
        <h2>{{ es.moderator.actaAndDeletion }}</h2>
        <ol class="after-steps"><li v-for="step in es.moderator.afterSteps" :key="step">{{ step }}</li></ol>
        <div class="action-row">
          <button class="primary" @click="printActa">{{ es.moderator.printOrSavePdf }}</button>
          <button class="secondary" @click="downloadActaSpreadsheet">{{ es.moderator.downloadSpreadsheet }}</button>
          <button class="secondary" :disabled="loading" @click="downloadOperatorLog()">{{ es.moderator.downloadLog }}</button>
          <button class="danger" :disabled="loading" @click="deleteAssemblyData">{{ es.moderator.deleteData }}</button>
        </div>
        <p class="status-line"><button class="link-button" @click="showPendingActas">{{ es.moderator.closeActaKeep }}</button></p>
      </section>
    </template>
    <template v-else>
      <section class="card">
        <h2>{{ state?.assembly?.name }}</h2>
        <p class="status-line">{{ assemblyStatusLabels[assemblyStatus] }}</p>
      </section>
      <section v-if="assemblyStatus !== 'preparing'" class="card assembly-close">
        <div class="action-row"><h2>{{ es.moderator.finishAssembly }}</h2><button class="danger push-right" :disabled="loading || round?.status === 'open'" @click="completeAssembly">{{ es.moderator.finishAssemblyButton }}</button></div>
      </section>
    </template>
  </template>
</template>
