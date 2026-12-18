/**
 * Pekerjaan kecil untuk kartu grafis (mengirim geometri dan citra) yang dicicil satu per frame.
 * Tanpa ini semuanya menumpuk di frame pertama saat kamera mendekat, tepat ketika gerakannya paling terlihat.
 */
const now = [] // citra untuk tempat yang sedang dilihat
const later = [] // persiapan untuk nanti
let rest = 0

/** `gap` = jumlah frame kosong sesudah pekerjaan ini; `urgent` = didahulukan dari persiapan lain */
export const addChore = (run, { gap = 0, urgent = false } = {}) => (urgent ? now : later).push({ run, gap })
export const clearChores = () => {
  now.length = later.length = rest = 0
}

/** dipanggil sekali per frame */
export function runChore() {
  if (rest > 0) return void rest--
  const job = now.shift() ?? later.shift()
  if (!job) return
  rest = job.gap
  job.run()
}
