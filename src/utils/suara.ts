import { Capacitor } from '@capacitor/core'
import { TextToSpeech } from '@capacitor-community/text-to-speech'

export function bicara(pesan: string) {
  if (Capacitor.isNativePlatform()) {
    TextToSpeech.speak({
      text: pesan,
      lang: 'id-ID',
      rate: 0.95,
      pitch: 1,
      volume: 1,
      queueStrategy: 0,
    }).catch((error) => {
      console.error('Suara Android gagal:', error)
    })
    return
  }

  if (!('speechSynthesis' in window)) return

  window.speechSynthesis.cancel()

  const suara = new SpeechSynthesisUtterance(pesan)
  suara.lang = 'id-ID'
  suara.rate = 0.95
  suara.pitch = 1
  suara.volume = 1

  window.speechSynthesis.speak(suara)
}
