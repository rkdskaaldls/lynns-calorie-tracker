import type { Macros } from '../types'

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'

async function chatCompletion(
  apiKey: string,
  model: string,
  messages: { role: 'system' | 'user' | 'assistant'; content: unknown }[],
  temperature = 0.4,
) {
  const res = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(err || `OpenAI error ${res.status}`)
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  return json.choices?.[0]?.message?.content?.trim() ?? ''
}

export type LabelParseResult = {
  name: string
  calories: number
  macros?: Macros
  servingNote?: string
}

export async function parseNutritionLabel(
  apiKey: string,
  model: string,
  imageDataUrl: string,
): Promise<LabelParseResult> {
  const content = await chatCompletion(
    apiKey,
    model,
    [
      {
        role: 'system',
        content:
          'You read nutrition facts labels (Korean or English). Return ONLY valid JSON with keys: name (string — use the language on the label), calories (number, kcal per serving), protein (number or null), carbs (number or null), fat (number or null), servingNote (string). No markdown.',
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'Extract nutrition from this label image.',
          },
          {
            type: 'image_url',
            image_url: { url: imageDataUrl },
          },
        ],
      },
    ],
    0.1,
  )

  const cleaned = content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
  const parsed = JSON.parse(cleaned) as {
    name?: string
    nameKo?: string
    calories?: number
    protein?: number | null
    carbs?: number | null
    fat?: number | null
    servingNote?: string
  }

  const macros: Macros = {}
  if (typeof parsed.protein === 'number') macros.protein = parsed.protein
  if (typeof parsed.carbs === 'number') macros.carbs = parsed.carbs
  if (typeof parsed.fat === 'number') macros.fat = parsed.fat

  return {
    name: parsed.nameKo || parsed.name || 'Unknown',
    calories: Number(parsed.calories) || 0,
    macros: Object.keys(macros).length ? macros : undefined,
    servingNote: parsed.servingNote || undefined,
  }
}
