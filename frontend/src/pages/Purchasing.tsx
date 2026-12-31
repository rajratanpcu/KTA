import { useState } from 'react'
import { ShoppingCart, Package, Plus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/components/ui/toast'

interface PurchaseOrderRow {
  id: string
  poNumber: string
  date: string
  supplierName: string
  itemsCount: number
  totalAmount: number
  status: 'Ordered' | 'Received'
}

export default function Purchasing() {
  const { addToast } = useToast()
  const [orders, setOrders] = useState<PurchaseOrderRow[]>([])
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const handleCreatePo = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const supplierName = String(form.get('supplierName') || '').trim()
    const itemsCount = Number(form.get('itemsCount') || 1)
    const totalAmount = Number(form.get('totalAmount') || 0)

    const newPo: PurchaseOrderRow = {
      id: String(Date.now()),
      poNumber: `PO-${new Date().getFullYear()}-${String(orders.length + 1).padStart(3, '0')}`,
      date: String(form.get('date') || new Date().toISOString().split('T')[0]),
      supplierName,
      itemsCount,
      totalAmount,
      status: 'Ordered',
    }
    setOrders((prev) => [newPo, ...prev])
    setIsCreateOpen(false)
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
            <div className="space-y-2">
              <Label htmlFor="poAmount">Total Amount (₹)</Label>
              <Input id="poAmount" name="totalAmount" type="number" min="0" step="0.01" placeholder="0.00" required />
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
