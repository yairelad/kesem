import raw from './data/businessConfig.json'

export interface Service { id: string; name: string; durationMin: number }
export interface Review { authorAttribution?: { displayName?: string }; rating?: number; text?: { text?: string } }
export interface Photo { id: string; file: string; thumb: string; category: string; alt: string }

export const config = raw
export const maps = raw.mapsData
export const services: Service[] = raw.booking.services
export const reviews = maps.reviews as Review[]
export const photos: Photo[] = raw.media.galleryPhotos
export const videos = raw.media.galleryVideos as { file: string }[]
export const contact = raw.contact as { whatsapp: string | null; email: string | null }
export const closedDates = raw.booking.closedDates as string[]

export const asset = (path: string) => `/${path}`
export const photoById = (id: string) => photos.find((p) => p.id === id)
export const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? id

const { latitude: lat, longitude: lng } = maps.location
export const links = {
  tel: `tel:${maps.internationalPhoneNumber.replace(/[^+\d]/g, '')}`,
  maps: raw.shareLink,
  waze: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
  embed: `https://maps.google.com/maps?q=${lat},${lng}&z=15&hl=he&output=embed`,
}
