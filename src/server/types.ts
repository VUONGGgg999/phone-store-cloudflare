export interface AuthUser {
  sub: string;
  email: string;
  role: 'customer' | 'admin';
  full_name: string;
}

export type AppVariables = {
  user: AuthUser;
};
