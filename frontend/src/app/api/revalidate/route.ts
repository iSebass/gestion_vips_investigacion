import { revalidateTag, revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { tag, path } = await request.json()
    if (tag) {
      // @ts-ignore
      revalidateTag(tag)
    }
    if (path) {
      revalidatePath(path)
    }
    return NextResponse.json({ revalidated: true, now: Date.now() })
  } catch (err: any) {
    return NextResponse.json({ revalidated: false, error: err.message }, { status: 500 })
  }
}
