import { useUserStore } from '@/stores/user'
import type { FieldDefinition } from '@/types/field'
import { parseRoles } from '@/types/field'

export function useFieldPermission() {
  const userStore = useUserStore()

  function canView(field: FieldDefinition): boolean {
    const roles = parseRoles(field.viewRoles)
    if (roles.length === 0) return true
    const userRoles = userStore.user?.roles ?? []
    return roles.some((r) => userRoles.includes(r))
  }

  function canEdit(field: FieldDefinition): boolean {
    const roles = parseRoles(field.editRoles)
    if (roles.length === 0) return true
    const userRoles = userStore.user?.roles ?? []
    return roles.some((r) => userRoles.includes(r))
  }

  return { canView, canEdit }
}
