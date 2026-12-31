import { useState } from 'react'
import { Download } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useToast } from '@/components/ui/toast'

const reportTypes = [
  { name: 'Sales Report', description: 'Daily, weekly, monthly sales analysis' },
  { name: 'Purchase Report', description: 'Purchase orders and receipts summary' },
  { name: 'Stock Report', description: 'Current stock levels by product and godown' },
  { name: 'Stock Movement', description: 'All stock movements with audit trail' },
  { name: 'Valuation Report', description: 'Stock valuation at cost and selling price' },
  { name: 'Low Stock Report', description: 'Products below minimum stock level' },
  { name: 'Transfer Status', description: 'All transfers with dispatch/receipt status' },
  { name: 'Outstanding Balances', description: 'Customer and supplier balances' },
]

export default function Reports() {
  const { addToast } = useToast()
  const [dateRange, setDateRange] = useState('Last 30 days')
  const [godown, setGodown] = useState('All Godowns')
  const [category, setCategory] = useState('All Categories')

  const handleExport = (reportName: string) => {
    const csvRows = [
      ['Report', 'Date Range', 'Godown', 'Category', 'Generated At'],
      [reportName, dateRange, godown, category, new Date().toISOString()],
    ]
    const csv = csvRows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${reportName.toLowerCase().replace(/\s+/g, '-')}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    addToast(`${reportName} exported as CSV`, 'success')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Reports & Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">Generate business reports across godowns, sales, and inventory</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Report Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              <option>Last 7 days</option>
              <option>Last 30 days</option>
              <option>Last 90 days</option>
              <option>Custom date range</option>
            </Select>
            <Select value={godown} onChange={(e) => setGodown(e.target.value)}>
              <option>All Godowns</option>
              <option>GDN-HAJIPUR (Central)</option>
              <option>GDN-PATNA</option>
              <option>GDN-VAISHALI</option>
            </Select>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>All Categories</option>
              <option>Tent & Shamiana Materials</option>
              <option>Sound & Lighting Gear</option>
              <option>Coolers & Electricals</option>
              <option>Chairs & Furniture</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reportTypes.map((report, idx) => (
          <Card key={idx}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-base mb-1">{report.name}</h3>
                  <p className="text-sm text-muted-foreground">{report.description}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => handleExport(report.name)}>
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
