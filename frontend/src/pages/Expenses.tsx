import { useState } from 'react'
import { Receipt, Plus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/components/ui/toast'

interface ExpenseRow {
  id: string
  date: string
  category: string
  description: string
  paymentMode: string
  amount: number
}

export default function Expenses() {
  const { addToast } = useToast()
  const [expenses, setExpenses] = useState<ExpenseRow[]>([])
  const [isAddOpen, setIsAddOpen] = useState(false)

  const handleAddExpense = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const entry: ExpenseRow = {
      id: String(Date.now()),
      date: String(form.get('date') || new Date().toISOString().split('T')[0]),
      category: String(form.get('category') || 'Operations'),
      description: String(form.get('description') || '').trim(),
      paymentMode: String(form.get('paymentMode') || 'Cash'),
      amount: Number(form.get('amount') || 0),
    }
    setExpenses((prev) => [entry, ...prev])
    setIsAddOpen(false)
    addToast(`Expense of ₹${entry.amount.toLocaleString('en-IN')} recorded`, 'success')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Expenses</h1>
          <p className="text-sm text-muted-foreground mt-1">Track business expenses and operational payments</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Expense
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          {expenses.length === 0 ? (
            <div className="text-center py-12">
              <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-base font-semibold mb-1">No Expenses Recorded</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Record and categorize business expenses with payment details.
              </p>
              <Button variant="outline" onClick={() => setIsAddOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Expense
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Payment Mode</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((exp) => (
                    <TableRow key={exp.id}>
                      <TableCell>{exp.date}</TableCell>
                      <TableCell className="font-medium">{exp.category}</TableCell>
                      <TableCell>{exp.description}</TableCell>
                      <TableCell>{exp.paymentMode}</TableCell>
                      <TableCell className="text-right font-semibold">₹{exp.amount.toLocaleString('en-IN')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
            <DialogClose onClick={() => setIsAddOpen(false)} />
          </DialogHeader>
          <form onSubmit={handleAddExpense} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expDate">Date</Label>
                <Input id="expDate" name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expCategory">Category</Label>
                <Select id="expCategory" name="category" defaultValue="Transport & Fuel">
                  <option value="Transport & Fuel">Transport & Fuel</option>
                  <option value="Staff & Labour">Staff & Labour</option>
                  <option value="Godown Rent & Utilities">Godown Rent & Utilities</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Office & Tea">Office & Tea</option>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expDesc">Description</Label>
              <Input id="expDesc" name="description" placeholder="e.g. Diesel for delivery tempo" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expMode">Payment Mode</Label>
                <Select id="expMode" name="paymentMode" defaultValue="Cash">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="expAmount">Amount (₹)</Label>
                <Input id="expAmount" name="amount" type="number" min="0" step="0.01" placeholder="0.00" required />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button type="submit">Save Expense</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
