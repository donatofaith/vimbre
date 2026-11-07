import { BlobSource, Input, MP4, OGG, WEBM } from 'mediabunny'

export async function audioSeconds(blob: Blob) {
  const format = blob.type.split(';')[0].toLowerCase()
  const input = new Input({ source: new BlobSource(blob), formats: [
    format === 'audio/mp4' ? MP4 : format === 'audio/ogg' ? OGG : WEBM,
  ] })
  try {
    const tracks = await input.getTracks()
    if (tracks.length !== 1 || !tracks[0].isAudioTrack()) return null
    const duration = await input.computeDuration(tracks) - Math.min(0, await input.getFirstTimestamp(tracks))
    return Number.isFinite(duration) && duration > 0 ? Math.ceil(duration) : null
  } catch {
    return null
  } finally {
    input.dispose()
  }
}
