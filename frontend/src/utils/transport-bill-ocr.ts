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
  // YYYY-MM-DD or YYYY/MM/DD
  const iso = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`
  }
  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmy = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/)
  if (dmy) {
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3]
    const month = Number(dmy[2])
    const day = Number(dmy[1])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  // DD Mon YYYY (e.g. 15 Oct 2026)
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
        // Pick the last numeric token on the line (usually the amount column)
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

export async function extractTextFromImage(
  file: File,
  onProgress?: (progressPct: number) => void
): Promise<string> {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        onProgress(Math.round(m.progress * 100))
      }
    },
  })
  try {
    const { data } = await worker.recognize(file)
    return data.text || ''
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

  // 1. Bill / LR / Invoice / Bilty Number
  let billNumber = ''
  const billMatch = rawText.match(
    /(?:bill|invoice|inv|lr|l\.r\.|bilty|gr|g\.r\.|challan|receipt)\s*(?:no\.?|number|#|:|-)+\s*([A-Z0-9/-]{2,24})/i
  )
  if (billMatch) {
    billNumber = billMatch[1].trim()
  }

  // 2. Bill Date
  let billDate = ''
  const datePatterns = [
    /(?:date|dt\.?)\s*[:-]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})/i,
    /(?:date|dt\.?)\s*[:-]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
    /(?:date|dt\.?)\s*[:-]?\s*(\d{1,2}\s+[A-Za-z]+,?\s+\d{4})/i,
    /\b(\d{1,2}[-/]\d{1,2}[-/]\d{4})\b/,
    /\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/,
  ]
  for (const pat of datePatterns) {
    const m = rawText.match(pat)
    if (m && m[1]) {
      const normalized = normalizeDate(m[1])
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
    const trLine = lines.find((l) =>
      /(transport|logistics|cargo|roadlines|carriers|freight|travels|movers)/i.test(l)
    )
    if (trLine) {
      detectedTransporterName = trLine.slice(0, 80)
    }
  }

  // 5. Monetary Charges
  let freightCharges = extractAmountForKeywords(lines, /\b(freight|lorry\s*hire|bhada|hire\s*charges)\b/i)
  const loadingCharges = extractAmountForKeywords(lines, /\b(loading|hamali)\b/i)
  const unloadingCharges = extractAmountForKeywords(lines, /\b(unloading)\b/i)
  const otherCharges = extractAmountForKeywords(lines, /\b(other|misc|detention|toll|bilty\s*charge)\b/i)
  const gstAmount = extractAmountForKeywords(lines, /\b(gst|cgst|sgst|igst|tax)\b/i)

  if (!freightCharges) {
    freightCharges = extractAmountForKeywords(lines, /\b(grand\s*total|net\s*amount|total\s*amount|total)\b/i)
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
