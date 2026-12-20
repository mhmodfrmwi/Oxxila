// src/components/admin/ui/DataTable.tsx
import { type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { AdminPagination, type AdminPaginationProps } from './AdminPagination'
import { EmptyState } from './EmptyState'
import { GlassCard } from './GlassCard'
import { Skeleton } from './Skeleton'

export interface DataTableColumn<T> {
  id: string
  header: ReactNode
  cell: (row: T) => ReactNode
  className?: string
  headerClassName?: string
}

interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[]
  rows: readonly T[]
  getRowId: (row: T) => string
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  toolbar?: ReactNode
  footer?: ReactNode
  /** Standard pagination footer (preferred over a custom `footer`). */
  pagination?: Omit<AdminPaginationProps, 'loading' | 'className'>
  className?: string
  /** Products Figma uses ~24px cell pad; list tables use denser default. */
  density?: 'default' | 'spacious'
  /** Accessible name for the table region. */
  'aria-label'?: string
  /** Makes rows clickable (e.g. select a row into a split-view detail panel). */
  onRowClick?: (row: T) => void
  /** Double-click a row (ignored when the event starts on buttons/links/menus). */
  onRowDoubleClick?: (row: T) => void
  /** Row id (via `getRowId`) that should render as selected/highlighted. */
  selectedRowId?: string | null
  /** Minimum table width before it scrolls sideways (small screens). */
  minWidth?: string
}

const densityPad = {
  default: { header: 'px-4 py-3.5', cell: 'px-4 py-4' },
  spacious: { header: 'px-4 py-3.5', cell: 'px-4 py-5' },
} as const

/** Extra breathing room on the outer columns so content lines up with the card edge. */
const EDGE_PAD = 'first:ps-5 last:pe-5 sm:first:ps-6 sm:last:pe-6'

/** Header follows the column's own alignment (cn() does not resolve conflicting classes). */
function columnAlign<T>(column: DataTableColumn<T>): string {
  const classes = `${column.className ?? ''} ${column.headerClassName ?? ''}`.split(/\s+/)
  if (classes.includes('text-end') || classes.includes('text-right')) return 'text-end'
  if (classes.includes('text-center')) return 'text-center'
  return 'text-start'
}

const INTERACTIVE_ROW_TARGET =
  'button, a, input, select, textarea, label, [role="button"], [role="menuitem"], [role="menu"], [role="listbox"], [role="option"]'

function isInteractiveRowTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(INTERACTIVE_ROW_TARGET))
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  emptyTitle = 'No results',
  emptyDescription,
  emptyAction,
  toolbar,
  footer,
  pagination,
  className,
  density = 'default',
  'aria-label': ariaLabel,
  onRowClick,
  onRowDoubleClick,
  selectedRowId = null,
  minWidth = '44rem',
}: DataTableProps<T>) {
  const showEmpty = !loading && rows.length === 0
  const headerPad = densityPad[density].header
  const cellPad = densityPad[density].cell
  const rowInteractive = Boolean(onRowClick || onRowDoubleClick)

  return (
    <GlassCard
      padding="none"
      strong
      className={cn(
        'w-full min-w-0 overflow-hidden rounded-[var(--admin-radius-xl)]',
        className,
      )}
      aria-busy={loading || undefined}
    >
      {toolbar && (
        <div className="border-b border-border-subtle px-5 py-3 sm:px-6">
          {toolbar}
        </div>
      )}

      <div className="admin-table-scroll relative overflow-x-auto overscroll-x-contain">
        <table
          className="w-full border-collapse text-start text-sm"
          style={{ minWidth }}
          aria-label={ariaLabel}
        >
          <thead>
            <tr className="border-b border-primary-text/[0.06] bg-primary-text/[0.04]">
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap text-xs font-medium text-primary-text/50',
                    columnAlign(column),
                    headerPad,
                    EDGE_PAD,
                    column.headerClassName,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading &&
              Array.from({ length: 5 }).map((_, rowIndex) => (
                <tr
                  key={`skeleton-${rowIndex}`}
                  className="border-b border-primary-text/[0.05] last:border-b-0"
                >
                  {columns.map((column) => (
                    <td key={column.id} className={cn(cellPad, EDGE_PAD)}>
                      <Skeleton className="h-4 w-full max-w-[8rem]" />
                    </td>
                  ))}
                </tr>
              ))}

            {!loading &&
              rows.map((row) => {
                const rowId = getRowId(row)
                const isSelected = selectedRowId != null && rowId === selectedRowId
                return (
                  <tr
                    key={rowId}
                    onClick={
                      onRowClick
                        ? (event) => {
                            if (isInteractiveRowTarget(event.target)) return
                            onRowClick(row)
                          }
                        : undefined
                    }
                    onDoubleClick={
                      onRowDoubleClick
                        ? (event) => {
                            if (isInteractiveRowTarget(event.target)) return
                            onRowDoubleClick(row)
                          }
                        : undefined
                    }
                    aria-selected={onRowClick || onRowDoubleClick ? isSelected : undefined}
                    className={cn(
                      'border-b border-primary-text/[0.05] last:border-b-0 transition-colors even:bg-primary-text/[0.025] hover:bg-[var(--admin-nav-hover-bg)]',
                      rowInteractive && 'cursor-pointer',
                      isSelected && 'bg-[var(--admin-nav-active-bg)]',
                    )}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn(
                          'align-middle text-primary-text',
                          cellPad,
                          EDGE_PAD,
                          column.className,
                        )}
                      >
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>

      {showEmpty && (
        <EmptyState
          bare
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      )}

      {(footer || pagination) && !showEmpty && (
        <div className="border-t border-primary-text/[0.05] px-5 py-4 sm:px-6">
          {pagination ? <AdminPagination {...pagination} loading={loading} /> : footer}
        </div>
      )}
    </GlassCard>
  )
}
