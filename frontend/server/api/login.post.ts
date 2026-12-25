import type { H3Event } from 'h3'

export default defineEventHandler(async (event: H3Event) => {
  const { email, password } = await readBody<{
    email: string
    password: string
  }>(event)

  if (!email || !password) {
    throw createError({
      statusCode: 400,
      message: 'Email and password are required',
    })
  }

  const { backendUrl } = useRuntimeConfig()

  let token: string
  try {
    const res = await $fetch<{ token: string }>(`${backendUrl}/auth`, {
      method: 'POST',
      body: { email, password },
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    })
    token = res.token
  } catch {
    throw createError({ statusCode: 401, message: 'Invalid credentials' })
  }

  await setUserSession(event, {
    user: { email },
    secure: { token },
    loggedInAt: Date.now(),
  })

  return { user: { email } }
})
