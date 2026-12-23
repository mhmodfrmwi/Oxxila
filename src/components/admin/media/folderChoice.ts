import { createMediaFolder } from '../../../api/admin/media'

/** A folder choice is an existing folder's id, or `new:` and a name. */
export const newFolder = (name: string) => `new:${name}`
export const folderIdOf = (value: string) => (value && !value.startsWith('new:') ? value : null)
export const folderNameOf = (value: string) => (value.startsWith('new:') ? value.slice(4) : '')
export const isFolderChosen = (value: string) => Boolean(folderIdOf(value) || folderNameOf(value).trim())

/** The id of the chosen folder, creating it when it is new. */
export async function resolveFolder(value: string): Promise<string> {
  const { data } = folderIdOf(value) ? { data: { _id: value } } : await createMediaFolder(folderNameOf(value).trim())
  return data!._id
}
