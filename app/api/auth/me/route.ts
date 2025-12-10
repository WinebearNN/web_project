import { NextRequest, NextResponse } from 'next/server'
import { getUserFromToken } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const token = request.cookies.get('token')?.value

  const user = await getUserFromToken(token || null)

  if (!user) {
    return NextResponse.json(
      { error: 'Не авторизован' },
      { status: 401 }
    )
  }

  return NextResponse.json({ user })
}

