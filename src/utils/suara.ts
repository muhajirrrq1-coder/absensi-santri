export function bicara(pesan: string) {
  if (!('speechSynthesis' in window)) return

  window.speechSynthesis.cancel()

  const suara = new SpeechSynthesisUtterance(pesan)
  suara.lang = 'id-ID'
  suara.rate = 0.95
  suara.pitch = 1
  suara.volume = 1

  window.speechSynthesis.speak(suara)
}
