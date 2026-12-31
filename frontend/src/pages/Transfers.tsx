import { useState, useEffect, useCallback, FormEvent } from 'react'
import { Plus, Search, Send, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { stockApi, StockTransferResponse, StockTransferRequest } from '@/services/stock-api'
import { godownApi, GodownResponse, productApi, ProductResponse } from '@/services/core-api'

interface TransferRow {
  id: string | number
  transferNumber: string
  sourceGodownId: string | number
  sourceGodownName: string
  destinationGodownId: string | number
  destinationGodownName: string
  status: string
  items: {
    productName: string
    quantity: number
    unit: string
  }[]
  transferDate?: string
  createdBy?: string
}

const fallbackTransfers: TransferRow[] = [
  {
    id: '1',
    transferNumber: 'TRF-2024-001',
    sourceGodownId: 1,
    sourceGodownName: 'GDN-HAJIPUR (Central)',
    destinationGodownId: 2,
    destinationGodownName: 'GDN-VAISHALI',
    status: 'RECEIVED',
    items: [{ productName: 'Waterproof Shamiana 60x90', quantity: 20, unit: 'PCS' }],
    transferDate: '2024-10-18',
    createdBy: 'admin',
  },
  {
    id: '2',
    transferNumber: 'TRF-2024-002',
    sourceGodownId: 1,
    sourceGodownName: 'GDN-HAJIPUR (Central)',
    destinationGodownId: 3,
    destinationGodownName: 'GDN-PATNA-NORTH',
    status: 'PENDING',
    items: [{ productName: 'Industrial Air Cooler Heavy', quantity: 15, unit: 'PCS' }],
    transferDate: '2024-10-20',
    createdBy: 'admin',
  },
]

export default function Transfers() {
  const [transfers, setTransfers] = useState<TransferRow[]>([])
  const [godowns, setGodowns] = useState<GodownResponse[]>([])
  const [products, setProducts] = useState<ProductResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Form State
  const [sourceGodownId, setSourceGodownId] = useState<number | ''>('')
  const [destinationGodownId, setDestinationGodownId] = useState<number | ''>('')
  const [selectedProductId, setSelectedProductId] = useState<number | ''>('')
  const [quantity, setQuantity] = useState<number>(1)
  const [notes, setNotes] = useState<string>('')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [transfersData, godownsData, productsData] = await Promise.all([
        stockApi.getAllTransfers().catch(() => [] as StockTransferResponse[]),
        godownApi.getAll().catch(() => [] as GodownResponse[]),
        productApi.getAll().catch(() => [] as ProductResponse[]),
      ])

      if (transfersData && transfersData.length > 0) {
        setTransfers(
          transfersData.map((t) => ({
            id: t.id,
            transferNumber: t.transferNumber,
            sourceGodownId: t.fromGodownId,
            sourceGodownName: t.fromGodownName,
            destinationGodownId: t.toGodownId,
            destinationGodownName: t.toGodownName,
            status: t.status,
            items: (t.items || []).map((i) => ({
              productName: i.productName,
              quantity: i.quantity,
              unit: i.unit,
            })),
            transferDate: t.transferDate,
            createdBy: t.createdByName,
          }))
        )
      } else {
        setTransfers(fallbackTransfers)
      }

      setGodowns(godownsData)
      setProducts(productsData)
    } catch (err) {
      console.warn('Failed to load transfers or dependencies', err)
      setTransfers(fallbackTransfers)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredTransfers = transfers.filter((transfer) => {
    const matchesSearch =
      transfer.transferNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transfer.sourceGodownName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transfer.destinationGodownName.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || transfer.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" | "success" | "warning" => {
    switch (status.toUpperCase()) {
      case 'RECEIVED':
        return 'success'
      case 'PENDING':
      case 'IN_TRANSIT':
      case 'DISPATCHED':
        return 'default'
      case 'CANCELLED':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  const handleOpenCreate = () => {
    setStatusMsg(null)
    if (godowns.length >= 2) {
      setSourceGodownId(godowns[0].id)
      setDestinationGodownId(godowns[1].id)
    } else {
      setSourceGodownId('')
      setDestinationGodownId('')
    }
    if (products.length > 0) {
      setSelectedProductId(products[0].id)
    }
    setQuantity(10)
    setNotes('')
    setIsCreateOpen(true)
  }

  const handleCreateTransfer = async (e: FormEvent) => {
    e.preventDefault()
    if (!sourceGodownId || !destinationGodownId || !selectedProductId) {
      setStatusMsg({ type: 'error', text: 'Please select source godown, destination godown, and product.' })
      return
    }

    if (sourceGodownId === destinationGodownId) {
      setStatusMsg({ type: 'error', text: 'Source and Destination godowns must be different.' })
      return
    }

    setIsSubmitting(true)
    setStatusMsg(null)

    const selectedProduct = products.find((p) => p.id === selectedProductId)
    const req: StockTransferRequest = {
      fromGodownId: Number(sourceGodownId),
      toGodownId: Number(destinationGodownId),
      transferDate: new Date().toISOString().split('T')[0],
      notes,
      items: [
        {
          productId: Number(selectedProductId),
          quantity,
          unit: selectedProduct?.unitAbbreviation || 'PCS',
          notes,
        },
      ],
    }

    try {
      const created = await stockApi.createTransfer(req)
      setStatusMsg({
        type: 'success',
        text: `Stock transfer #${created.transferNumber} created and persisted successfully.`,
      })
      setIsCreateOpen(false)
      await loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      setStatusMsg({ type: 'error', text: `Failed to create stock transfer: ${msg}` })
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stock Transfers</h1>
          <p className="text-muted-foreground mt-1">Manage stock movement between godowns</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={loadData} variant="outline" size="sm">
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={handleOpenCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Create Transfer
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by transfer number or godown..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="RECEIVED">Received</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Transfers Table */}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transfer #</TableHead>
                <TableHead>Source Godown</TableHead>
                <TableHead>Destination Godown</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Transfer Date</TableHead>
                <TableHead>Created By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransfers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No transfers found
                  </TableCell>
                </TableRow>
              ) : (
                filteredTransfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell className="font-mono font-medium text-primary">{transfer.transferNumber}</TableCell>
                    <TableCell className="text-sm">{transfer.sourceGodownName}</TableCell>
                    <TableCell className="text-sm">{transfer.destinationGodownName}</TableCell>
                    <TableCell className="text-sm">
                      {transfer.items.map((i, idx) => (
                        <div key={idx}>
                          {i.productName} ({i.quantity} {i.unit})
                        </div>
                      ))}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(transfer.status)}>
                        {transfer.status.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {transfer.transferDate || '-'}
                    </TableCell>
                    <TableCell className="text-sm">{transfer.createdBy || 'System'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Transfer Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Stock Transfer</DialogTitle>
            <DialogClose onClick={() => setIsCreateOpen(false)} />
          </DialogHeader>
          <form onSubmit={handleCreateTransfer} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="source">Source Godown *</Label>
                <select
                  id="source"
                  required
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={sourceGodownId}
                  onChange={(e) => setSourceGodownId(Number(e.target.value))}
                >
                  <option value="">Select source godown</option>
                  {godowns.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="destination">Destination Godown *</Label>
                <select
                  id="destination"
                  required
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={destinationGodownId}
                  onChange={(e) => setDestinationGodownId(Number(e.target.value))}
                >
                  <option value="">Select destination godown</option>
                  {godowns.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border rounded-lg p-4 space-y-3">
              <Label className="font-semibold">Transfer Item Details</Label>
              <div className="grid grid-cols-12 gap-3 items-end">
                <div className="col-span-8 space-y-1">
                  <Label>Catalog Product *</Label>
                  <select
                    required
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(Number(e.target.value))}
                  >
                    <option value="">Select product to transfer</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-4 space-y-1">
                  <Label>Quantity *</Label>
                  <Input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="transfer-notes">Notes / Vehicle / Dispatch Ref</Label>
              <Input
                id="transfer-notes"
                placeholder="e.g. Dispatched via Pickup BR-06-1234 to Vaishali godown"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                <Send className="h-4 w-4 mr-2" />
                {isSubmitting ? 'Persisting Transfer...' : 'Create & Persist Transfer'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
