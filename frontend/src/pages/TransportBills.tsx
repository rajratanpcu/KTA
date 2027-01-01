import { FormEvent, useState } from 'react'
import {
  FileText,
  Upload,
  Eye,
  Pencil,
  Trash2,
  Plus,
  DollarSign,
  Search,
  AlertCircle,
  CheckCircle,
  Camera,
  IndianRupee,
  Building2,
  ExternalLink,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import {
  demoTransportBills,
  demoTransporters,
  demoTransportPayments,
} from '@/data/transportData'
import type { TransportBill } from '@/types/transport'
import { useCreateTransportBill, useUpdateTransportBill, useCreateTransportPayment, useCreateTransporter, useTransportBills, useTransporters, useTransportPayments, useUploadTransportDocument } from '@/hooks/use-transport-queries'
import { useProducts } from '@/hooks/use-core-queries'
import type { TransportBillItemRequest } from '@/services/transport-api'
import { useToast } from '@/components/ui/toast'
import { Label } from '@/components/ui/label'
import { extractTextFromImage, parseTransportBillText } from '@/utils/transport-bill-ocr'
import type { TransportBillResponse, TransportPaymentResponse, TransporterResponse } from '@/services/transport-api'
import type { TransportPayment, Transporter } from '@/types/transport'

function toTransportBill(response: TransportBillResponse): TransportBill {
  return {
    ...response,
    id: String(response.id),
    transporterId: String(response.transporterId),
    status: response.status as TransportBill['status'],
    scannedDocumentId: response.scannedDocumentId,
    scannedDocumentUrl: response.scannedDocumentUrl ?? undefined,
    scannedDocumentName: response.scannedDocumentName ?? undefined,
    scannedDocumentType: response.scannedDocumentType ?? undefined,
    createdBy: String(response.createdById),
    items: response.items.map((item) => ({
      ...item,
      id: String(item.id),
      productId: item.productId == null ? undefined : String(item.productId),
    })),
  }
}

const API_BASE_URL =
  ((import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL) ||
  'http://localhost:8080'

interface UploadedPreviewItem {
  name: string
  type: string
  url: string
  documentId: number
}

function toTransportPayment(response: TransportPaymentResponse): TransportPayment {
  return {
    ...response,
    id: String(response.id),
    transporterId: String(response.transporterId),
    createdBy: String(response.createdById),
    paymentMethod: response.paymentMethod as TransportPayment['paymentMethod'],
    allocations: response.allocations.map((allocation) => ({
      ...allocation,
      id: String(allocation.id),
      paymentId: String(allocation.paymentId),
      billId: String(allocation.billId),
    })),
  }
}

export default function TransportBills() {
  const transportBillsQuery = useTransportBills()
  const transportersQuery = useTransporters()
  const transportPaymentsQuery = useTransportPayments()
  const uploadDocumentMutation = useUploadTransportDocument()
  const createBillMutation = useCreateTransportBill()
  const updateBillMutation = useUpdateTransportBill()
  const createPaymentMutation = useCreateTransportPayment()
  const createTransporterMutation = useCreateTransporter()
  const { data: catalogProducts } = useProducts()
  const { addToast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [transporterFilter, setTransporterFilter] = useState('all')
  const [isScanOpen, setIsScanOpen] = useState(false)
  const [isReviewOpen, setIsReviewOpen] = useState(false)
  const [isAddTransporterOpen, setIsAddTransporterOpen] = useState(false)
  const [selectedBill, setSelectedBill] = useState<TransportBill | null>(null)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [viewMode, setViewMode] = useState<'bills' | 'transporters' | 'payments'>('bills')
  const [uploadedPreviews, setUploadedPreviews] = useState<UploadedPreviewItem[]>([])
  const [activePreviewIdx, setActivePreviewIdx] = useState(0)
  const [savedDocUrl, setSavedDocUrl] = useState<string | null>(null)
  const [savedDocIsPdf, setSavedDocIsPdf] = useState(false)
  const [savedDocName, setSavedDocName] = useState('')
  const [loadingDoc, setLoadingDoc] = useState(false)
  const [scanError, setScanError] = useState('')
  const [isExtracting, setIsExtracting] = useState(false)
  const [ocrProgress, setOcrProgress] = useState<number>(0)
  const [ocrRawText, setOcrRawText] = useState('')
  const [detectedTransporterName, setDetectedTransporterName] = useState('')
  const [customTransporterName, setCustomTransporterName] = useState('')
  const [reviewForm, setReviewForm] = useState({
    billNumber: '',
    billDate: new Date().toISOString().slice(0, 10),
    transporterId: '',
    vehicleNumber: '',
    freightCharges: '',
    loadingCharges: '',
    unloadingCharges: '',
    otherCharges: '',
    gstAmount: '',
  })
  const [uploadedDocumentId, setUploadedDocumentId] = useState<number | null>(null)
  const [editingBillId, setEditingBillId] = useState<number | null>(null)
  const [isViewOpen, setIsViewOpen] = useState(false)
  const [billItems, setBillItems] = useState<TransportBillItemRequest[]>([])
  const [billError, setBillError] = useState('')
  const [transporterError, setTransporterError] = useState('')

  const bills = transportBillsQuery.isError
    ? demoTransportBills
    : (transportBillsQuery.data ?? []).map(toTransportBill)
  const summary = bills.reduce(
    (result, bill) => {
      result.total += 1
      result.totalAmount += bill.totalAmount
      result.totalPaid += bill.amountPaid
      result.outstanding += bill.balanceDue
      if (bill.status === 'PENDING') result.unpaid += 1
      if (bill.status === 'PARTIALLY_PAID') result.partiallyPaid += 1
      if (bill.status === 'PAID') result.paid += 1
      return result
    },
    { total: 0, totalAmount: 0, totalPaid: 0, outstanding: 0, unpaid: 0, partiallyPaid: 0, paid: 0 },
  )
  const transporters: Transporter[] = transportersQuery.isError
    ? demoTransporters
    : (transportersQuery.data ?? []).map((transporter: TransporterResponse) => {
      const transporterBills = bills.filter((bill) => bill.transporterId === String(transporter.id))
      return {
        ...transporter,
        id: String(transporter.id),
        totalBills: transporterBills.length,
        totalAmount: transporterBills.reduce((total, bill) => total + bill.totalAmount, 0),
        totalPaid: transporterBills.reduce((total, bill) => total + bill.amountPaid, 0),
        outstandingBalance: transporterBills.reduce((total, bill) => total + bill.balanceDue, 0),
      }
    })
  const payments: TransportPayment[] = transportPaymentsQuery.isError
    ? demoTransportPayments
    : (transportPaymentsQuery.data ?? []).map(toTransportPayment)

  const filteredBills = bills.filter((bill) => {
    const matchesSearch =
      bill.billNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      bill.transporterName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (bill.purchaseReference && bill.purchaseReference.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesStatus = statusFilter === 'all' || bill.status === statusFilter
    const matchesTransporter = transporterFilter === 'all' || bill.transporterId === transporterFilter
    return matchesSearch && matchesStatus && matchesTransporter
  })

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'PAID': return 'success'
      case 'PARTIALLY_PAID': return 'warning'
      case 'PENDING': return 'secondary'
      case 'OVERDUE': return 'destructive'
      case 'DRAFT': return 'secondary'
      default: return 'secondary'
    }
  }

  const clearUploadedPreviews = () => {
    setUploadedPreviews((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.url))
      return []
    })
    setActivePreviewIdx(0)
  }

  const clearSavedDoc = () => {
    setSavedDocUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setSavedDocIsPdf(false)
    setSavedDocName('')
  }

  const loadSavedDocument = async (docUrl?: string, docName?: string, docType?: string) => {
    clearSavedDoc()
    if (!docUrl) return
    setLoadingDoc(true)
    try {
      const base = API_BASE_URL.replace(/\/+$/, '')
      const fullUrl = docUrl.startsWith('http') ? docUrl : `${base}${docUrl.startsWith('/') ? '' : '/'}${docUrl}`
      const headers: Record<string, string> = {}
      const username = sessionStorage.getItem('kta_auth_username')
      const password = sessionStorage.getItem('kta_auth_password')
      if (username && password) {
        headers['Authorization'] = `Basic ${btoa(`${username}:${password}`)}`
      }
      const res = await fetch(fullUrl, { headers })
      if (!res.ok) return
      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const mime = docType || blob.type || ''
      setSavedDocUrl(objectUrl)
      setSavedDocIsPdf(mime.toLowerCase().includes('pdf') || (docName || docUrl).toLowerCase().endsWith('.pdf'))
      setSavedDocName(docName || docUrl.split('/').pop() || 'Original Transport Bill')
    } catch {
      // Ignore preview fetch errors
    } finally {
      setLoadingDoc(false)
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    setScanError('')
    setBillError('')
    setOcrProgress(0)
    setOcrRawText('')
    setDetectedTransporterName('')
    setCustomTransporterName('')
    clearSavedDoc()
    clearUploadedPreviews()
    setIsExtracting(true)

    try {
      const uploadedItems: UploadedPreviewItem[] = []
      let primaryExtracted: Awaited<ReturnType<typeof uploadDocumentMutation.mutateAsync>>['extracted'] = null

      for (let i = 0; i < files.length; i++) {
        const f = files[i]
        const uploadedDocument = await uploadDocumentMutation.mutateAsync(f)
        if (i === 0) {
          primaryExtracted = uploadedDocument.extracted
        }
        uploadedItems.push({
          name: f.name,
          type: f.type,
          url: URL.createObjectURL(f),
          documentId: uploadedDocument.documentId,
        })
      }

      const primaryFile = files[0]
      setUploadedPreviews(uploadedItems)
      setActivePreviewIdx(0)
      setUploadedDocumentId(uploadedItems[0].documentId)
      const aiData = primaryExtracted

      if (aiData) {
        const matchedTr = aiData.transporterName
          ? transporters.find(
              (t) =>
                t.companyName.trim().toLowerCase() === aiData.transporterName!.trim().toLowerCase() ||
                aiData.transporterName!.toLowerCase().includes(t.companyName.trim().toLowerCase())
            )
          : undefined
        const detectedName = aiData.transporterName?.trim() || ''
        setDetectedTransporterName(detectedName)
        setCustomTransporterName(matchedTr ? '' : detectedName)
        setReviewForm({
          billNumber: aiData.billNumber || '',
          billDate: aiData.billDate || new Date().toISOString().slice(0, 10),
          transporterId: matchedTr ? matchedTr.id : '',
          vehicleNumber: aiData.vehicleNumber || '',
          freightCharges: aiData.freightCharges ? String(aiData.freightCharges) : '',
          loadingCharges: aiData.loadingCharges ? String(aiData.loadingCharges) : '',
          unloadingCharges: aiData.unloadingCharges ? String(aiData.unloadingCharges) : '',
          otherCharges: aiData.otherCharges ? String(aiData.otherCharges) : '',
          gstAmount: aiData.gstAmount ? String(aiData.gstAmount) : '',
        })
        setBillItems(
          (aiData.items || []).map((it) => ({
            itemName: it.itemName || '',
            quantity: Number(it.quantity || 1),
            unit: it.unit || 'Pcs',
            rate: it.rate ?? 0,
            amount: it.amount ?? 0,
          }))
        )
        addToast(
          files.length > 1
            ? `Uploaded ${files.length} files & AI extracted details from "${primaryFile.name}"`
            : `AI extracted bill details from "${primaryFile.name}"`,
          'success'
        )
      } else {
        const rawText = primaryFile.type.startsWith('image/')
          ? await extractTextFromImage(primaryFile, (pct) => setOcrProgress(pct)).catch(() => '')
          : ''
        setOcrRawText(rawText)

        if (rawText) {
          const extracted = parseTransportBillText(
            rawText,
            transporters.map((t) => ({ id: t.id, companyName: t.companyName }))
          )
          setDetectedTransporterName(extracted.detectedTransporterName)
          setCustomTransporterName(extracted.transporterId ? '' : extracted.detectedTransporterName)
          setReviewForm({
            billNumber: extracted.billNumber,
            billDate: extracted.billDate,
            transporterId: extracted.transporterId,
            vehicleNumber: extracted.vehicleNumber,
            freightCharges: extracted.freightCharges,
            loadingCharges: extracted.loadingCharges,
            unloadingCharges: extracted.unloadingCharges,
            otherCharges: extracted.otherCharges,
            gstAmount: extracted.gstAmount,
          })
          addToast(
            files.length > 1
              ? `Uploaded ${files.length} files & extracted fields from "${primaryFile.name}"`
              : `Uploaded & extracted fields from "${primaryFile.name}"`,
            'success'
          )
        } else {
          setReviewForm({
            billNumber: '',
            billDate: new Date().toISOString().slice(0, 10),
            transporterId: '',
            vehicleNumber: '',
            freightCharges: '',
            loadingCharges: '',
            unloadingCharges: '',
            otherCharges: '',
            gstAmount: '',
          })
          addToast(
            files.length > 1
              ? `Uploaded ${files.length} files — review bill details to save`
              : `Uploaded "${primaryFile.name}" — review bill details to save`,
            'success'
          )
        }
        setBillItems([])
      }

      setIsScanOpen(false)
      setEditingBillId(null)
      setIsReviewOpen(true)
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to upload transport bill document.'
      setScanError(msg)
      addToast(msg, 'error')
    } finally {
      setIsExtracting(false)
    }
  }

  const handleEditBill = (bill: TransportBill) => {
    setEditingBillId(Number(bill.id))
    setBillError('')
    setOcrRawText('')
    setDetectedTransporterName('')
    setCustomTransporterName('')
    clearUploadedPreviews()
    setUploadedDocumentId(bill.scannedDocumentId ?? null)
    void loadSavedDocument(bill.scannedDocumentUrl, bill.scannedDocumentName, bill.scannedDocumentType)
    setReviewForm({
      billNumber: bill.billNumber,
      billDate: bill.billDate.slice(0, 10),
      transporterId: bill.transporterId,
      vehicleNumber: bill.vehicleNumber || '',
      freightCharges: String(bill.freightCharges ?? 0),
      loadingCharges: String(bill.loadingCharges ?? 0),
      unloadingCharges: String(bill.unloadingCharges ?? 0),
      otherCharges: String(bill.otherCharges ?? 0),
      gstAmount: String(bill.gstAmount ?? 0),
    })
    setBillItems(
      (bill.items || []).map((it) => ({
        itemName: it.itemName,
        productId: it.productId ? Number(it.productId) : undefined,
        productCode: it.productCode || undefined,
        quantity: Number(it.quantity),
        unit: it.unit || 'Pcs',
        rate: it.rate ?? undefined,
        amount: it.amount ?? undefined,
      }))
    )
    setIsReviewOpen(true)
  }

  const handleViewBill = (bill: TransportBill) => {
    setSelectedBill(bill)
    void loadSavedDocument(bill.scannedDocumentUrl, bill.scannedDocumentName, bill.scannedDocumentType)
    setIsViewOpen(true)
  }

  const handleAddBillItem = () => {
    setBillItems((prev) => [
      ...prev,
      { itemName: '', quantity: 1, unit: 'Pcs', rate: 0, amount: 0 },
    ])
  }

  const handleBillReviewSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBillError('')

    let resolvedTransporterId = Number(reviewForm.transporterId)
    try {
      if (!resolvedTransporterId) {
        const fallbackName = (customTransporterName || detectedTransporterName).trim()
        if (!fallbackName) {
          setBillError('Please select an existing transporter or enter a new transporter name.')
          return
        }
        const existing = transporters.find(
          (t) => t.companyName.trim().toLowerCase() === fallbackName.toLowerCase()
        )
        if (existing) {
          resolvedTransporterId = Number(existing.id)
        } else {
          const createdTr = await createTransporterMutation.mutateAsync({
            code: `TR-${String(Date.now()).slice(-4)}`,
            companyName: fallbackName,
            address: 'Hajipur',
            city: 'Hajipur',
            state: 'Bihar',
            pincode: '844101',
            active: true,
          })
          resolvedTransporterId = createdTr.id
          addToast(`New transporter "${fallbackName}" saved`, 'success')
        }
      }

      const payload = {
        billNumber: reviewForm.billNumber.trim(),
        billDate: reviewForm.billDate,
        transporterId: resolvedTransporterId,
        vehicleNumber: reviewForm.vehicleNumber.trim() || undefined,
        freightCharges: Number(reviewForm.freightCharges || 0),
        loadingCharges: Number(reviewForm.loadingCharges || 0),
        unloadingCharges: Number(reviewForm.unloadingCharges || 0),
        otherCharges: Number(reviewForm.otherCharges || 0),
        gstAmount: Number(reviewForm.gstAmount || 0),
        status: 'PENDING',
        scannedDocumentId: uploadedDocumentId ?? undefined,
        needsReview: editingBillId === null,
        items: billItems.filter((it) => it.itemName.trim().length > 0),
      }

      if (editingBillId !== null) {
        await updateBillMutation.mutateAsync({ id: editingBillId, data: payload })
        addToast('Transport bill updated successfully', 'success')
      } else {
        await createBillMutation.mutateAsync(payload)
        addToast('Transport bill saved to database', 'success')
      }
      setIsReviewOpen(false)
      setEditingBillId(null)
      setUploadedDocumentId(null)
      setBillItems([])
      clearUploadedPreviews()
      clearSavedDoc()
    } catch (error) {
      setBillError(error instanceof Error ? error.message : 'Unable to save the transport bill.')
    }
  }

  const handleCreateTransporter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTransporterError('')
    const formData = new FormData(event.currentTarget)
    try {
      await createTransporterMutation.mutateAsync({
        code: String(formData.get('code')).trim(),
        companyName: String(formData.get('companyName')).trim(),
        contactPerson: String(formData.get('contactPerson') || '').trim() || undefined,
        phone: String(formData.get('phone') || '').trim() || undefined,
        address: String(formData.get('address') || 'Hajipur').trim(),
        city: String(formData.get('city') || 'Hajipur').trim(),
        state: String(formData.get('state') || 'Bihar').trim(),
        pincode: String(formData.get('pincode') || '844101').trim(),
        active: true,
      })
      setIsAddTransporterOpen(false)
      addToast('Transporter added successfully', 'success')
    } catch (error) {
      setTransporterError(error instanceof Error ? error.message : 'Failed to create transporter')
    }
  }

  const handleRecordPayment = (bill: TransportBill) => {
    setSelectedBill(bill)
    setPaymentError('')
    setIsPaymentOpen(true)
  }

  const handlePaymentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedBill) return
    const formData = new FormData(event.currentTarget)
    const amount = Number(formData.get('amount'))
    if (!Number.isFinite(amount) || amount <= 0 || amount > selectedBill.balanceDue) {
      setPaymentError('Enter a payment amount greater than zero and no more than the outstanding balance.')
      return
    }

    try {
      await createPaymentMutation.mutateAsync({
        paymentNumber: String(formData.get('paymentNumber')),
        paymentDate: String(formData.get('paymentDate')),
        transporterId: Number(selectedBill.transporterId),
        amount,
        paymentMethod: String(formData.get('paymentMethod')),
        transactionReference: String(formData.get('transactionReference') || '') || undefined,
        allocations: [{ billId: Number(selectedBill.id), allocatedAmount: amount }],
      })
      setIsPaymentOpen(false)
      setSelectedBill(null)
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'Unable to record payment.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Transport Bills</h1>
          <p className="text-sm text-muted-foreground mt-1">Scan, manage, and track transport bill payments</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={() => setIsAddTransporterOpen(true)}>
            <Building2 className="h-4 w-4 mr-2" />
            Add Transporter
          </Button>
          <Button onClick={() => { setScanError(''); setIsScanOpen(true) }} className="gap-2">
            <Camera className="h-4 w-4" />
            Scan Transport Bill
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Bills</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary.unpaid} pending, {summary.partiallyPaid} partial
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Charges</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{summary.totalAmount.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">All transport bills</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Amount Paid</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₹{summary.totalPaid.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">{summary.paid} bills paid</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Outstanding</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">₹{summary.outstanding.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">Payable amount</p>
          </CardContent>
        </Card>
      </div>

      {/* View Mode Toggle */}
      <div className="flex gap-2">
        <button
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            viewMode === 'bills'
              ? 'bg-primary text-primary-foreground'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
          onClick={() => setViewMode('bills')}
        >
          Bills
        </button>
        <button
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            viewMode === 'transporters'
              ? 'bg-primary text-primary-foreground'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
          onClick={() => setViewMode('transporters')}
        >
          Transporters
        </button>
        <button
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            viewMode === 'payments'
              ? 'bg-primary text-primary-foreground'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
          onClick={() => setViewMode('payments')}
        >
          Payments
        </button>
      </div>

      {/* Bills View */}
      {viewMode === 'bills' && (
        <>
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 min-w-[240px] relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by bill number, transporter, or purchase reference..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-full"
                  />
                </div>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All Status</option>
                  <option value="PENDING">Pending</option>
                  <option value="PARTIALLY_PAID">Partially Paid</option>
                  <option value="PAID">Paid</option>
                  <option value="OVERDUE">Overdue</option>
                </Select>
                <Select value={transporterFilter} onChange={(e) => setTransporterFilter(e.target.value)}>
                  <option value="all">All Transporters</option>
                  {transporters.map(t => (
                    <option key={t.id} value={t.id}>{t.companyName}</option>
                  ))}
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Bills Table */}
          <Card>
            <CardHeader>
              <CardTitle>Transport Bill Register</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill No.</TableHead>
                    <TableHead>Bill Date</TableHead>
                    <TableHead>Transporter</TableHead>
                    <TableHead>Purchase Ref</TableHead>
                    <TableHead className="text-right">Total Amount</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBills.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                        No transport bills found. Click "Scan Transport Bill" to add one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredBills.map((bill) => (
                      <TableRow key={bill.id}>
                        <TableCell className="font-mono font-medium">
                          {bill.billNumber}
                          {bill.needsReview && (
                            <AlertCircle className="h-3 w-3 text-yellow-600 inline ml-1" />
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(bill.billDate).toLocaleDateString('en-IN')}
                        </TableCell>
                        <TableCell className="text-sm">{bill.transporterName}</TableCell>
                        <TableCell className="text-sm font-mono">{bill.purchaseReference || '-'}</TableCell>
                        <TableCell className="text-right font-semibold">₹{bill.totalAmount.toLocaleString('en-IN')}</TableCell>
                        <TableCell className="text-right text-green-600">₹{bill.amountPaid.toLocaleString('en-IN')}</TableCell>
                        <TableCell className="text-right text-orange-600 font-medium">
                          ₹{bill.balanceDue.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(bill.status)}>
                            {bill.status.replace(/_/g, ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="View bill & products"
                              onClick={() => handleViewBill(bill)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit bill"
                              onClick={() => handleEditBill(bill)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            {bill.balanceDue > 0 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Record payment"
                                onClick={() => handleRecordPayment(bill)}
                              >
                                <DollarSign className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Transporters View */}
      {viewMode === 'transporters' && (
        <Card>
          <CardHeader>
            <CardTitle>Transporter Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {transporters.map((transporter) => (
                <div key={transporter.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                        <Building2 className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{transporter.companyName}</h3>
                        <p className="text-sm text-muted-foreground">{transporter.code}</p>
                      </div>
                    </div>
                    <Badge variant={transporter.active ? 'success' : 'secondary'}>
                      {transporter.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Contact:</span>
                      <span className="font-medium">{transporter.contactPerson}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Phone:</span>
                      <span className="font-medium">{transporter.phone}</span>
                    </div>
                    {transporter.gstin && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">GSTIN:</span>
                        <span className="font-mono text-xs">{transporter.gstin}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Bills</p>
                      <p className="text-lg font-bold">{transporter.totalBills}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-lg font-bold">₹{(transporter.totalAmount / 1000).toFixed(0)}K</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Outstanding</p>
                      <p className="text-lg font-bold text-orange-600">
                        ₹{(transporter.outstandingBalance / 1000).toFixed(0)}K
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payments View */}
      {viewMode === 'payments' && (
        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payment #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Transporter</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Bills Allocated</TableHead>
                  <TableHead>Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono">{payment.paymentNumber}</TableCell>
                    <TableCell className="text-sm">
                      {new Date(payment.paymentDate).toLocaleDateString('en-IN')}
                    </TableCell>
                    <TableCell className="text-sm">{payment.transporterName}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{payment.paymentMethod.replace(/_/g, ' ')}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-green-600">
                      ₹{payment.amount.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="text-sm">
                      {payment.allocations.map(a => a.billNumber).join(', ')}
                    </TableCell>
                    <TableCell className="text-sm font-mono">{payment.transactionReference || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Scan/Upload Dialog */}
      <Dialog open={isScanOpen} onOpenChange={setIsScanOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Scan or Upload Transport Bill</DialogTitle>
            <DialogClose onClick={() => setIsScanOpen(false)} />
          </DialogHeader>
          <div className="space-y-6">
            {!isExtracting ? (
              <>
                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Upload Transport Bill</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Supports JPG, PNG, PDF (including multi-page)
                  </p>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <Button type="button" onClick={() => document.getElementById('file-upload')?.click()}>
                    <span>Choose File(s)</span>
                  </Button>
                </div>

                {scanError && (
                  <p className="text-sm text-destructive text-center" role="alert">
                    {scanError}
                  </p>
                )}

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                  </div>
                </div>

                <div className="border rounded-lg p-6 text-center">
                  <Camera className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Capture with Camera</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Use your device camera to capture the bill
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                    id="transport-bill-camera"
                  />
                  <Button type="button" variant="outline" onClick={() => document.getElementById('transport-bill-camera')?.click()}>
                    <Camera className="h-4 w-4 mr-2" />
                    Open Camera
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <h3 className="font-semibold mb-2">
                  Extracting Bill Information{ocrProgress > 0 ? ` (${ocrProgress}%)` : '...'}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Uploading document and running OCR to auto-fill bill number, date, transporter, and charges.
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Review / Edit Transport Bill dialog */}
      <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBillId !== null ? 'Edit Transport Bill' : 'Review Scanned Transport Bill'}</DialogTitle>
            <DialogClose onClick={() => setIsReviewOpen(false)} />
          </DialogHeader>
          <div className="grid gap-6 md:grid-cols-2">
            {(uploadedPreviews.length > 0 || loadingDoc || savedDocUrl) && (
              <div className="border border-border rounded-lg p-3 bg-muted/30 flex flex-col items-center justify-center min-h-[260px] gap-2">
                {uploadedPreviews.length > 0 ? (
                  <>
                    {uploadedPreviews.length > 1 && (
                      <div className="flex flex-wrap gap-1.5 w-full justify-center pb-1">
                        {uploadedPreviews.map((item, idx) => (
                          <Button
                            key={item.documentId}
                            type="button"
                            size="sm"
                            variant={idx === activePreviewIdx ? 'default' : 'outline'}
                            className="h-7 text-xs px-2"
                            onClick={() => setActivePreviewIdx(idx)}
                          >
                            File {idx + 1}
                          </Button>
                        ))}
                      </div>
                    )}
                    {(() => {
                      const active = uploadedPreviews[activePreviewIdx] || uploadedPreviews[0]
                      const isPdf = active.type === 'application/pdf' || active.name.toLowerCase().endsWith('.pdf')
                      return (
                        <>
                          {isPdf ? (
                            <iframe src={active.url} title={active.name} className="w-full h-72 rounded" />
                          ) : (
                            <img src={active.url} alt={active.name} className="max-h-72 object-contain rounded" />
                          )}
                          <div className="flex items-center justify-between gap-2 w-full mt-1">
                            <p className="text-xs text-muted-foreground truncate">{active.name}</p>
                            <a
                              href={active.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Open original file
                            </a>
                          </div>
                        </>
                      )
                    })()}
                  </>
                ) : loadingDoc ? (
                  <p className="text-xs text-muted-foreground">Loading saved bill document...</p>
                ) : savedDocUrl ? (
                  <>
                    {savedDocIsPdf ? (
                      <iframe src={savedDocUrl} title={savedDocName} className="w-full h-72 rounded" />
                    ) : (
                      <img src={savedDocUrl} alt={savedDocName} className="max-h-72 object-contain rounded" />
                    )}
                    <div className="flex items-center justify-between gap-2 w-full mt-1">
                      <p className="text-xs text-muted-foreground truncate">{savedDocName}</p>
                      <a
                        href={savedDocUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open original file
                      </a>
                    </div>
                  </>
                ) : null}
              </div>
            )}
            <form className="grid gap-3" onSubmit={handleBillReviewSubmit}>
              {ocrRawText && (
                <div className="rounded-md bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                  OCR extracted fields automatically{detectedTransporterName ? ` • Detected: ${detectedTransporterName}` : ''}. Verify before saving.
                </div>
              )}
              <Input
                name="billNumber"
                placeholder="Bill or LR number (e.g. TB-001)"
                value={reviewForm.billNumber}
                onChange={(e) => setReviewForm((p) => ({ ...p, billNumber: e.target.value }))}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  name="billDate"
                  type="date"
                  value={reviewForm.billDate}
                  onChange={(e) => setReviewForm((p) => ({ ...p, billDate: e.target.value }))}
                  required
                />
                <Input
                  name="vehicleNumber"
                  placeholder="Vehicle # (optional)"
                  value={reviewForm.vehicleNumber}
                  onChange={(e) => setReviewForm((p) => ({ ...p, vehicleNumber: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Select
                    name="transporterId"
                    value={reviewForm.transporterId}
                    onChange={(e) => setReviewForm((p) => ({ ...p, transporterId: e.target.value }))}
                    className="flex-1"
                  >
                    <option value="">+ New Transporter (type name below)</option>
                    {transporters.map((transporter) => (
                      <option key={transporter.id} value={transporter.id}>{transporter.companyName}</option>
                    ))}
                  </Select>
                  <Button type="button" variant="outline" size="sm" onClick={() => setIsAddTransporterOpen(true)}>
                    + Add
                  </Button>
                </div>
                {!reviewForm.transporterId && (
                  <Input
                    name="customTransporterName"
                    placeholder="Enter new transporter name (auto-saved to system)"
                    value={customTransporterName}
                    onChange={(e) => setCustomTransporterName(e.target.value)}
                    required
                  />
                )}
              </div>
              <Input
                name="freightCharges"
                type="number"
                min="0"
                step="0.01"
                placeholder="Freight charges (₹)"
                value={reviewForm.freightCharges}
                onChange={(e) => setReviewForm((p) => ({ ...p, freightCharges: e.target.value }))}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  name="loadingCharges"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Loading (₹)"
                  value={reviewForm.loadingCharges}
                  onChange={(e) => setReviewForm((p) => ({ ...p, loadingCharges: e.target.value }))}
                />
                <Input
                  name="unloadingCharges"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Unloading (₹)"
                  value={reviewForm.unloadingCharges}
                  onChange={(e) => setReviewForm((p) => ({ ...p, unloadingCharges: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  name="otherCharges"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Other charges (₹)"
                  value={reviewForm.otherCharges}
                  onChange={(e) => setReviewForm((p) => ({ ...p, otherCharges: e.target.value }))}
                />
                <Input
                  name="gstAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="GST amount (₹)"
                  value={reviewForm.gstAmount}
                  onChange={(e) => setReviewForm((p) => ({ ...p, gstAmount: e.target.value }))}
                />
              </div>
              {ocrRawText && (
                <details className="text-xs border border-border rounded-md p-2 bg-muted/30">
                  <summary className="cursor-pointer font-medium text-muted-foreground">
                    View raw extracted OCR text
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap text-[11px] max-h-28 overflow-y-auto text-foreground/80">
                    {ocrRawText}
                  </pre>
                </details>
              )}

              {/* Purchased / Godown Product Line Items */}
              <div className="border border-border rounded-md p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Purchased / Godown Products ({billItems.length})
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddBillItem}>
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Product
                  </Button>
                </div>
                {billItems.map((it, idx) => (
                  <div key={idx} className="rounded-md border border-border/60 p-2 space-y-2 bg-muted/20">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Item description (e.g. A S CLOTH)"
                        value={it.itemName}
                        onChange={(e) =>
                          setBillItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, itemName: e.target.value } : row))
                          )
                        }
                        className="h-8 text-xs flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive shrink-0"
                        onClick={() => setBillItems((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <Select
                        value={it.productId ? String(it.productId) : ''}
                        onChange={(e) => {
                          const prodId = Number(e.target.value)
                          const prod = (catalogProducts || []).find((p) => p.id === prodId)
                          setBillItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    productId: prod ? prod.id : undefined,
                                    productCode: prod ? prod.sku : undefined,
                                    itemName: prod ? prod.name : row.itemName,
                                    unit: prod?.unitAbbreviation || row.unit || 'Pcs',
                                    rate: prod ? Number(prod.purchasePrice || 0) : row.rate,
                                  }
                                : row
                            )
                          )
                        }}
                        className="col-span-6 h-8 text-xs"
                      >
                        <option value="">Link godown product (optional)...</option>
                        {(catalogProducts || []).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </Select>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Qty"
                        value={it.quantity}
                        onChange={(e) =>
                          setBillItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, quantity: Number(e.target.value) } : row))
                          )
                        }
                        className="col-span-2 h-8 text-xs"
                      />
                      <Input
                        placeholder="Unit"
                        value={it.unit}
                        onChange={(e) =>
                          setBillItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, unit: e.target.value } : row))
                          )
                        }
                        className="col-span-2 h-8 text-xs"
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Rate"
                        value={it.rate ?? ''}
                        onChange={(e) =>
                          setBillItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, rate: Number(e.target.value) } : row))
                          )
                        }
                        className="col-span-2 h-8 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-1">
                {billError && <p className="text-sm text-destructive" role="alert">{billError}</p>}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createBillMutation.isPending || updateBillMutation.isPending}
                >
                  {createBillMutation.isPending || updateBillMutation.isPending
                    ? 'Saving bill...'
                    : editingBillId !== null
                    ? 'Update Transport Bill'
                    : 'Save Transport Bill'}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Transport Bill Details Modal */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Transport Bill {selectedBill?.billNumber}</DialogTitle>
            <DialogClose onClick={() => setIsViewOpen(false)} />
          </DialogHeader>
          {selectedBill && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-md bg-muted/40 border border-border">
                <div><span className="text-muted-foreground">Transporter:</span> <span className="font-medium">{selectedBill.transporterName}</span></div>
                <div><span className="text-muted-foreground">Date:</span> <span className="font-medium">{selectedBill.billDate}</span></div>
                <div><span className="text-muted-foreground">Vehicle:</span> <span className="font-medium">{selectedBill.vehicleNumber || '-'}</span></div>
                <div><span className="text-muted-foreground">Total:</span> <span className="font-bold">₹{selectedBill.totalAmount.toLocaleString('en-IN')}</span></div>
              </div>
              {(loadingDoc || savedDocUrl) && (
                <div className="border border-border rounded-lg p-3 bg-muted/30 flex flex-col items-center gap-2">
                  {loadingDoc ? (
                    <p className="text-xs text-muted-foreground py-4">Loading saved bill document...</p>
                  ) : savedDocUrl ? (
                    <>
                      {savedDocIsPdf ? (
                        <iframe src={savedDocUrl} title={savedDocName} className="w-full h-64 rounded" />
                      ) : (
                        <img src={savedDocUrl} alt={savedDocName} className="max-h-64 object-contain rounded" />
                      )}
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-xs text-muted-foreground truncate">{savedDocName}</span>
                        <a
                          href={savedDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open original file
                        </a>
                      </div>
                    </>
                  ) : null}
                </div>
              )}
              <div>
                <h4 className="font-semibold mb-2">Purchased / Godown Products ({selectedBill.items.length})</h4>
                {selectedBill.items.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No product line items attached. Click Edit to add products.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedBill.items.map((it) => (
                      <div key={it.id} className="flex justify-between border-b border-border py-1 text-xs">
                        <span>{it.itemName} {it.productCode ? `(${it.productCode})` : ''}</span>
                        <span>{it.quantity} {it.unit}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsViewOpen(false)}>Close</Button>
                <Button onClick={() => { setIsViewOpen(false); handleEditBill(selectedBill) }}>
                  <Pencil className="h-3.5 w-3.5 mr-1.5" />
                  Edit Bill
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Transporter Modal */}
      <Dialog open={isAddTransporterOpen} onOpenChange={setIsAddTransporterOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Transporter</DialogTitle>
            <DialogClose onClick={() => setIsAddTransporterOpen(false)} />
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleCreateTransporter}>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="trCode">Code</Label>
                <Input id="trCode" name="code" placeholder="TR-001" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="trName">Company Name</Label>
                <Input
                  id="trName"
                  name="companyName"
                  defaultValue={detectedTransporterName}
                  placeholder="e.g. Vaishali Transport"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="trContact">Contact Person</Label>
                <Input id="trContact" name="contactPerson" placeholder="Optional" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="trPhone">Phone</Label>
                <Input id="trPhone" name="phone" placeholder="9876543210" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="trCity">City</Label>
                <Input id="trCity" name="city" defaultValue="Hajipur" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="trState">State</Label>
                <Input id="trState" name="state" defaultValue="Bihar" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="trPin">Pincode</Label>
                <Input id="trPin" name="pincode" defaultValue="844101" required />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="trAddr">Address</Label>
              <Input id="trAddr" name="address" defaultValue="Hajipur, Bihar" required />
            </div>
            {transporterError && <p className="text-sm text-destructive" role="alert">{transporterError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsAddTransporterOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createTransporterMutation.isPending}>
                {createTransporterMutation.isPending ? 'Saving...' : 'Save Transporter'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record payment for {selectedBill?.billNumber}</DialogTitle>
            <DialogClose onClick={() => setIsPaymentOpen(false)} />
          </DialogHeader>
          <form className="space-y-4" onSubmit={handlePaymentSubmit}>
            <Input name="paymentNumber" placeholder="Payment number" required />
            <Input name="paymentDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
            <Input
              name="amount"
              type="number"
              min="0.01"
              max={selectedBill?.balanceDue}
              step="0.01"
              placeholder={`Outstanding: ${selectedBill?.balanceDue ?? 0}`}
              required
            />
            <Select name="paymentMethod" defaultValue="BANK_TRANSFER">
              <option value="BANK_TRANSFER">Bank transfer</option>
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="CHEQUE">Cheque</option>
              <option value="OTHER">Other</option>
            </Select>
            <Input name="transactionReference" placeholder="Transaction reference (optional)" />
            {paymentError && <p className="text-sm text-destructive" role="alert">{paymentError}</p>}
            <Button type="submit" disabled={createPaymentMutation.isPending}>
              {createPaymentMutation.isPending ? 'Saving...' : 'Save payment'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
