import { createWorker } from 'tesseract.js'

export interface ExtractedBillFields {
  billNumber: string
  billDate: string
  transporterId: string
  detectedTransporterName: string
  vehicleNumber: string
  freightCharges: string
  loadingCharges: string
  unloadingCharges: string
  otherCharges: string
  gstAmount: string
  rawText: string
}

const MONTH_MAP: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
}

function normalizeDate(raw: string): string {
  const trimmed = raw.trim()
  const iso = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`
  }
  const dmy = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/)
  if (dmy) {
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3]
    const month = Number(dmy[2])
    const day = Number(dmy[1])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  const dMonY = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/)
  if (dMonY) {
    const m = MONTH_MAP[dMonY[2].toLowerCase()]
    if (m) {
      return `${dMonY[3]}-${m}-${dMonY[1].padStart(2, '0')}`
    }
  }
  return ''
}

function extractAmountForKeywords(lines: string[], keywords: RegExp): string {
  for (const line of lines) {
    if (keywords.test(line)) {
      const nums = line.match(/(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi)
      if (nums && nums.length > 0) {
        const last = nums[nums.length - 1].replace(/[^0-9.]/g, '')
        const parsed = Number(last)
        if (Number.isFinite(parsed) && parsed > 0) {
          return parsed.toFixed(2)
        }
      }
    }
  }
  return ''
}

/**
 * Render an ImageBitmap rotated by `angleDeg` (0, 90, 180, 270) with grayscale + contrast boost.
 */
async function renderRotatedForOcr(bitmap: ImageBitmap, angleDeg: number): Promise<Blob | null> {
  const maxDim = 1800
  const minDim = 900
  const baseW = angleDeg === 90 || angleDeg === 270 ? bitmap.height : bitmap.width
  let scale = 1
  if (baseW > maxDim) {
    scale = maxDim / baseW
  } else if (baseW < minDim) {
    scale = Math.min(2, minDim / baseW)
  }

  const drawW = Math.round(bitmap.width * scale)
  const drawH = Math.round(bitmap.height * scale)
  const canvasW = angleDeg === 90 || angleDeg === 270 ? drawH : drawW
  const canvasH = angleDeg === 90 || angleDeg === 270 ? drawW : drawH

  const canvas = document.createElement('canvas')
  canvas.width = canvasW
  canvas.height = canvasH
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvasW, canvasH)
  ctx.save()
  ctx.translate(canvasW / 2, canvasH / 2)
  ctx.rotate((angleDeg * Math.PI) / 180)
  ctx.drawImage(bitmap, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()

  const imgData = ctx.getImageData(0, 0, canvasW, canvasH)
  const data = imgData.data
  const contrast = 1.35
  const intercept = 128 * (1 - contrast)
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    const boosted = Math.max(0, Math.min(255, gray * contrast + intercept))
    data[i] = boosted
    data[i + 1] = boosted
    data[i + 2] = boosted
  }
  ctx.putImageData(imgData, 0, 0)

  return await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
}

function scoreOcrText(text: string, confidence: number): number {
  const keywordHits = (
    text.match(/\b(bill|invoice|cn|gr|lr|bilty|freight|total|date|booking|transport|logistics|gst|weight)\b/gi) || []
  ).length
  const alphaWords = (text.match(/[A-Za-z]{3,}/g) || []).length
  return confidence + keywordHits * 12 + Math.min(alphaWords, 30)
}

export async function extractTextFromImage(
  file: File,
  onProgress?: (progressPct: number) => void
): Promise<string> {
  let currentStage = 0
  let totalStages = 1
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        const pct = Math.round(((currentStage + m.progress) / totalStages) * 100)
        onProgress(Math.min(99, pct))
      }
    },
  })

  try {
    if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
      const { data } = await worker.recognize(file)
      return data.text || ''
    }

    const bitmap = await createImageBitmap(file)
    try {
      // Try 0° first; if sideways/upside-down (common with phone photos), try 270°, 90°, 180°
      const angles = [0, 270, 90, 180]
      let bestText = ''
      let bestScore = -1

      for (let idx = 0; idx < angles.length; idx++) {
        const angle = angles[idx]
        currentStage = idx
        totalStages = idx === 0 ? 1 : angles.length

        const blob = await renderRotatedForOcr(bitmap, angle)
        if (!blob) continue
        const { data } = await worker.recognize(blob)
        const text = data.text || ''
        const score = scoreOcrText(text, data.confidence || 0)

        if (score > bestScore) {
          bestScore = score
          bestText = text
        }

        // Only skip checking other rotations if 0° is genuinely upright with strong keyword hits
        const uprightHits = (
          text.match(/\b(bill|invoice|cn|gr|lr|bilty|freight|total|date|booking|transport|logistics|gst|weight|consignor|consignee)\b/gi) || []
        ).length
        if (idx === 0 && (data.confidence || 0) >= 72 && uprightHits >= 3) {
          break
        }
      }

      if (onProgress) onProgress(100)
      return bestText
    } finally {
      bitmap.close()
    }
  } finally {
    await worker.terminate()
  }
}

export function parseTransportBillText(
  rawText: string,
  transporters: { id: string; companyName: string }[]
): ExtractedBillFields {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  // 1. Bill / CN / Bilty / LR / Invoice / GR / Challan Number (exclude GST/PAN/Phone/Account/IFSC)
  let billNumber = ''
  const billLines = lines.filter(
    (l) => !/\b(gst|enr|pan|msme|udyam|ifsc|account|mob|phone|customer\s*care|ebn|e-?way)\b/i.test(l)
  )
  const billText = billLines.join('\n')
  const billPatterns = [
    /\b(?:cn|c\.n\.?|gr|g\.r\.?|lr|l\.r\.?|bilty|bill|invoice|inv|challan|receipt)[.\s]*(?:no\.?|number|num|#)?[\s:;-]+([A-Z0-9/-]{3,24})/i,
    /\b(?:no\.?|#)\s*[:;-]\s*([A-Z0-9/-]{3,24})/i,
    /\b(CNN\d{4,12})\b/i,
  ]
  for (const pat of billPatterns) {
    const m = billText.match(pat)
    if (m && m[1]) {
      const candidate = m[1].trim()
      if (!/^\d{10}$/.test(candidate) && /\d/.test(candidate)) {
        billNumber = candidate
        break
      }
    }
  }

  // 2. Bill Date (including "Booking Dt. : 16-12-2026")
  let billDate = ''
  const datePatterns = [
    /(?:booking\s*dt\.?|booking\s*date|bill\s*dt\.?|bill\s*date|date|dt\.?)[\s:;-]*(\d{1,2}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{2,4})/i,
    /(?:booking\s*dt\.?|booking\s*date|bill\s*dt\.?|bill\s*date|date|dt\.?)[\s:;-]*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
    /(?:booking\s*dt\.?|booking\s*date|bill\s*dt\.?|bill\s*date|date|dt\.?)[\s:;-]*(\d{1,2}\s+[A-Za-z]+,?\s+\d{4})/i,
    /\b(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})\b/,
    /\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/,
  ]
  for (const pat of datePatterns) {
    const m = rawText.match(pat)
    if (m && m[1]) {
      const normalized = normalizeDate(m[1].replace(/\s+/g, ''))
      if (normalized) {
        billDate = normalized
        break
      }
    }
  }
  if (!billDate) {
    billDate = new Date().toISOString().slice(0, 10)
  }

  // 3. Vehicle Number (Indian plate pattern e.g. BR-31-AB-1234 or MH01AB1234)
  let vehicleNumber = ''
  const vehMatch = rawText.match(/\b([A-Z]{2}[-\s]?\d{2}[-\s]?[A-Z]{1,3}[-\s]?\d{4})\b/i)
  if (vehMatch) {
    vehicleNumber = vehMatch[1].toUpperCase().replace(/\s+/g, '-')
  }

  // 4. Transporter Matching or Detection
  let transporterId = ''
  let detectedTransporterName = ''
  const lowerText = rawText.toLowerCase()
  for (const t of transporters) {
    const name = t.companyName.trim().toLowerCase()
    if (name && lowerText.includes(name)) {
      transporterId = t.id
      detectedTransporterName = t.companyName
      break
    }
  }
  if (!detectedTransporterName) {
    const trLine = lines.find(
      (l) =>
        /(transport|logistics|cargo|roadlines|carriers|freight|travels|movers)/i.test(l) &&
        !/@|e-?mail|mob\.?|phone|head\s*office|address|gst|pan\s*no|msme|consignor|consignee|charges/i.test(l)
    )
    if (trLine) {
      detectedTransporterName = trLine.replace(/^[^A-Za-z0-9]+/, '').slice(0, 80)
    }
  }

  // 5. Monetary Charges
  let freightCharges = extractAmountForKeywords(lines, /\b(freight|lorry\s*hire|bhada|hire\s*charges)\b/i)
  const loadingCharges = extractAmountForKeywords(lines, /\b(loading|hamali)\b/i)
  const unloadingCharges = extractAmountForKeywords(lines, /\b(unloading)\b/i)
  const otherCharges = extractAmountForKeywords(lines, /\b(other|misc|detention|toll|bilty\s*charge)\b/i)
  const gstAmount = extractAmountForKeywords(lines, /\b(gst|cgst|sgst|igst|tax)\b/i)

  if (!freightCharges) {
    freightCharges = extractAmountForKeywords(lines, /\b(grand\s*total|net\s*amount|net\s*payable|total\s*amount|total|balance)\b/i)
  }
  if (!freightCharges) {
    const pckgsMatch = rawText.match(/\bpckgs?\b[^\d]*(\d+(?:\.\d+)?)/i)
    const rateMatch = rawText.match(/\brate\s*[:-]?\s*(\d+(?:\.\d+)?)/i)
    if (pckgsMatch && rateMatch) {
      const computed = Number(pckgsMatch[1]) * Number(rateMatch[1])
      if (Number.isFinite(computed) && computed > 0) {
        freightCharges = computed.toFixed(2)
      }
    }
  }

  return {
    billNumber,
    billDate,
    transporterId,
    detectedTransporterName,
    vehicleNumber,
    freightCharges,
    loadingCharges,
    unloadingCharges,
    otherCharges,
    gstAmount,
    rawText,
  }
}
