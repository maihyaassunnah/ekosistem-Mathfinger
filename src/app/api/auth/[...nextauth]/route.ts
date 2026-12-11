import NextAuth, { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { toCachedMediaUrl } from "@/lib/http-cache";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email dan kata sandi wajib diisi");
        }

        const normalizedEmail = credentials.email.toLowerCase().trim();

        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          include: { branch: true },
        });

        if (!user) {
          throw new Error("Akun belum terdaftar. Silakan hubungi Super Admin.");
        }

        if (user.status !== "ACTIVE") {
          throw new Error("Akun Anda sedang dinonaktifkan oleh administrator.");
        }

        let isPasswordValid = false;
        if (
          user.passwordHash.startsWith("$2a$") ||
          user.passwordHash.startsWith("$2b$")
        ) {
          isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          );
        } else {
          isPasswordValid = user.passwordHash === credentials.password;
          // Auto-upgrade legacy plain password to secure bcrypt hash
          if (isPasswordValid) {
            try {
              const upgradedHash = await bcrypt.hash(credentials.password, 10);
              await prisma.user.update({
                where: { id: user.id },
                data: { passwordHash: upgradedHash },
              });
            } catch (err) {
              console.error("Gagal meng-upgrade hash kata sandi:", err);
            }
          }
        }

        if (!isPasswordValid) {
          throw new Error("Kata sandi yang Anda masukkan salah.");
        }

        const resolvedAvatar = toCachedMediaUrl("avatar", user.id, user.avatarUrl, user.updatedAt);
        const safeAvatar =
          resolvedAvatar && !resolvedAvatar.startsWith("data:") && resolvedAvatar.length < 500
            ? resolvedAvatar
            : null;

        return {
          id: user.id,
          name: user.fullName,
          email: user.email,
          role: user.role,
          branchName: user.branch?.branchName || "Semua Cabang (Pusat)",
          image: safeAvatar,
        };
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!user?.email) return false;

        const normalizedEmail = user.email.toLowerCase().trim();

        // Check if this Google email has been registered beforehand
        const existingUser = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (!existingUser) {
          console.warn(
            `Akses Google DITOLAK: ${normalizedEmail} belum terdaftar di sistem.`
          );
          // Returning false will redirect to /login?error=AccessDenied
          return false;
        }

        if (existingUser.status !== "ACTIVE") {
          console.warn(
            `Akses Google DITOLAK: ${normalizedEmail} berstatus nonaktif.`
          );
          return false;
        }

        return true;
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = (user as any).role;
        token.branchName = (user as any).branchName;
        const img = (user as any).image || (user as any).avatarUrl;
        // Never put base64 or oversized strings into JWT cookie to prevent HTTP 431
        if (img && typeof img === "string" && !img.startsWith("data:") && img.length < 500) {
          token.picture = img;
        } else {
          token.picture = null;
        }
      }

      if (trigger === "update" && session) {
        const originalActor = (token as any).impersonatedBy;
        const actorId = originalActor?.id || token.id;
        const actorEmail = (originalActor?.email || token.email || "")
          .toString()
          .toLowerCase()
          .trim();
        const isActorSuperAdminClaim =
          originalActor?.role === "SUPER_ADMIN" ||
          (!originalActor &&
            (token.role === "SUPER_ADMIN" ||
              actorEmail === "wahyudinhafiz123@gmail.com"));

        if (session.stopImpersonation && originalActor) {
          token.id = originalActor.id;
          token.name = originalActor.name;
          token.email = originalActor.email;
          token.role = originalActor.role;
          token.branchName = originalActor.branchName;
          token.picture = originalActor.picture ?? null;
          delete (token as any).impersonatedBy;
        } else if (session.impersonateUserId && isActorSuperAdminClaim) {
          // Verify in DB that the real actor is an active SUPER_ADMIN
          const actorUser = actorId
            ? await prisma.user.findUnique({ where: { id: String(actorId) } })
            : actorEmail
            ? await prisma.user.findUnique({ where: { email: actorEmail } })
            : null;

          if (actorUser && actorUser.role === "SUPER_ADMIN" && actorUser.status === "ACTIVE") {
            const targetUser = await prisma.user.findUnique({
              where: { id: String(session.impersonateUserId) },
              include: { branch: true },
            });

            if (targetUser) {
              if (targetUser.id === actorUser.id && originalActor) {
                token.id = originalActor.id;
                token.name = originalActor.name;
                token.email = originalActor.email;
                token.role = originalActor.role;
                token.branchName = originalActor.branchName;
                token.picture = originalActor.picture ?? null;
                delete (token as any).impersonatedBy;
              } else if (targetUser.id !== token.id) {
                if (!originalActor) {
                  (token as any).impersonatedBy = {
                    id: token.id,
                    name: token.name,
                    email: token.email,
                    role: token.role,
                    branchName: token.branchName,
                    picture: token.picture ?? null,
                  };
                }

                const resolvedTargetAvatar = toCachedMediaUrl(
                  "avatar",
                  targetUser.id,
                  targetUser.avatarUrl,
                  targetUser.updatedAt
                );
                const safeTargetAvatar =
                  resolvedTargetAvatar &&
                  !resolvedTargetAvatar.startsWith("data:") &&
                  resolvedTargetAvatar.length < 500
                    ? resolvedTargetAvatar
                    : null;

                token.id = targetUser.id;
                token.name = targetUser.fullName;
                token.email = targetUser.email;
                token.role = targetUser.role;
                token.branchName = targetUser.branch?.branchName || "Semua Cabang (Pusat)";
                token.picture = safeTargetAvatar;
              }
            }
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.name = (token.name as string) || session.user.name;
        session.user.email = (token.email as string) || session.user.email;
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).branchName = token.branchName;
        (session.user as any).impersonatedBy = (token as any).impersonatedBy || null;
        session.user.image = (token.picture as string) || null;

        if (!token.role && session.user.email) {
          const dbUser = await prisma.user.findUnique({
            where: { email: session.user.email.toLowerCase().trim() },
            include: { branch: true },
          });
          if (dbUser) {
            (session.user as any).id = dbUser.id;
            (session.user as any).role = dbUser.role;
            (session.user as any).branchName =
              dbUser.branch?.branchName || "Semua Cabang (Pusat)";
            const resolvedDbAvatar = toCachedMediaUrl(
              "avatar",
              dbUser.id,
              dbUser.avatarUrl,
              dbUser.updatedAt
            );
            if (resolvedDbAvatar && !resolvedDbAvatar.startsWith("data:") && resolvedDbAvatar.length < 500) {
              session.user.image = resolvedDbAvatar;
            }
          }
        }
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      else if (new URL(url).origin === baseUrl) return url;
      return `${baseUrl}/dashboard`;
    },
  },
  secret:
    process.env.NEXTAUTH_SECRET ||
    "super-secret-mathfingers-key-2026",
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
