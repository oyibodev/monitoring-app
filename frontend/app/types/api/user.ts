export type RegisterRequest = {
  email: string
  password: string
}

export type LoginRequest = {
  email: string
  password: string
}

export type UserResponse = {
  id: number
  email: string
}
