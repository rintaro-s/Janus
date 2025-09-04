declare module '@auth0/nextjs-auth0' {
  export interface User {
    email?: string;
    name?: string;
    sub?: string;
    [key: string]: any;
  }

  export interface UseUser {
    user?: User;
    error?: Error;
    isLoading: boolean;
  }

  export function useUser(): UseUser;
  export const Auth0Provider: React.ComponentType<{ children: React.ReactNode }>;
  export function getAccessToken(): Promise<string>;
}
