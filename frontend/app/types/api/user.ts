export type RegisterRequest = {
  email: string
  plainPassword: string
}

export type LoginRequest = {
  email: string
  plainassword: string
}

export type UserResponse = {
  id: number
  email: string
}
