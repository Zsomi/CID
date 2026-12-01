import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifyPassword } from "@/lib/password";
import { PrismaAdapter } from "@auth/prisma-adapter";

import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  // Auth.js Credentials providers require JWT sessions.
  session: { strategy: "jwt" },
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      type: "credentials",
      credentials: {
        discordName: { label: "Discord felhasználónév", type: "text" },
        icName: { label: "IC név", type: "text" },
        password: { label: "Jelszó", type: "password" },
      },
      authorize: async (credentials) => {
        const discordName =
          typeof credentials?.discordName === "string"
            ? credentials.discordName.trim().toLowerCase()
            : "";
        const icName =
          typeof credentials?.icName === "string"
            ? credentials.icName.trim()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (
          discordName.length < 3 ||
          discordName.length > 32 ||
          !icName ||
          !password
        ) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { discordId: discordName },
          include: { characters: { where: { archivedAt: null, icName } } },
        });
        if (!user?.passwordHash) return null;
        if (!(await verifyPassword(password, user.passwordHash))) return null;
        if (user.characters.length === 0) return null;

        return { id: user.id, name: user.name, image: user.image };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
      }
      return session;
    },
  },
});
