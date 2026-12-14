import * as faceapi from '@vladmandic/face-api'

let loaded: Promise<void> | null = null
export function muatModel() {
  if (!loaded) {
    loaded = (async () => {
      await faceapi.nets.tinyFaceDetector.loadFromUri('/models')
      await faceapi.nets.faceLandmark68Net.loadFromUri('/models')
      await faceapi.nets.faceRecognitionNet.loadFromUri('/models')
    })()
  }
  return loaded
}

const opsi = () => new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 })

export async function deteksi(video: HTMLVideoElement) {
  return faceapi.detectSingleFace(video, opsi()).withFaceLandmarks().withFaceDescriptor()
}

export async function mulaiKamera(video: HTMLVideoElement) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false })
  video.srcObject = stream
  await video.play()
  return stream
}
export const hentiKamera = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop())

const jarak = (a: faceapi.Point, b: faceapi.Point) => Math.hypot(a.x - b.x, a.y - b.y)
/** Eye Aspect Ratio: kecil (< ~0.22) berarti mata tertutup. */
function ear(p: faceapi.Point[]) {
  return (jarak(p[1], p[5]) + jarak(p[2], p[4])) / (2 * jarak(p[0], p[3]))
}
export function rataEAR(landmarks: faceapi.FaceLandmarks68) {
  return (ear(landmarks.getLeftEye()) + ear(landmarks.getRightEye())) / 2
}

export const jarakWajah = (a: number[] | Float32Array, b: number[] | Float32Array) => faceapi.euclideanDistance(a as number[], b as number[])

export const gabungDeskriptor = (list: Float32Array[]) => {
  const out = new Array(128).fill(0)
  list.forEach((d) => d.forEach((v, i) => (out[i] += v / list.length)))
  return out as number[]
}
