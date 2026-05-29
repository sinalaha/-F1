import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import type { Session } from "next-auth";

/** id в JWT/session; без него Prisma-операции с userId падают. */
export function getSessionUserId(session: Session | null): string | null {
  if (!session?.user) return null;
  const id = (session.user as { id?: string }).id;
  return typeof id === "string" && id.length > 0 ? id : null;
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.trim().toLowerCase() },
        });

        if (!user) return null;

        const isValid = await compare(credentials.password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as unknown as { role: string }).role;
        if (user.email) token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (!session.user) return session;

      const email =
        typeof token.email === "string" && token.email.length > 0
          ? token.email
          : typeof session.user.email === "string"
            ? session.user.email
            : null;

      if (email) {
        const dbUser = await prisma.user.findUnique({
          where: { email },
          select: { id: true, role: true },
        });
        if (dbUser) {
          (session.user as unknown as { id: string; role: string }).id = dbUser.id;
          (session.user as unknown as { id: string; role: string }).role = dbUser.role;
          return session;
        }
      }

      (session.user as unknown as { id: string; role: string }).id = token.id as string;
      (session.user as unknown as { id: string; role: string }).role = token.role as string;
      return session;
    },
  },
};
