import { Sun, Moon, Briefcase } from 'lucide-react'
import { useTheme, ThemeMode } from '@/contexts/ThemeContext'
import { cn } from '@/utils/cn'

const options: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'day', label: 'Day', icon: Sun },
  { id: 'night', label: 'Night', icon: Moon },
  { id: 'professional', label: 'Pro', icon: Briefcase },
]

export function ThemeSwitcher({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg border border-border bg-muted p-1 gap-0.5',
        className
      )}
      role="group"
      aria-label="Theme mode"
    >
      {options.map((opt) => {
        const Icon = opt.icon
        const active = theme === opt.id
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setTheme(opt.id)}
            title={`${opt.label} Mode`}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
              active
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
