import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";

function buildProviders(): NextAuthConfig["providers"] {
  const list: NextAuthConfig["providers"] = [];

  if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) {
    list.push(
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID,
        clientSecret: process.env.AUTH_GITHUB_SECRET,
      })
    );
  }

  const issuer = process.env.AUTH_OIDC_ISSUER?.trim();
  const oidcId = process.env.AUTH_OIDC_CLIENT_ID?.trim();
  const oidcSecret = process.env.AUTH_OIDC_CLIENT_SECRET?.trim();
  if (issuer && oidcId && oidcSecret) {
    list.push({
      id: "oidc",
      name: process.env.AUTH_OIDC_NAME?.trim() || "Enterprise SSO",
      type: "oidc",
      issuer,
      clientId: oidcId,
      clientSecret: oidcSecret,
    });
  }

  return list;
}

const providers = buildProviders();

export const isAuthEnabled = providers.length > 0 && Boolean(process.env.AUTH_SECRET);

const authConfig: NextAuthConfig = {
  providers: providers as NextAuthConfig["providers"],
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  callbacks: {
    async jwt({ token, profile }) {
      if (profile) {
        const claim = process.env.AUTH_ORG_CLAIM?.trim() || "org_id";
        const p = profile as Record<string, unknown>;
        const raw = p[claim] ?? p.org_id ?? p.organization;
        if (typeof raw === "string") token.orgId = raw;
        else if (Array.isArray(raw) && typeof raw[0] === "string") token.orgId = raw[0];
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.sub as string) ?? "";
        if (typeof token.orgId === "string") session.user.orgId = token.orgId;
      }
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = isAuthEnabled
  ? NextAuth(authConfig)
  : {
      handlers: {
        GET: async () =>
          new Response(JSON.stringify({ error: "Authentication is not configured on this server." }), {
            status: 501,
            headers: { "Content-Type": "application/json" },
          }),
        POST: async () =>
          new Response(JSON.stringify({ error: "Authentication is not configured on this server." }), {
            status: 501,
            headers: { "Content-Type": "application/json" },
          }),
      },
      auth: async () => null,
      signIn: async () => {
        throw new Error("Auth is not configured");
      },
      signOut: async () => {},
    };
