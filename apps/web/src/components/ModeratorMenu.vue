<script setup lang="ts">
import { ref } from 'vue'
import { es } from '../locale/es'
import { mesaScreenPath, mesaScreens, type MesaScreen } from '../mesa-screens'
import { useAssembly } from '../useAssembly'

const { mesaScreen, goMesaScreen } = useAssembly()
const open = ref(false)

function choose(screen: MesaScreen) {
  open.value = false
  goMesaScreen(screen)
}
</script>

<template>
  <nav class="mesa-menu" :class="{ open }" :aria-label="es.moderator.screens.menuLabel">
    <button type="button" class="secondary mesa-menu-toggle" aria-controls="mesa-menu-list" :aria-expanded="open" @click="open = !open">{{ es.moderator.screens.menuButton }}</button>
    <ul id="mesa-menu-list" class="mesa-menu-list">
      <li v-for="screen in mesaScreens" :key="screen">
        <a :href="mesaScreenPath(screen)" :aria-current="screen === mesaScreen ? 'page' : undefined" @click.prevent="choose(screen)">{{ es.moderator.screens[screen] }}</a>
      </li>
    </ul>
  </nav>
</template>
