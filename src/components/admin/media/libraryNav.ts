// What the library is made of: the store's folders and a folder for every partner, for its side list and counts.
import { getMediaFolders } from '../../../api/admin/media'
import { getLibrary } from '../../../api/partnerContent.admin'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { useApi } from '../partners/hub/hooks'

const nothing = { success: true, message: '', data: undefined }

export function useLibraryNav() {
  const { can } = useAdminPermissions()
  const seesStore = can('products', 'read')
  const seesPartners = can('partnerContent', 'read')
  const folders = useApi(async (signal) => (seesStore ? getMediaFolders({ signal }) : nothing), [seesStore])
  const partners = useApi(async (signal) => (seesPartners ? getLibrary('partner', { signal }) : nothing), [seesPartners])
  const store = seesStore ? folders.data?.reduce((sum, folder) => sum + folder.files, 0) : 0
  const partner = seesPartners ? partners.data?.totals.files : 0
  return {
    seesStore,
    seesPartners,
    folders: folders.data,
    foldersError: folders.error,
    partnerFolders: partners.data?.folders ?? [],
    /** Undefined until known. */
    counts: { store, partners: partner, all: store == null || partner == null ? undefined : store + partner },
    reload: () => {
      if (seesStore) folders.reload()
      if (seesPartners) partners.reload()
    },
  }
}
export type LibraryNavData = ReturnType<typeof useLibraryNav>
