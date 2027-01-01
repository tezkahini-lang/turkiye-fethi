// Shared by the Android WebView and standalone clients. Keep lazy screens separate.
export const gameOutput = {
  onlyExplicitManualChunks: true,
  manualChunks(id: string) {
    const file = id.split('\\').join('/').split('?')[0]
    if (file.includes('/node_modules/')) return 'runtime'
    if (file.includes('/public/atlas/')) return 'geography'
    if (file.includes('/game/ottomanQuiz')) return 'questions'
    if (file.includes('/resources/js/game/')) return 'simulation'
    if (/\/(Battlefield|Stronghold|Rampart47|CastleScene|Ship45|NavalScene|SeaBattle45|SeaAmbush)\.vue$/.test(file)) return 'scenes'
  }
}
