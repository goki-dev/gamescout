import type { useSortable } from '@dnd-kit/sortable'
import { GripIcon, XIcon } from './icons'

type Sortable = ReturnType<typeof useSortable>

interface DragHandleProps {
  name: string
  sortable: Pick<Sortable, 'attributes' | 'listeners' | 'setActivatorNodeRef'>
  className: string
}

/** The grip that drags a game into a custom order. Cards and rows place it differently. */
export function DragHandle({ name, sortable: { attributes, listeners, setActivatorNodeRef }, className }: DragHandleProps) {
  return (
    <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Reorder ${name}`} className={className}>
      <GripIcon />
    </button>
  )
}

/** Takes a game off the list. */
export function RemoveButton({ name, onRemove, className }: { name: string; onRemove: () => void; className: string }) {
  return (
    <button type="button" onClick={onRemove} aria-label={`Remove ${name} from wishlist`} className={className}>
      <XIcon />
    </button>
  )
}
