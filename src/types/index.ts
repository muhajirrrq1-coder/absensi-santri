export type Role = 'admin' | 'petugas'
export type Status = 'hadir' | 'terlambat' | 'izin' | 'sakit' | 'alfa'

export interface Santri {
  id: string
  nis: string
  nama: string
  jk: 'L' | 'P'
  tempatLahir: string
  tglLahir: string
  alamat: string
  wali: string
  hpWali: string
  kelasId: string
  kamarId: string
  halaqahId: string
  fotoUrl: string
  nfcUid: string
  wajahTerdaftar: boolean
  aktif: boolean
}

export interface Jadwal {
  id: string
  nama: string
  mulai: string
  selesai: string
  batasTerlambat: number
  aktif: boolean
}

export interface Absensi {
  id: string
  tanggal: string
  santriId: string
  nama: string
  nis: string
  kelasId: string
  kamarId: string
  jadwalId: string
  jadwalNama: string
  status: Status
  metode: 'nfc' | 'wajah' | 'manual'
}

export interface Ref { id: string; nama: string }
