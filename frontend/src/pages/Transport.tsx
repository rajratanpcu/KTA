import { useState } from 'react'
import { Truck, MapPin, Package, Edit, Eye, Search, Plus } from 'lucide-react'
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
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface ShipmentItem {
  productName: string
  sku: string
  quantity: number
  unit: string
}

interface ShipmentRow {
  id: string
  shipmentNumber: string
  transferNumber: string
  transporterName: string
  vehicleNumber: string
  driverName: string
  driverPhone: string
  sourceGodown: string
  destinationGodown: string
  status: 'IN_TRANSIT' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED'
  dispatchDate: string
  expectedDeliveryDate: string
  actualDeliveryDate?: string
  items: ShipmentItem[]
  totalWeight: string
  trackingNotes: string
}

interface TransporterRow {
  id: string
  name: string
  contactPerson: string
  phone: string
  activeShipments: number
}

const demoShipments: ShipmentRow[] = []

const demoTransporters: TransporterRow[] = []

export default function Transport() {
  const [shipments, setShipments] = useState<ShipmentRow[]>(demoShipments)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedShipment, setSelectedShipment] = useState<ShipmentRow | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const filteredShipments = shipments.filter((shipment) => {
    const matchesSearch =
      shipment.shipmentNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shipment.vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || shipment.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'DISPATCHED': return 'secondary'
      case 'IN_TRANSIT': return 'default'
      case 'DELIVERED': return 'success'
      case 'CANCELLED': return 'destructive'
      default: return 'secondary'
    }
  }

  const getTotalStockInTransit = () => {
    return shipments
      .filter(s => s.status === 'IN_TRANSIT' || s.status === 'DISPATCHED')
      .reduce((total, s) => total + s.items.length, 0)
  }

  const handleCreateShipment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const newShipment: ShipmentRow = {
      id: String(Date.now()),
      shipmentNumber: `SHP-${new Date().getFullYear()}-${String(shipments.length + 1).padStart(3, '0')}`,
      transferNumber: String(form.get('transferNumber') || 'TRF-NEW'),
      transporterName: String(form.get('transporterName') || ''),
      vehicleNumber: String(form.get('vehicleNumber') || ''),
      driverName: String(form.get('driverName') || ''),
      driverPhone: String(form.get('driverPhone') || ''),
      sourceGodown: String(form.get('sourceGodown') || 'GDN-HAJIPUR'),
      destinationGodown: String(form.get('destinationGodown') || ''),
      status: 'DISPATCHED',
      dispatchDate: new Date().toISOString(),
      expectedDeliveryDate: new Date(Date.now() + 86400000).toISOString(),
      items: [],
      totalWeight: String(form.get('totalWeight') || '-'),
      trackingNotes: String(form.get('trackingNotes') || ''),
    }
    setShipments((prev) => [newShipment, ...prev])
    setIsCreateOpen(false)
  }

  const handleEditShipment = (shipment: ShipmentRow) => {
    setSelectedShipment(shipment)
    setIsEditOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Transport & Deliveries</h1>
          <p className="text-muted-foreground mt-1">Track shipments, stock in transit, and delivery status</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Shipment
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">In Transit</CardTitle>
            <Truck className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {demoShipments.filter(s => s.status === 'IN_TRANSIT').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Active shipments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Stock in Transit</CardTitle>
            <Package className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getTotalStockInTransit()}</div>
            <p className="text-xs text-muted-foreground mt-1">Product items moving</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Transporters</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{demoTransporters.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Active partners</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Delivered</CardTitle>
            <MapPin className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {demoShipments.filter(s => s.status === 'DELIVERED').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">This week</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by shipment number or vehicle..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Status</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Shipments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Active Shipments</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shipment #</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total Weight</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expected Delivery</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredShipments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No shipments found
                  </TableCell>
                </TableRow>
              ) : (
                filteredShipments.map((shipment) => (
                  <TableRow key={shipment.id}>
                    <TableCell className="font-mono font-medium">{shipment.shipmentNumber}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{shipment.vehicleNumber}</p>
                        <p className="text-xs text-muted-foreground">{shipment.driverName}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <p className="font-medium">{shipment.sourceGodown}</p>
                        <p className="text-muted-foreground">↓</p>
                        <p className="font-medium">{shipment.destinationGodown}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <p className="font-medium">{shipment.items.length} item(s)</p>
                        <p className="text-xs text-muted-foreground">
                          {shipment.items.map(i => i.productName).join(', ').substring(0, 30)}...
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{shipment.totalWeight}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(shipment.status)}>
                        {shipment.status.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(shipment.expectedDeliveryDate).toLocaleDateString('en-IN')}
                      <br />
                      <span className="text-xs text-muted-foreground">
                        {new Date(shipment.expectedDeliveryDate).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedShipment(shipment)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditShipment(shipment)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Transporters List */}
      <Card>
        <CardHeader>
          <CardTitle>Transporter Partners</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {demoTransporters.map((transporter) => (
              <div key={transporter.id} className="border rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <Truck className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold">{transporter.name}</p>
                    <p className="text-sm text-muted-foreground">{transporter.contactPerson}</p>
                    <p className="text-xs text-muted-foreground">{transporter.phone}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold">{transporter.activeShipments}</p>
                  <p className="text-xs text-muted-foreground">Active</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* View Shipment Details Dialog */}
      <Dialog open={selectedShipment !== null && !isEditOpen} onOpenChange={(open) => {
        if (!open) setSelectedShipment(null)
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Shipment Details</DialogTitle>
            <DialogClose onClick={() => setSelectedShipment(null)} />
          </DialogHeader>
          {selectedShipment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Shipment Number</Label>
                  <p className="font-mono font-semibold">{selectedShipment.shipmentNumber}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Transfer Reference</Label>
                  <p className="font-mono">{selectedShipment.transferNumber}</p>
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-gray-50">
                <h3 className="font-semibold mb-3">Transport Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Transporter</Label>
                    <p>{selectedShipment.transporterName}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Vehicle</Label>
                    <p>{selectedShipment.vehicleNumber}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Driver</Label>
                    <p>{selectedShipment.driverName}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Driver Phone</Label>
                    <p>{selectedShipment.driverPhone}</p>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-gray-50">
                <h3 className="font-semibold mb-3">Route</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-green-600" />
                    <div>
                      <Label className="text-muted-foreground">From</Label>
                      <p className="font-medium">{selectedShipment.sourceGodown}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-red-600" />
                    <div>
                      <Label className="text-muted-foreground">To</Label>
                      <p className="font-medium">{selectedShipment.destinationGodown}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-3">Items in Transit ({selectedShipment.items.length})</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead>Unit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedShipment.items.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                        <TableCell className="text-right font-semibold">{item.quantity}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="mt-3 pt-3 border-t flex justify-between">
                  <span className="font-medium">Total Weight:</span>
                  <span className="font-bold">{selectedShipment.totalWeight}</span>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Status</Label>
                <div className="mt-1">
                  <Badge variant={getStatusVariant(selectedShipment.status)}>
                    {selectedShipment.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Tracking Notes</Label>
                <p className="mt-1 text-sm">{selectedShipment.trackingNotes}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Dispatched</Label>
                  <p className="text-sm">
                    {new Date(selectedShipment.dispatchDate).toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Expected Delivery</Label>
                  <p className="text-sm">
                    {new Date(selectedShipment.expectedDeliveryDate).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Shipment Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Shipment</DialogTitle>
            <DialogClose onClick={() => {
              setIsEditOpen(false)
              setSelectedShipment(null)
            }} />
          </DialogHeader>
          {selectedShipment && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                alert('Shipment update - This is a prototype action')
                setIsEditOpen(false)
                setSelectedShipment(null)
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status">Status *</Label>
                  <Select id="status" defaultValue={selectedShipment.status} required>
                    <option value="DISPATCHED">Dispatched</option>
                    <option value="IN_TRANSIT">In Transit</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vehicle">Vehicle Number</Label>
                  <Input
                    id="vehicle"
                    defaultValue={selectedShipment.vehicleNumber}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="driver">Driver Name</Label>
                  <Input
                    id="driver"
                    defaultValue={selectedShipment.driverName}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="driverPhone">Driver Phone</Label>
                  <Input
                    id="driverPhone"
                    defaultValue={selectedShipment.driverPhone}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="expectedDelivery">Expected Delivery Date</Label>
                <Input
                  id="expectedDelivery"
                  type="datetime-local"
                  defaultValue={new Date(selectedShipment.expectedDeliveryDate).toISOString().slice(0, 16)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="trackingNotes">Tracking Notes</Label>
                <Textarea
                  id="trackingNotes"
                  defaultValue={selectedShipment.trackingNotes}
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditOpen(false)
                    setSelectedShipment(null)
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Update Shipment
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Shipment Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Shipment</DialogTitle>
            <DialogClose onClick={() => setIsCreateOpen(false)} />
          </DialogHeader>
          <form onSubmit={handleCreateShipment} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="newTransporter">Transporter Name</Label>
                <Input id="newTransporter" name="transporterName" placeholder="e.g. Hajipur Logistics" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newVehicle">Vehicle Number</Label>
                <Input id="newVehicle" name="vehicleNumber" placeholder="BR-31-AB-1234" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="newDriver">Driver Name</Label>
                <Input id="newDriver" name="driverName" placeholder="Driver name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPhone">Driver Phone</Label>
                <Input id="newPhone" name="driverPhone" placeholder="9876543210" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="newSource">Source Godown</Label>
                <Input id="newSource" name="sourceGodown" defaultValue="GDN-HAJIPUR" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newDest">Destination</Label>
                <Input id="newDest" name="destinationGodown" placeholder="Destination site" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="newNotes">Tracking Notes</Label>
              <Textarea id="newNotes" name="trackingNotes" placeholder="Optional dispatch notes" rows={2} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Create Shipment</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
