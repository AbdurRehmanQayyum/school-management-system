import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { apiClient } from "./api-client";
import { loginSchema } from "./validation";
import type { AuthResponse } from "@/types/api";
import {
  isParentRole,
  isTeacherRole,
  isStaffRole,
  roleRedirect,
} from "@/components/features/attendance/roles";

export const { auth, signIn, signOut, handlers } = NextAuth({
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: [
    Credentials({
      credentials: { schoolCode: {}, username: {}, password: {} },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        try {
          const response = await apiClient<AuthResponse>("/auth/login", {
            method: "POST",
            body: parsed.data,
            public: true,
          });
          if (
            (!isStaffRole(response.user.role) &&
              !isParentRole(response.user.role) &&
              !isTeacherRole(response.user.role)) ||
            !response.token
          )
            return null;
          return {
            ...response.user,
            name: response.user.username,
            token: response.token,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        const payload: unknown = JSON.parse(
          Buffer.from(user.token.split(".")[1], "base64url").toString(),
        );
        const expires = z.object({ exp: z.number() }).parse(payload).exp;
        return {
          ...token,
          sub: user.id,
          username: user.username,
          role: user.role,
          schoolId: user.schoolId,
          schoolName: user.schoolName,
          mustChangePassword: user.mustChangePassword,
          backendToken: user.token,
          backendExpiresAt: expires,
        };
      }
      if (
        !token.backendExpiresAt ||
        Date.now() >= token.backendExpiresAt * 1000
      )
        return { ...token, backendToken: "", error: "SessionExpired" as const };
      return token;
    },
    session({ session, token }) {
      session.token = token.backendToken ?? "";
      session.error = token.error;
      session.user = {
        ...session.user,
        id: token.sub ?? "",
        username: token.username ?? "",
        role: token.role ?? "STUDENT",
        schoolId: token.schoolId ?? "",
        schoolName: token.schoolName ?? "",
        mustChangePassword: token.mustChangePassword ?? false,
      };
      return session;
    },
    authorized({ auth: session, request }) {
      if (
        !session?.token ||
        session.error ||
        (!isParentRole(session.user.role) &&
          !isStaffRole(session.user.role) &&
          !isTeacherRole(session.user.role))
      )
        return false;
      const destination = roleRedirect(
        session.user.role,
        request.nextUrl.pathname,
      );
      return destination
        ? Response.redirect(new URL(destination, request.url))
        : true;
    },
  },
});
