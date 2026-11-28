export const mesaScreens = ['assembly', 'voting', 'attendance', 'projector'] as const

export type MesaScreen = (typeof mesaScreens)[number]

export function mesaScreenPath(screen: MesaScreen) {
  return `/moderator/${screen}`
}

export function mesaScreenOf(path: string): MesaScreen | null {
  const segment = /^\/moderator\/([^/]+)\/?$/.exec(path)?.[1]
  return mesaScreens.find((screen) => screen === segment) ?? null
}

export function defaultMesaScreen(hasLiveAssembly: boolean): MesaScreen {
  return hasLiveAssembly ? 'voting' : 'assembly'
}
