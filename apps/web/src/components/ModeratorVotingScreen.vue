<script setup lang="ts">
import { es } from '../locale/es'
import ModeratorNewBallotForm from './ModeratorNewBallotForm.vue'
import ModeratorPreparedBallot from './ModeratorPreparedBallot.vue'
import ModeratorPublishedBallot from './ModeratorPublishedBallot.vue'
import ModeratorResultsRecord from './ModeratorResultsRecord.vue'
import ModeratorVoteProgress from './ModeratorVoteProgress.vue'
import ModeratorVotingBallot from './ModeratorVotingBallot.vue'
import { useAssembly } from '../useAssembly'
import { useMesa } from '../useMesa'

const { loading, state, assemblyId, assemblyStatus, round } = useAssembly()
const { showNextBallotForm, preparedRunoff, moderatorWorkflow, currentRoundRecord, moderatorWorkflowStep, repeatAllOptions } = useMesa()
</script>

<template>
  <section v-if="!assemblyId" class="card"><p class="status-line">{{ es.moderator.screens.noAssembly }}</p></section>
  <template v-else>
    <ol class="workflow-steps" :aria-label="es.moderator.workflowLabel">
      <li v-for="(step, index) in moderatorWorkflow" :key="step" :class="{ complete: index < moderatorWorkflowStep, current: index === moderatorWorkflowStep && assemblyStatus !== 'completed' }" :aria-current="index === moderatorWorkflowStep && assemblyStatus !== 'completed' ? 'step' : undefined">
        <span class="workflow-step-number">{{ index < moderatorWorkflowStep ? '✓' : index + 1 }}</span><span>{{ step }}</span>
      </li>
    </ol>
    <section v-if="assemblyStatus !== 'completed'" class="card ballot-card">
      <ModeratorPreparedBallot v-if="preparedRunoff || round?.status === 'draft'" :prepared-runoff="preparedRunoff" :round="round" />
      <ModeratorPublishedBallot v-else-if="round?.status === 'published' && !showNextBallotForm && currentRoundRecord" :round="round" :current-round-record="currentRoundRecord" />
      <ModeratorVotingBallot v-else-if="round?.status === 'open' || (round?.status === 'closed' && !showNextBallotForm)" :round="round" :current-round-record="currentRoundRecord" />
      <div v-if="round?.status === 'annulled'" class="annulled-summary">
        <p class="eyebrow">{{ es.moderator.annulledEyebrow }}</p>
        <h2 class="ballot-title">{{ round.title }}</h2>
        <div class="action-row"><p v-if="round.annulReason" class="status-line">{{ round.annulReason }}</p><button class="secondary push-right" :disabled="loading" @click="repeatAllOptions(state?.rounds?.find((item) => item.id === round?.id))">{{ es.moderator.repeatSameOptions }}</button></div>
      </div>
      <ModeratorNewBallotForm v-if="!round || round.status === 'annulled' || (['published', 'closed'].includes(round.status) && showNextBallotForm)" :round="round" />
    </section>
    <ModeratorVoteProgress />
    <ModeratorResultsRecord />
  </template>
</template>
