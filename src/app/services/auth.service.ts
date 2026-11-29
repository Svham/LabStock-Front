import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest, TokenPayload, UserResponse } from '../models/auth';

// Nomes das "gavetas" do localStorage
const CHAVE_TOKEN = 'token';             // o token JWT (a prova de que o usuario esta logado)
const CHAVE_USUARIO = 'labstock.usuario'; // nome/email, so para exibir no menu e no perfil

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseUrl = `${environment.apiUrl}/auth`;

  // Dados de exibicao (nome). Comeca lendo o localStorage, para a sessao sobreviver ao F5.
  private dadosExibicao: Pick<UserResponse, 'name' | 'email'> | null = this.lerDadosExibicao();

  constructor(private http: HttpClient) {}

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, request).pipe(
      tap((resposta) => {
        // So guarda se o backend confirmou o login e mandou o token
        if (resposta.success && resposta.data.token) {
          localStorage.setItem(CHAVE_TOKEN, resposta.data.token);
          this.dadosExibicao = { name: resposta.data.name, email: resposta.data.email };
          localStorage.setItem(CHAVE_USUARIO, JSON.stringify(this.dadosExibicao));
        }
      })
    );
  }

  // Cadastro publico: o backend cria o usuario sempre como aluno (STUDENT)
  register(request: RegisterRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/register`, request);
  }

  logout(): void {
    this.dadosExibicao = null;
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_USUARIO);
  }

  getToken(): string | null {
    return localStorage.getItem(CHAVE_TOKEN);
  }

  // Atualiza o nome guardado (ex.: depois de editar o perfil), sem precisar logar de novo
  atualizarUsuario(dados: Partial<Pick<UserResponse, 'name' | 'email'>>): void {
    if (!this.dadosExibicao) return;

    this.dadosExibicao = { ...this.dadosExibicao, ...dados };
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(this.dadosExibicao));
  }

  // Quem esta logado: id, e-mail e perfil vem do TOKEN; o nome vem dos dados de exibicao
  usuarioLogado(): UserResponse | null {
    const payload = this.lerToken();
    if (!payload) return null;

    return {
      id: payload.id,
      name: this.dadosExibicao?.name ?? payload.sub,
      email: payload.sub,
      role: payload.role
    };
  }

  // Logado = tem token valido e ainda nao expirado. Token vencido limpa a sessao.
  estaLogado(): boolean {
    return this.lerToken() !== null;
  }

  temPerfil(...perfis: string[]): boolean {
    const payload = this.lerToken();
    return payload !== null && perfis.includes(payload.role);
  }

  isLab(): boolean {
    return this.temPerfil('LAB');
  }

  isTeacher(): boolean {
    return this.temPerfil('TEACHER');
  }

  isStudent(): boolean {
    return this.temPerfil('STUDENT');
  }

  // Decodifica o token (jwt-decode so le o conteudo; quem VALIDA a assinatura e o backend)
  private lerToken(): TokenPayload | null {
    const token = this.getToken();
    if (!token) return null;

    try {
      const payload = jwtDecode<TokenPayload>(token);
      // exp esta em segundos; Date.now() em milissegundos
      if (payload.exp * 1000 <= Date.now()) {
        this.logout();
        return null;
      }
      return payload;
    } catch {
      // Token corrompido: descarta e trata como nao logado
      this.logout();
      return null;
    }
  }

  private lerDadosExibicao(): Pick<UserResponse, 'name' | 'email'> | null {
    const texto = localStorage.getItem(CHAVE_USUARIO);
    if (!texto) return null;

    try {
      return JSON.parse(texto);
    } catch {
      localStorage.removeItem(CHAVE_USUARIO);
      return null;
    }
  }
}
