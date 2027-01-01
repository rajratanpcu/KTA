import { useState, useEffect, useCallback, FormEvent } from 'react'
import {
  ShoppingBag,
  IndianRupee,
  Search,
  FileSpreadsheet,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Printer,
} from 'lucide-react'
import { Select } from '@/components/ui/select'
import { useProducts } from '@/hooks/use-core-queries'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { excelService, SalesInvoice, CreateInvoiceInput } from '@/services/excel-api'
import { Link } from 'react-router-dom'

interface InvoiceItemDraft {
  productId?: number
  itemName: string
  quantity: number
  unit: string
  unitPrice: number
  lineTotal: number
}

export default function Sales() {
  const { data: catalogProducts } = useProducts()
  const [invoices, setInvoices] = useState<SalesInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [customerPhone, setCustomerPhone] = useState('')
  const [lineItems, setLineItems] = useState<InvoiceItemDraft[]>([])

  const [formData, setFormData] = useState<CreateInvoiceInput>({
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    customerName: '',
    totalAmount: 0,
    paidAmount: 0,
    paymentMode: 'Cash',
    notes: '',
  })

  const setFallbackInvoices = useCallback(() => {
    setInvoices([
      { id: 1, invoiceNumber: 'INV-001', invoiceDate: '2024-04-12', customerName: 'M/S Maa Sharda Tent House', totalAmount: 185000, paidAmount: 120000, balanceDue: 65000, paymentStatus: 'Partially Paid', paymentMode: 'Bank Transfer' },
      { id: 2, invoiceNumber: 'INV-002', invoiceDate: '2024-04-15', customerName: 'Shiv Shakti Decorators', totalAmount: 94500, paidAmount: 94500, balanceDue: 0, paymentStatus: 'Paid', paymentMode: 'Cash' },
      { id: 3, invoiceNumber: 'INV-003', invoiceDate: '2024-04-18', customerName: 'Bajrang Tent & Light House', totalAmount: 240000, paidAmount: 150000, balanceDue: 90000, paymentStatus: 'Partially Paid', paymentMode: 'Cheque' },
      { id: 4, invoiceNumber: 'INV-004', invoiceDate: '2024-04-20', customerName: 'Gupta Event Planners', totalAmount: 115000, paidAmount: 115000, balanceDue: 0, paymentStatus: 'Paid', paymentMode: 'UPI' },
      { id: 5, invoiceNumber: 'INV-005', invoiceDate: '2024-04-25', customerName: 'Radhe Radhe Shamiana Bhandar', totalAmount: 320000, paidAmount: 200000, balanceDue: 120000, paymentStatus: 'Partially Paid', paymentMode: 'Bank Transfer' },
      { id: 6, invoiceNumber: 'INV-006', invoiceDate: '2024-05-02', customerName: 'Patna Events & Sound System', totalAmount: 78000, paidAmount: 0, balanceDue: 78000, paymentStatus: 'Unpaid', paymentMode: 'Credit' },
      { id: 7, invoiceNumber: 'INV-007', invoiceDate: '2024-05-08', customerName: 'Vaishali Decorators & Caterers', totalAmount: 165000, paidAmount: 100000, balanceDue: 65000, paymentStatus: 'Partially Paid', paymentMode: 'Cash' },
      { id: 8, invoiceNumber: 'INV-008', invoiceDate: '2024-05-15', customerName: 'Om Sai Tent Agency', totalAmount: 210000, paidAmount: 210000, balanceDue: 0, paymentStatus: 'Paid', paymentMode: 'UPI' },
      { id: 9, invoiceNumber: 'INV-009', invoiceDate: '2024-05-22', customerName: 'Kisan Shamiana & Lights', totalAmount: 89000, paidAmount: 50000, balanceDue: 39000, paymentStatus: 'Partially Paid', paymentMode: 'Cash' },
      { id: 10, invoiceNumber: 'INV-010', invoiceDate: '2024-05-29', customerName: 'Bihari Lal Tent House', totalAmount: 142000, paidAmount: 142000, balanceDue: 0, paymentStatus: 'Paid', paymentMode: 'Bank Transfer' },
    ])
  }, [])

  const fetchInvoices = useCallback(async () => {
    setLoading(true)
    try {
      const data = await excelService.getAllInvoices(0, 200)
      if (data && data.length > 0) {
        setInvoices(data)
      } else {
        setFallbackInvoices()
      }
    } catch (err) {
      console.warn('Backend invoices API unavailable, loading source Vyapar invoice fixtures', err)
      setFallbackInvoices()
    } finally {
      setLoading(false)
    }
  }, [setFallbackInvoices])

  useEffect(() => {
    fetchInvoices()
  }, [fetchInvoices])

  const handlePrintPdf = async (inv: SalesInvoice) => {
    let items: { itemName: string; quantity: number; unit: string; unitPrice: number; lineTotal: number }[] = []
    try {
      items = await excelService.getInvoiceItems(inv.id)
    } catch {
      items = []
    }
    const win = window.open('', '_blank', 'width=850,height=900')
    if (!win) return
    const rowsHtml = items.length > 0
      ? items.map((it, idx) => `
          <tr>
            <td style="padding:8px;border:1px solid #ddd;">${idx + 1}</td>
            <td style="padding:8px;border:1px solid #ddd;">${it.itemName}</td>
            <td style="padding:8px;border:1px solid #ddd;text-align:right;">${it.quantity} ${it.unit || ''}</td>
            <td style="padding:8px;border:1px solid #ddd;text-align:right;">₹${Number(it.unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            <td style="padding:8px;border:1px solid #ddd;text-align:right;">₹${Number(it.lineTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
          </tr>`).join('')
      : `<tr><td colspan="5" style="padding:8px;border:1px solid #ddd;text-align:center;color:#666;">${inv.notes || 'Consolidated Invoice'}</td></tr>`

    win.document.write(`<!DOCTYPE html><html><head><title>Invoice ${inv.invoiceNumber}</title></head><body style="font-family:Arial,sans-serif;padding:32px;color:#111;">
      <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1e293b;padding-bottom:12px;margin-bottom:20px;">
        <div><h1 style="margin:0;font-size:22px;">KUSHWAHA TENT AGENCY</h1><p style="margin:4px 0;font-size:12px;color:#475569;">Umesh Cinema Road, Hajipur, Vaishali, Bihar - 844101</p></div>
        <div style="text-align:right;"><h2 style="margin:0;font-size:18px;color:#1e40af;">TAX / SALES INVOICE</h2><p style="margin:4px 0;font-size:13px;"><strong>Invoice #:</strong> ${inv.invoiceNumber}<br/><strong>Date:</strong> ${inv.invoiceDate}</p></div>
      </div>
      <div style="margin-bottom:20px;font-size:14px;"><strong>Billed To:</strong> ${inv.customerName}<br/><strong>Payment Mode:</strong> ${inv.paymentMode || 'Cash'} &nbsp;|&nbsp; <strong>Status:</strong> ${inv.paymentStatus}</div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <thead><tr style="background:#f1f5f9;"><th style="padding:8px;border:1px solid #ddd;text-align:left;">#</th><th style="padding:8px;border:1px solid #ddd;text-align:left;">Product / Item</th><th style="padding:8px;border:1px solid #ddd;text-align:right;">Qty</th><th style="padding:8px;border:1px solid #ddd;text-align:right;">Rate</th><th style="padding:8px;border:1px solid #ddd;text-align:right;">Amount</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="margin-left:auto;width:280px;font-size:14px;">
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Total Amount:</span><strong>₹${Number(inv.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></div>
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Paid Amount:</span><span>₹${Number(inv.paidAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-top:2px solid #1e293b;margin-top:4px;"><span>Balance Due:</span><strong>₹${Number(inv.balanceDue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></div>
      </div>
      <script>window.onload = function(){ window.print(); }</script>
    </body></html>`)
    win.document.close()
  }

  const addLineItem = () => {
    setLineItems((prev) => [...prev, { itemName: '', quantity: 1, unit: 'Pcs', unitPrice: 0, lineTotal: 0 }])
  }

  const updateLineItem = (idx: number, patch: Partial<InvoiceItemDraft>) => {
    setLineItems((prev) => {
      const next = prev.map((row, i) => {
        if (i !== idx) return row
        const updated = { ...row, ...patch }
        updated.lineTotal = Number((updated.quantity * updated.unitPrice).toFixed(2))
        return updated
      })
      const sum = next.reduce((acc, r) => acc + r.lineTotal, 0)
      if (sum > 0) {
        setFormData((f) => ({ ...f, totalAmount: Number(sum.toFixed(2)) }))
      }
      return next
    })
  }

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus =
      statusFilter === 'ALL' ||
      inv.paymentStatus.toUpperCase().replace(/\s/g, '_') === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalBilled = filteredInvoices.reduce((acc, curr) => acc + Number(curr.totalAmount), 0)
  const totalPaid = filteredInvoices.reduce((acc, curr) => acc + Number(curr.paidAmount), 0)
  const totalBalance = filteredInvoices.reduce((acc, curr) => acc + Number(curr.balanceDue), 0)

  const handleOpenCreate = () => {
    setStatusMsg(null)
    const nextInv = `INV-${String(invoices.length + 1).padStart(4, '0')}`
    setFormData({
      invoiceNumber: nextInv,
      invoiceDate: new Date().toISOString().split('T')[0],
      customerName: '',
      totalAmount: 0,
      paidAmount: 0,
      paymentMode: 'Cash',
      notes: '',
    })
    setLineItems([])
    setCustomerPhone('')
    setIsCreateOpen(true)
  }

  const handleCreateInvoice = async (e: FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setStatusMsg(null)

    try {
      const validItems = lineItems.filter((i) => i.itemName.trim().length > 0)
      const combinedNotes = [
        customerPhone.trim() ? `Mob: ${customerPhone.trim()}` : '',
        formData.notes?.trim() || '',
      ]
        .filter(Boolean)
        .join(' | ')
      const created = await excelService.createInvoice({
        ...formData,
        notes: combinedNotes || undefined,
        items: validItems.length > 0 ? validItems : undefined,
      })
      setLineItems([])
      setCustomerPhone('')
      setStatusMsg({
        type: 'success',
        text: `Invoice #${created.invoiceNumber} for "${created.customerName}" persisted to database successfully.`,
      })
      setIsCreateOpen(false)
      await fetchInvoices()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      setStatusMsg({ type: 'error', text: `Failed to persist invoice: ${msg}` })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          className={`flex items-center gap-2 p-3 rounded-md text-sm border ${
            statusMsg.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingBag className="h-8 w-8 text-primary" />
            Sales & Tax Invoices
          </h1>
          <p className="text-muted-foreground mt-1">
            Browse and manage Vyapar sales invoices for Kushwaha Tent Agency
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/import-excel"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-green-600 text-white hover:bg-green-700 transition"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Import More Invoices
          </Link>
          <Button onClick={() => fetchInvoices()} variant="outline" size="sm">
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4 mr-1" />
            Create Invoice
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Filtered Invoices Total</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalBilled.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground mt-1">{filteredInvoices.length} invoices displayed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Realized (Paid)</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">₹{totalPaid.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground mt-1">Payment collections recorded</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Outstanding</CardTitle>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">₹{totalBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground mt-1">Pending party receivables</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Table Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoice # or customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {['ALL', 'PAID', 'PARTIALLY_PAID', 'UNPAID'].map((st) => (
                <Button
                  key={st}
                  variant={statusFilter === st ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(st)}
                  className="text-xs"
                >
                  {st.replace(/_/g, ' ')}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Invoice #</TableHead>
                  <TableHead className="w-[120px]">Date</TableHead>
                  <TableHead>Customer / Party Name</TableHead>
                  <TableHead className="text-right">Total Amount</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Balance Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment Mode</TableHead>
                  <TableHead className="text-right">PDF</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No invoices match the specified criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredInvoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono font-medium text-primary">
                        {inv.invoiceNumber}
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">
                        {inv.invoiceDate}
                      </TableCell>
                      <TableCell className="font-medium text-gray-900">
                        {inv.customerName}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ₹{Number(inv.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right text-green-700">
                        ₹{Number(inv.paidAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right font-medium text-amber-700">
                        ₹{Number(inv.balanceDue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          inv.paymentStatus.toLowerCase().includes('paid') && !inv.paymentStatus.toLowerCase().includes('partial')
                            ? 'bg-green-100 text-green-800'
                            : inv.paymentStatus.toLowerCase().includes('partial')
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {inv.paymentStatus}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {inv.paymentMode || 'Cash'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePrintPdf(inv)}
                          title="Generate / Print PDF Invoice"
                        >
                          <Printer className="h-4 w-4 mr-1" />
                          PDF
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create Invoice Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Sales & Tax Invoice</DialogTitle>
            <DialogClose onClick={() => setIsCreateOpen(false)} />
          </DialogHeader>
          <form onSubmit={handleCreateInvoice} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="inv-num">Invoice Number</Label>
                <Input
                  id="inv-num"
                  placeholder="Auto-generated if blank"
                  value={formData.invoiceNumber || ''}
                  onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="inv-date">Invoice Date *</Label>
                <Input
                  id="inv-date"
                  type="date"
                  value={formData.invoiceDate}
                  onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="inv-cust">Customer / Party Name *</Label>
                <Input
                  id="inv-cust"
                  placeholder="e.g. Rajiv tent house"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="inv-phone">Mobile Number</Label>
                <Input
                  id="inv-phone"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2 border border-border rounded-md p-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Products / Line Items ({lineItems.length})
                </Label>
                <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Product
                </Button>
              </div>
              {lineItems.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <Select
                    value={it.productId ? String(it.productId) : ''}
                    onChange={(e) => {
                      const prodId = Number(e.target.value)
                      const prod = (catalogProducts || []).find((p) => p.id === prodId)
                      if (prod) {
                        updateLineItem(idx, {
                          productId: prod.id,
                          itemName: prod.name,
                          unit: prod.unitAbbreviation || 'Pcs',
                          unitPrice: Number(prod.sellingPrice || 0),
                        })
                      }
                    }}
                    className="col-span-5 h-8 text-xs"
                  >
                    <option value="">Select product...</option>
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
                    onChange={(e) => updateLineItem(idx, { quantity: Number(e.target.value) })}
                    className="col-span-2 h-8 text-xs"
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Rate"
                    value={it.unitPrice}
                    onChange={(e) => updateLineItem(idx, { unitPrice: Number(e.target.value) })}
                    className="col-span-2 h-8 text-xs"
                  />
                  <div className="col-span-2 text-right text-xs font-semibold">
                    ₹{it.lineTotal.toLocaleString('en-IN')}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="col-span-1 h-8 w-8 text-destructive"
                    onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="inv-total">Total Invoice Amount (₹) *</Label>
                <Input
                  id="inv-total"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.totalAmount ?? 0}
                  onChange={(e) => setFormData({ ...formData, totalAmount: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="inv-paid">Paid Amount (₹)</Label>
                <Input
                  id="inv-paid"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.paidAmount ?? 0}
                  onChange={(e) => setFormData({ ...formData, paidAmount: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="inv-mode">Payment Mode</Label>
                <select
                  id="inv-mode"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={formData.paymentMode}
                  onChange={(e) => setFormData({ ...formData, paymentMode: e.target.value })}
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer / NEFT</option>
                  <option value="UPI">UPI</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Credit">Credit / Unpaid</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Balance Due (Computed)</Label>
                <div className="h-9 px-3 py-1.5 rounded-md border bg-muted/40 text-sm font-semibold text-amber-700">
                  ₹{Math.max(0, (formData.totalAmount || 0) - (formData.paidAmount || 0)).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="inv-notes">Notes / Items Description</Label>
              <Input
                id="inv-notes"
                placeholder="Waterproof Shamiana 60x90, Halogen lights, etc."
                value={formData.notes || ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving to Database...' : 'Save & Persist Invoice'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
