import type { DefaultSession } from "next-auth";
import type { Role } from "./domain";

declare module "next-auth" {
  interface User {
    username: string;
    role: Role;
    schoolId: string;
    schoolName: string;
    token: string;
    mustChangePassword: boolean;
  }
  interface Session {
    token: string;
    error?: "SessionExpired";
    user: DefaultSession["user"] & {
      id: string;
      username: string;
      role: Role;
      schoolId: string;
      schoolName: string;
      mustChangePassword: boolean;
    };
  }
}
declare module "@auth/core/jwt" {
  interface JWT {
    username?: string;
    role?: Role;
    schoolId?: string;
    schoolName?: string;
    backendToken?: string;
    backendExpiresAt?: number;
    mustChangePassword?: boolean;
    error?: "SessionExpired";
  }
}
