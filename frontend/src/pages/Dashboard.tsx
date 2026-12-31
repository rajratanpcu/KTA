import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import {
  IndianRupee,
  TrendingUp,
  Package,
  AlertTriangle,
  Clock,
  FileSpreadsheet,
  RefreshCw,
  Users,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { excelService, DashboardSummary } from '@/services/excel-api'
import { Link } from 'react-router-dom'

const CATEGORY_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#64748b']

const FALLBACK_MONTHLY_SALES = [
  { month: 'Apr', sales: 0, collections: 0 },
  { month: 'May', sales: 0, collections: 0 },
  { month: 'Jun', sales: 0, collections: 0 },
  { month: 'Jul', sales: 0, collections: 0 },
  { month: 'Aug', sales: 0, collections: 0 },
  { month: 'Sep', sales: 0, collections: 0 },
]

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    fetchDashboard()
  }, [])

  const fetchDashboard = async () => {
    setLoading(true)
    try {
      const data = await excelService.getDashboardSummary()
      setSummary(data)
      setIsLive(true)
    } catch (err) {
      console.warn('Backend dashboard API unavailable, using local fallback metrics', err)
      setSummary({
        totalSales: 0,
        totalCollections: 0,
        totalReceivables: 0,
        totalInvoices: 0,
        totalCustomers: 0,
        totalSuppliers: 0,
        totalProducts: 0,
        totalGodowns: 0,
        monthlySales: FALLBACK_MONTHLY_SALES,
        categoryBreakdown: [],
        topCustomers: [],
        recentInvoices: [],
      })
      setIsLive(false)
    } finally {
      setLoading(false)
    }
  }

  const totalSales = summary?.totalSales ?? 0
  const totalCollections = summary?.totalCollections ?? 0
  const totalReceivables = summary?.totalReceivables ?? 0
  const realizationRate = totalSales > 0 ? ((totalCollections / totalSales) * 100).toFixed(1) : '0.0'

  const monthlyChartData =
    summary?.monthlySales && summary.monthlySales.length > 0
      ? summary.monthlySales
      : FALLBACK_MONTHLY_SALES

  const categoryChartData = (summary?.categoryBreakdown || []).map((cat, idx) => ({
    name: cat.category,
    value: Number(cat.percentage || 0),
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
  }))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Operations Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
            <span>Kushwaha Tent Agency • Hajipur, Bihar</span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                isLive
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              {isLive ? '● Live Database' : '● Offline Mode'}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/import-excel"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Import Excel
          </Link>
          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading}
            className="p-2 border border-border bg-card rounded-md hover:bg-accent transition-colors disabled:opacity-50"
            title="Refresh Metrics"
          >
            <RefreshCw className={`h-4 w-4 text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Select defaultValue="all" className="w-44">
            <option value="all">All Warehouses</option>
            <option value="gdn-hajipur">GDN-HAJIPUR (Central)</option>
            <option value="gdn-patna">GDN-PATNA</option>
          </Select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Billed Sales
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              ₹{totalSales.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
              <TrendingUp className="h-3 w-3" />
              {summary?.totalInvoices ?? 0} recorded sales invoices
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Collections Received
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              ₹{totalCollections.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {realizationRate}% realization rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Outstanding Receivables
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              ₹{totalReceivables.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Across {summary?.totalCustomers ?? 0} customer accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Catalog Products
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {summary?.totalProducts ?? 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Across {summary?.totalGodowns ?? 0} active godowns
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales vs Collections */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Sales vs Collections Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height={300} minWidth={0}>
                <LineChart data={monthlyChartData} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      color: 'hsl(var(--foreground))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => `₹${Number(value).toLocaleString('en-IN')}`}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    stroke="#3b82f6"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                    name="Sales Billed"
                  />
                  <Line
                    type="monotone"
                    dataKey="collections"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                    name="Collections Received"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Revenue by Category */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Revenue by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full flex items-center justify-center">
              {categoryChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300} minWidth={0}>
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      cx="50%"
                      cy="46%"
                      innerRadius={56}
                      outerRadius={92}
                      paddingAngle={3}
                      dataKey="value"
                      isAnimationActive={false}
                    >
                      {categoryChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        color: 'hsl(var(--foreground))',
                        borderRadius: '8px',
                      }}
                      formatter={(value: number) => `${value}%`}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-sm text-muted-foreground px-4">
                  No category sales breakdown yet. Create sales invoices or import an Excel workbook to populate this chart.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Parties by Outstanding */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Users className="h-4 w-4 text-primary" />
              Top Parties (Ledger Outstanding)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary?.topCustomers && summary.topCustomers.length > 0 ? (
              <div className="space-y-3">
                {summary.topCustomers.map((party, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border"
                  >
                    <div>
                      <p className="font-semibold text-sm text-foreground">{party.name}</p>
                      <p className="text-xs text-muted-foreground">{party.invoiceCount} invoices recorded</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-foreground">
                        ₹{party.amount.toLocaleString('en-IN')}
                      </p>
                      <span className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">
                        Balance Due
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No outstanding customer balances recorded yet.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Recent Invoices */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Clock className="h-4 w-4 text-muted-foreground" />
              Recent Sales Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary?.recentInvoices && summary.recentInvoices.length > 0 ? (
              <div className="space-y-3">
                {summary.recentInvoices.map((inv, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">{inv.invoiceNo}</span>
                        <span className="text-xs text-muted-foreground">{inv.date}</span>
                      </div>
                      <p className="text-sm font-medium text-foreground mt-0.5">{inv.customer}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-foreground">
                        ₹{inv.amount.toLocaleString('en-IN')}
                      </p>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          inv.status === 'Paid'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : inv.status === 'Partially Paid'
                            ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No sales invoices recorded yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
