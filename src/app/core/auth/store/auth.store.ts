import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { computed, inject, PLATFORM_ID } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../../../shared/service/NotificationSnackbar.service';
import { Router } from '@angular/router';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, finalize, pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { IAuthRequest, IDecodedToken, IDecodedTokenUsername } from '../models/auth.model';
import { jwtDecode } from 'jwt-decode';
import { ErrorHandlerService } from '../../../shared/service/error-handler.service';
import { isPlatformBrowser } from '@angular/common';
import { isTokenExpired } from '../utils/token.utils';

type AuthState = {
  isLoading: boolean;
  error: string | null;
  currentUser: IDecodedToken | null;
  token: string | null;
  rememberedUsername: string;
  resetTokenStatus: 'idle' | 'validating' | 'valid' | 'invalid';
  sessionOrigin: 'login' | 'restore' | null; // Diferencia login explícito de restauração via F5
}

const initialState: AuthState = {
  isLoading: false,
  error: null,
  currentUser: null,
  rememberedUsername: '',
  token: null,
  resetTokenStatus: 'idle',
  sessionOrigin: null
};

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),

  withComputed((state) => {
    const userRoles = computed(() => state.currentUser()?.roles ?? []);
    const idUserLogged = computed(() => state.currentUser()?.servidorId ?? null);
    const userNameLogged = computed(() => state.currentUser()?.sub ?? '');

    return {
      isLoggedIn: computed(() => !!state.token),
      isForcedPasswordChanged: computed(() => state.currentUser()?.isForcePasswordChange ?? false),
      userRoles,
      idUserLogged,
      userNameLogged,

      // E-mail reativo do usuário logado
      userEmail: computed(() => state.currentUser()?.email ?? ''),

      // Lógicas de negócio centralizadas para identificar perfis de usuários
      canEdit: computed(() => userRoles().includes('admin') || userRoles().includes('rh')),
      isAdmin: computed(() => userRoles().includes('admin')),
      isContab: computed(() => userRoles().includes('contab')),
      isGuest: computed(() => userRoles().includes('guest')),
      isGabinete: computed(() => userRoles().includes('gabinete')),

      // NOVAS REGRAS RBAC PARA MANUTENÇÃO
      isManutencao: computed(() => userRoles().includes('manutencao')),
      isAlmoxarifado: computed(() => userRoles().includes('almoxarifado')),
      isTramitador: computed(() => userRoles().includes('tramitador')),
      isAdminDaglc: computed(() => userRoles().includes('admin-daglc')),

      /** Ações de Tramitação (Atribuir, Iniciar, Concluir): Exige 'almoxarifado' E 'tramitador' */
      canTramitarManutencao: computed(() => (
        userRoles().includes('almoxarifado') &&
        userRoles().includes('tramitador')
      )),
      /** Visualização da Fila Geral: Exige pertencer à equipe de almoxarifado ou tramitação */
      canAcessarFilaManutencao: computed(() =>
        userRoles().includes('almoxarifado') ||
        userRoles().includes('tramitador')
      ),

      /** Visualização do menu e consulta de Inventário: admin, almoxarifado, tramitador ou manutencao */
      canAcessarInventario: computed(() =>
          userRoles().includes('admin') ||
          userRoles().includes('admin-daglc') ||
          userRoles().includes('almoxarifado') ||
          userRoles().includes('tramitador')
        // userRoles().includes('manutencao')
      ),
      /** Gestão completa do Inventário (Tipos, Características, CRUD e Fotos): somente admin */
      canGerenciarInventario: computed(() =>
        userRoles().includes('admin') ||
        userRoles().includes('admin-daglc')
      )

    };
  }),

  withMethods((
    store,
    errorHandlerService = inject(ErrorHandlerService),
    notificationService = inject(NotificationService),
    authService = inject(AuthService),
    platformId = inject(PLATFORM_ID),
    router = inject(Router)
  ) => ({
    // Entra na no Sistema RH
    login: rxMethod<IAuthRequest>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap((credentials) => authService.login(credentials).pipe(
          finalize(() => patchState(store, { isLoading: false })),
          tapResponse({
            next: (response) => {
              const decodedToken = jwtDecode<IDecodedToken>(response.token);

              patchState(store, {
                token: response.token,
                currentUser: decodedToken,
                sessionOrigin: 'login'
              });

              if (isPlatformBrowser(platformId)) {
                // Guardamos o token do usuário logado no local storage
                localStorage.setItem('jwt-token', response.token);
              }

              // Centraliza o redirecionamento com base nas regras do Token
              if (decodedToken.isForcePasswordChange) {
                router.navigate(['auth/troca-obrigatoria']);
              } else {
                router.navigate(['home']);
              }
            },
            error: (err) => {
              errorHandlerService.handle(err, 'Login');
            }
          })
        ))
      )
    ),

    // Limpa a flag 'sessionOrigin' após processar a notificação de boas-vindas
    clearSessionOrigin() {
      patchState(store, { sessionOrigin: null });
    },

    // Força a redefinição de uma nova senha
    forcePasswordChange: rxMethod<string>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap((newPassword) => {
          const userName = store.currentUser()?.sub || '';

          if (!userName) {
            patchState(store, { isLoading: false });
            notificationService.error('Usuário não encontrado na sessão');
            return EMPTY;
          }
          return authService.forcePasswordChange(userName, newPassword).pipe(
            finalize(() => patchState(store, { isLoading: false })),
            tapResponse({
              next: () => {
                notificationService.success(
                  'Senha atualizada com sucesso! Por favor, faça login com a nova senha.',
                  'Troca de Senha');

                authService.logout();

                patchState(store, {
                  ...initialState,
                  rememberedUsername: userName
                });
                router.navigate(['auth/login']);

              },
              error: (err) => {
                errorHandlerService.handle(err, 'Troca de Senha');
              }
            })
          );
        })
      )
    ),

    // Valida o Token assim que a tela abre
    validateResetToken: rxMethod<string>(
      pipe(
        tap(() => patchState(store, { resetTokenStatus: 'validating' })),
        switchMap((token) =>
          authService.validateResetToken(token).pipe(
            tapResponse({
              next: () => patchState(store, { resetTokenStatus: 'valid' }),
              error: (err) => {
                patchState(store, { resetTokenStatus: 'invalid' });
                errorHandlerService.handle(err, 'Validação Link');
              }
            })
          )
        )
      )
    ),

    // Envia a nova senha
    resetPassword: rxMethod<{ token: string, password: string }>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap(({ token, password }) => {
          const userName = jwtDecode<IDecodedTokenUsername>(token).username;

          return authService.resetPassword(token, password).pipe(
            tapResponse({
              next: () => {
                notificationService.success(
                  'Senha atualizada com sucesso! Você já pode acessar o sistema.',
                  'Senha'
                );
                // Limpa o status do reset para evitar lixo em acessos futuros
                patchState(store, {
                  resetTokenStatus: 'idle',
                  rememberedUsername: userName
                });

                router.navigate(['auth/login']);
              },
              error: (err) => errorHandlerService.handle(err, 'Link')
            }),
            finalize(() => patchState(store, { isLoading: false }))
          );
        })
      )
    ),

    // Envia email com link para redefinição de senha
    forgotPassword: rxMethod<string>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap((email) => authService.forgotPassword(email).pipe(
          finalize(() => patchState(store, { isLoading: false })),
          tapResponse({
            next: () => {
              notificationService.success(
                `Você receberá um <strong>link</strong> de redefinição no E-mail informado.`,
                'E-mail'
              );

              // Redireciona de volta para o login para aguardar o acesso
              router.navigate(['auth/login']);
            },
            error: (err) => {
              errorHandlerService.handle(err, 'Envio E-mail');
            }
          })
        ))
      )
    ),

    // Reset de senha realizado pelo Administrador do Sistema
    resetPasswordByAdmin: rxMethod<{
      userId?: number; onSuccess: (temporaryPassword: string) => void
    }>(
      pipe(
        tap(() => patchState(store, { isLoading: true })),
        switchMap(({ userId, onSuccess }) =>
          authService.resetPasswordByAdmin(userId).pipe(
            tapResponse({
              next: (response) => {
                // A Store não abre o dialog, ela apenas entrega a senha de volta ao Componente!
                onSuccess(response.temporaryPassword);
              },
              error: (err) => errorHandlerService.handle(err, 'Reset por Admin')
            }),
            finalize(() => patchState(store, { isLoading: false }))
          )
        )
      )
    ),

    // Saí do Sistema RH
    logout: rxMethod<void>(
      pipe(
        switchMap(() => authService.logout().pipe(
          tapResponse({
            next: () => notificationService.success('Você saiu do Sistema RH', 'Logout'),
            error: (err) => {
              errorHandlerService.handle(err, 'Logout');
            }
          }),
          finalize(() => {
            if (isPlatformBrowser(platformId)) {
              localStorage.removeItem('jwt-token'); // Limpa ao sair
            }
            patchState(store, initialState);
            router.navigate(['/auth/login']);
          })
        ))
      )
    ),

    forceLogout: () => {
      if (isPlatformBrowser(platformId)) {
        // Limpa o token do navegador sem fazer requisição para a API
        localStorage.removeItem('jwt-token');
      }
      // Reseta o estado global da store
      patchState(store, initialState);

      // Manda para a tela de login
      router.navigate(['/auth/login']);
    },

    // Utilidade para o componente forçar o estado de inválido se não vier token na URL
    setResetTokenInvalid() {
      patchState(store, { resetTokenStatus: 'invalid' });
    }
  })),
  withHooks({
    onInit(store) {
      const platformId = inject(PLATFORM_ID);

      if (isPlatformBrowser(platformId)) {
        const token = localStorage.getItem('jwt-token');
        if (token) {
          try {
            if (isTokenExpired(token, 0)) {
              localStorage.removeItem('jwt-token');
              patchState(store, initialState);
            } else {
              const decoded = jwtDecode<IDecodedToken>(token);
              patchState(store, {
                token: token,
                currentUser: decoded,
                sessionOrigin: 'restore' // Marca como restauração (F5) para reidratar badge sem repetir toast
              });
            }
          } catch (err) {
            localStorage.removeItem('jwt-token');
            patchState(store, initialState);
          }
        }
      }
    }
  })
);
