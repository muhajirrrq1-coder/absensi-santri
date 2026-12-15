import { Capacitor } from '@capacitor/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CapacitorNfc } from '@capgo/capacitor-nfc'

export const nfcDidukung = () =>
  Capacitor.isNativePlatform()

export function useNFC(onUid: (uid: string) => void) {
  const [aktif, setAktif] = useState(false)
  const [error, setError] = useState('')
  const cb = useRef(onUid)
  const listener = useRef<{ remove: () => Promise<void> } | null>(null)

  cb.current = onUid

  const henti = useCallback(async () => {
    try {
      await CapacitorNfc.stopScanning()
      await listener.current?.remove()
      listener.current = null
    } catch {
      // Pemindaian mungkin sudah berhenti.
    }
    setAktif(false)
  }, [])

  const mulai = useCallback(async () => {
    setError('')

    try {
      const status = await CapacitorNfc.getStatus()

      if (status.status === 'NO_NFC') {
        throw new Error('Perangkat tidak memiliki perangkat keras NFC.')
      }

      if (status.status !== 'NFC_OK') {
        throw new Error('NFC belum aktif. Aktifkan NFC melalui Pengaturan HP.')
      }

      await listener.current?.remove()

      listener.current = await CapacitorNfc.addListener(
        'nfcEvent',
        (event) => {
          const bytes = event.tag?.id

          if (!bytes?.length) {
            setError('UID kartu tidak terbaca. Coba tempelkan kartu lagi.')
            return
          }

          const uid = bytes
            .map((byte) => (Number(byte) & 255).toString(16).padStart(2, '0'))
            .join(':')
            .toUpperCase()

          cb.current(uid)
        },
      )

      await CapacitorNfc.startScanning()
      setAktif(true)
    } catch (e: unknown) {
      await henti()
      setError(e instanceof Error ? e.message : 'Gagal mengaktifkan NFC.')
    }
  }, [henti])

  useEffect(() => {
    return () => {
      void CapacitorNfc.stopScanning()
      void listener.current?.remove()
    }
  }, [])

  return { aktif, error, mulai, henti }
}
