export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  role: string;
}

// Dados que o backend devolve no login: o usuario + o token JWT (no cadastro o token vem nulo)
export interface LoginData extends UserResponse {
  token: string | null;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: LoginData;
}

// O que vem DENTRO do token JWT (o front le isso com o jwt-decode)
export interface TokenPayload {
  sub: string;   // email do usuario
  id: number;
  role: string;  // STUDENT, TEACHER ou LAB
  exp: number;   // quando expira (em segundos)
}
