import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  Warehouse,
  MapPin,
  ArrowLeftRight,
  ShoppingCart,
  ShoppingBag,
  Truck,
  FileText as FileTextIcon,
  Users,
  Building2,
  FileText,
  Receipt,
  FileSpreadsheet,
  Settings,
  User,
  Search,
  LogOut,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ThemeSwitcher } from '@/components/ui/theme-switcher'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Customers', href: '/customers', icon: Users },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Inventory', href: '/inventory', icon: Warehouse },
  { name: 'Godowns', href: '/godowns', icon: MapPin },
  { name: 'Stock Transfers', href: '/transfers', icon: ArrowLeftRight },
  { name: 'Purchasing', href: '/purchasing', icon: ShoppingCart },
  { name: 'Sales & Billing', href: '/sales', icon: ShoppingBag },
  { name: 'Transport', href: '/transport', icon: Truck },
  { name: 'Transport Bills', href: '/transport-bills', icon: FileTextIcon },
  { name: 'Suppliers', href: '/suppliers', icon: Building2 },
  { name: 'Reports', href: '/reports', icon: FileText },
  { name: 'Expenses', href: '/expenses', icon: Receipt },
  { name: 'Excel Import', href: '/import-excel', icon: FileSpreadsheet },
  { name: 'Settings', href: '/settings', icon: Settings },
]

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const username = sessionStorage.getItem('kta_auth_username') || 'admin'

  const handleLogout = () => {
    sessionStorage.removeItem('kta_auth_username')
    sessionStorage.removeItem('kta_auth_password')
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-[hsl(var(--sidebar))] text-[hsl(var(--sidebar-foreground))] border-r border-[hsl(var(--sidebar-border))] flex flex-col">
        <div className="px-6 py-5 border-b border-[hsl(var(--sidebar-border))]">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight">KTA ERP</h1>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-primary/15 text-primary">
              Enterprise
            </span>
          </div>
          <p className="text-xs text-[hsl(var(--sidebar-muted))] mt-1">
            Kushwaha Tent Agency • Hajipur
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href
            const Icon = item.icon
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-[hsl(var(--sidebar-foreground))]/80 hover:bg-[hsl(var(--sidebar-hover))] hover:text-[hsl(var(--sidebar-foreground))]'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.name}</span>
              </Link>
            )
          })}
        </nav>

        <div className="p-3 border-t border-[hsl(var(--sidebar-border))]">
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate capitalize">{username}</p>
                <p className="text-xs text-[hsl(var(--sidebar-muted))] truncate">Administrator</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Sign out"
              className="h-8 w-8 text-[hsl(var(--sidebar-muted))] hover:text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-hover))]"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="bg-card border-b border-border px-6 py-3 flex items-center justify-between gap-4 shrink-0">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search products, invoices, customers..."
                className="pl-9 h-9 bg-background"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeSwitcher />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
