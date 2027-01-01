import { useState } from 'react'
import { ShoppingCart, Package, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useProducts } from '@/hooks/use-core-queries'
import { useToast } from '@/components/ui/toast'

interface PoItemDraft {
  productId?: number
  productName: string
  quantity: number
  unit: string
  rate: number
  amount: number
}

interface PurchaseOrderRow {
  id: string
  poNumber: string
  date: string
  supplierName: string
  itemsCount: number
  itemsSummary: string
  totalAmount: number
  status: 'Ordered' | 'Received'
}

export default function Purchasing() {
  const { data: catalogProducts } = useProducts()
  const { addToast } = useToast()
  const [orders, setOrders] = useState<PurchaseOrderRow[]>([])
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [poItems, setPoItems] = useState<PoItemDraft[]>([])
  const [poTotal, setPoTotal] = useState<string>('')

  const addPoItem = () => {
    setPoItems((prev) => [...prev, { productName: '', quantity: 1, unit: 'Pcs', rate: 0, amount: 0 }])
  }

  const updatePoItem = (idx: number, patch: Partial<PoItemDraft>) => {
    setPoItems((prev) => {
      const next = prev.map((row, i) => {
        if (i !== idx) return row
        const updated = { ...row, ...patch }
        updated.amount = Number((updated.quantity * updated.rate).toFixed(2))
        return updated
      })
      const sum = next.reduce((acc, r) => acc + r.amount, 0)
      if (sum > 0) setPoTotal(sum.toFixed(2))
      return next
    })
  }

  const handleCreatePo = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const supplierName = String(form.get('supplierName') || '').trim()
    const validItems = poItems.filter((i) => i.productName.trim().length > 0)
    const itemsCount = validItems.length > 0 ? validItems.length : Number(form.get('itemsCount') || 1)
    const totalAmount = Number(poTotal || form.get('totalAmount') || 0)

    const newPo: PurchaseOrderRow = {
      id: String(Date.now()),
      poNumber: `PO-${new Date().getFullYear()}-${String(orders.length + 1).padStart(3, '0')}`,
      date: String(form.get('date') || new Date().toISOString().split('T')[0]),
      supplierName,
      itemsCount,
      itemsSummary: validItems.map((i) => `${i.productName} (${i.quantity} ${i.unit})`).join(', ') || '-',
      totalAmount,
      status: 'Ordered',
    }
    setOrders((prev) => [newPo, ...prev])
    setIsCreateOpen(false)
    setPoItems([])
    setPoTotal('')
    addToast(`Purchase Order ${newPo.poNumber} created`, 'success')
  }

  const totalSpend = orders.reduce((sum, o) => sum + o.totalAmount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Purchasing</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage suppliers and purchase orders</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Purchase Order
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active POs</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orders.filter((o) => o.status === 'Ordered').length}</div>
            <p className="text-xs text-muted-foreground mt-1">Pending receipts</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total PO Value</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalSpend.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">Recorded purchase orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Suppliers</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground mt-1">Manage suppliers in Suppliers tab</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          {orders.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-base font-semibold mb-1">No Purchase Orders Yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create a purchase order to track supplier orders and incoming stock.
              </p>
              <Button variant="outline" onClick={() => setIsCreateOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First PO
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>PO #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((po) => (
                    <TableRow key={po.id}>
                      <TableCell className="font-mono font-medium">{po.poNumber}</TableCell>
                      <TableCell>{po.date}</TableCell>
                      <TableCell>{po.supplierName}</TableCell>
                      <TableCell className="text-right">{po.itemsCount}</TableCell>
                      <TableCell className="text-right font-semibold">₹{po.totalAmount.toLocaleString('en-IN')}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{po.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Purchase Order</DialogTitle>
            <DialogClose onClick={() => setIsCreateOpen(false)} />
          </DialogHeader>
          <form onSubmit={handleCreatePo} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="poSupplier">Supplier Name</Label>
              <Input id="poSupplier" name="supplierName" placeholder="e.g. Petrol / Cloth Supplier" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="poDate">Order Date</Label>
                <Input id="poDate" name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="poItems">Items Count</Label>
                <Input id="poItems" name="itemsCount" type="number" min="1" defaultValue="1" required />
              </div>
            </div>
            <div className="space-y-2 border border-border rounded-md p-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Products / Godown Items ({poItems.length})
                </Label>
                <Button type="button" variant="outline" size="sm" onClick={addPoItem}>
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Product
                </Button>
              </div>
              {poItems.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <Select
                    value={it.productId ? String(it.productId) : ''}
                    onChange={(e) => {
                      const prodId = Number(e.target.value)
                      const prod = (catalogProducts || []).find((p) => p.id === prodId)
                      if (prod) {
                        updatePoItem(idx, {
                          productId: prod.id,
                          productName: prod.name,
                          unit: prod.unitAbbreviation || 'Pcs',
                          rate: Number(prod.purchasePrice || 0),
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
                    onChange={(e) => updatePoItem(idx, { quantity: Number(e.target.value) })}
                    className="col-span-2 h-8 text-xs"
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Rate"
                    value={it.rate}
                    onChange={(e) => updatePoItem(idx, { rate: Number(e.target.value) })}
                    className="col-span-2 h-8 text-xs"
                  />
                  <div className="col-span-2 text-right text-xs font-semibold">
                    ₹{it.amount.toLocaleString('en-IN')}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="col-span-1 h-8 w-8 text-destructive"
                    onClick={() => setPoItems((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="poAmount">Total Amount (₹)</Label>
              <Input
                id="poAmount"
                name="totalAmount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={poTotal}
                onChange={(e) => setPoTotal(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Save Purchase Order</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
