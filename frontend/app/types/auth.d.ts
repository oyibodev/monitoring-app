declare module '#auth-utils' {
  interface User {
    email: string
  }

  interface SecureSessionData {
    token: string
  }
}

export {}
