export type UserRole = "company" | "candidate";

export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthMeData {
  user: AuthUser;
  /**
   * Returned by GET /me exclusively when user.role === "candidate".
   */
  profileCompleted?: boolean;
}

export interface AuthMutationData {
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
  role: UserRole;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";
