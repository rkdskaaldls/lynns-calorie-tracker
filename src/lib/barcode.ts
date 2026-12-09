import type { Macros } from '../types'

export type BarcodeProduct = {
  name: string
  nameKo?: string
  calories: number
  macros?: Macros
  servingNote?: string
  barcode: string
}

type OffProduct = {
  product_name?: string
  product_name_en?: string
  product_name_ko?: string
  brands?: string
  nutriments?: {
    'energy-kcal_serving'?: number
    'energy-kcal_100g'?: number
    proteins_serving?: number
    proteins_100g?: number
    carbohydrates_serving?: number
    carbohydrates_100g?: number
    fat_serving?: number
    fat_100g?: number
  }
  serving_size?: string
}

export async function lookupBarcode(
  code: string,
): Promise<BarcodeProduct | null> {
  const cleaned = code.replace(/\D/g, '')
  if (!cleaned) return null

  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${cleaned}.json`,
  )
  if (!res.ok) return null
  const json = (await res.json()) as { status?: number; product?: OffProduct }
  if (json.status !== 1 || !json.product) return null

  const p = json.product
  const n = p.nutriments || {}
  const useServing =
    typeof n['energy-kcal_serving'] === 'number' &&
    n['energy-kcal_serving'] > 0

  const calories = useServing
    ? n['energy-kcal_serving']!
    : n['energy-kcal_100g'] || 0

  const macros: Macros = {
    protein: useServing ? n.proteins_serving : n.proteins_100g,
    carbs: useServing ? n.carbohydrates_serving : n.carbohydrates_100g,
    fat: useServing ? n.fat_serving : n.fat_100g,
  }

  const name =
    p.product_name_en ||
    p.product_name ||
    p.brands ||
    `Product ${cleaned}`

  const nameKo = p.product_name_ko || undefined

  return {
    name,
    nameKo,
    calories: Math.round(calories),
    macros: {
      protein:
        typeof macros.protein === 'number'
          ? Math.round(macros.protein * 10) / 10
          : undefined,
      carbs:
        typeof macros.carbs === 'number'
          ? Math.round(macros.carbs * 10) / 10
          : undefined,
      fat:
        typeof macros.fat === 'number'
          ? Math.round(macros.fat * 10) / 10
          : undefined,
    },
    servingNote: useServing
      ? p.serving_size || 'per serving'
      : 'per 100g (no serving data)',
    barcode: cleaned,
  }
}

export async function scanBarcodeFromVideo(
  video: HTMLVideoElement,
): Promise<string | null> {
  const Detector = (
    window as unknown as {
      BarcodeDetector?: new (opts?: {
        formats?: string[]
      }) => {
        detect: (
          source: HTMLVideoElement,
        ) => Promise<{ rawValue: string }[]>
      }
    }
  ).BarcodeDetector

  if (!Detector) return null

  const detector = new Detector({
    formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'],
  })
  const codes = await detector.detect(video)
  return codes[0]?.rawValue ?? null
}

export function supportsBarcodeDetector() {
  return typeof (window as unknown as { BarcodeDetector?: unknown })
    .BarcodeDetector !== 'undefined'
}
