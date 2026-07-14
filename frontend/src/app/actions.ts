'use server'

import { revalidateTag, revalidatePath } from 'next/cache'

export async function revalidateDataTag(tag: string) {
  try {
    // @ts-ignore
    revalidateTag(tag)
    
    // Also revalidate the paths as a fallback
    if (tag === 'investigadores') revalidatePath('/investigadores')
    if (tag === 'grupos') revalidatePath('/grupos')
    if (tag === 'productos') revalidatePath('/productos')
  } catch (error) {
    console.error("Error revalidating:", error)
  }
}
