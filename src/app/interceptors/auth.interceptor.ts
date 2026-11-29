import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

// Interceptor = "pedagio" por onde passa TODA requisicao HTTP do front.
// 1) Antes de enviar: anexa o token no header  Authorization: Bearer <token>
// 2) Na resposta: se o backend recusar, trata o erro em um lugar so
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // O token so vai para a NOSSA API (nunca para sites externos) e nao vai no login/cadastro
  const ehNossaApi = request.url.startsWith(environment.apiUrl);
  const ehRotaPublica = request.url.includes('/auth/login') || request.url.includes('/auth/register');

  const token = auth.getToken();
  if (token && ehNossaApi && !ehRotaPublica) {
    request = request.clone({
      setHeaders: { Authorization: 'Bearer ' + token },
    });
  }

  return next(request).pipe(
    catchError((err) => {
      if (err instanceof HttpErrorResponse && ehNossaApi && !ehRotaPublica) {
        if (err.status === 401) {
          // Sem token, token invalido ou expirado: encerra a sessao e volta para o login
          auth.logout();
          router.navigate(['/login']);
        } else if (err.status === 403) {
          // Logado, mas o perfil nao tem permissao: avisa e continua na tela
          alert('Você não tem permissão para realizar esta ação.');
        }
      }

      return throwError(() => err);
    })
  );
};
