"use client";

import { useSession } from "next-auth/react";
import { CURRENT_USER } from "@/lib/mock-data";

export interface ImpersonatorInfo {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  branchName?: string;
  picture?: string | null;
}

export interface CurrentUserInfo {
  id?: string;
  name: string;
  email: string;
  role: string;
  branchName: string;
  avatarUrl?: string;
  isSuperAdmin: boolean;
  isBranchAdmin: boolean;
  isBranchAssistant: boolean;
  isTutor: boolean;
  allowedBranch: string | null;
  impersonatedBy: ImpersonatorInfo | null;
  canAccess: (pathname: string) => boolean;
}

/** Syncs localStorage mf_logged_user cache when switching or restoring accounts. */
export function syncLoggedUserCache(user: {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  branchName?: string;
  avatarUrl?: string;
} | null) {
  if (typeof window === "undefined") return;
  try {
    // Clear conditional ETag cache whenever account changes so new user gets fresh scoped data
    localStorage.removeItem("mf_api_etags");
    if (!user) {
      localStorage.removeItem("mf_logged_user");
      return;
    }
    localStorage.setItem(
      "mf_logged_user",
      JSON.stringify({
        id: user.id,
        name: user.name || "",
        email: user.email || "",
        role: user.role || "",
        branchName: user.branchName || "",
        avatarUrl: user.avatarUrl || "",
      })
    );
  } catch {
    // ignore storage errors
  }
}

/** Ends impersonation session, restores Super Admin cache, and navigates back to /dashboard/cabang. */
export async function exitImpersonationToSuperAdmin(
  impersonatedBy: ImpersonatorInfo,
  updateSession: (data?: any) => Promise<any>
) {
  await updateSession({ stopImpersonation: true });
  syncLoggedUserCache({
    id: impersonatedBy.id,
    name: impersonatedBy.name,
    email: impersonatedBy.email,
    role: "Super Admin",
    branchName: impersonatedBy.branchName || "Semua Cabang (Pusat)",
    avatarUrl: impersonatedBy.picture || "",
  });
  window.location.href = "/dashboard/cabang";
}

export function useCurrentUser(): CurrentUserInfo {
  const sessionResult = useSession();
  const session = sessionResult?.data;

  // Check localStorage for active user override (useful during offline, local testing, or initial session hydration)
  let localUser: any = null;
  let adminAvatar = "";
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("mf_logged_user");
      if (saved) localUser = JSON.parse(saved);
      // Prevent stale localStorage from a different account overriding an active NextAuth session
      if (
        session?.user?.email &&
        localUser?.email &&
        localUser.email.toLowerCase().trim() !== session.user.email.toLowerCase().trim()
      ) {
        localUser = null;
      }
      if (localUser?.avatarUrl) adminAvatar = localUser.avatarUrl;

      const currentEmail = session?.user?.email || localUser?.email || CURRENT_USER.email;
      const savedAdmins = localStorage.getItem("mf_branchAdmins");
      if (savedAdmins) {
        const admins = JSON.parse(savedAdmins);
        if (Array.isArray(admins)) {
          const matched = admins.find(
            (a: any) => a.email && a.email.toLowerCase() === (currentEmail || "").toLowerCase()
          );
          if (matched?.avatarUrl) {
            adminAvatar = matched.avatarUrl;
          }
        }
      }
    } catch {
      // ignore
    }
  }

  let rawName = session?.user?.name || localUser?.name || CURRENT_USER.name;
  const rawEmail = session?.user?.email || localUser?.email || CURRENT_USER.email;
  const rawRole = ((session?.user as any)?.role || localUser?.role || CURRENT_USER.role) as string;
  const rawBranch = ((session?.user as any)?.branchName || localUser?.branchName || (CURRENT_USER as any).branch || "Semua Cabang (Pusat)") as string;
  const avatarUrl = adminAvatar || session?.user?.image || localUser?.avatarUrl || CURRENT_USER.avatar || "";

  // Exact user requirement: if account is febri, display as Ustadzah Febri
  if (rawEmail.toLowerCase().includes("febri") || rawName.toLowerCase().includes("febri")) {
    rawName = "Ustadzah Febri";
  }

  const isSuperAdmin =
    (rawRole === "SUPER_ADMIN" ||
      rawRole === "Super Admin" ||
      rawEmail.toLowerCase() === "wahyudinhafiz123@gmail.com" ||
      rawEmail.toLowerCase() === "ma.ihyaassunnah@gmail.com" ||
      rawEmail.toLowerCase().includes("superadmin")) &&
    !rawEmail.toLowerCase().includes("febri") &&
    !rawEmail.toLowerCase().includes("dwsafitri") &&
    !rawEmail.toLowerCase().includes("uswatun") &&
    !rawEmail.toLowerCase().includes("aturrahmah") &&
    !rawEmail.toLowerCase().includes("singkut") &&
    !rawEmail.toLowerCase().includes("bangko") &&
    !rawEmail.toLowerCase().includes("sarolangun");

  const isBranchAssistant =
    !isSuperAdmin &&
    (rawRole === "BRANCH_ASSISTANT" ||
      rawRole === "Asisten Cabang" ||
      rawEmail.toLowerCase().includes("asisten") ||
      rawEmail.toLowerCase().includes("uswatun"));

  const isBranchAdmin =
    !isSuperAdmin &&
    !isBranchAssistant &&
    (rawRole === "BRANCH_ADMIN" ||
      rawRole === "Admin Cabang" ||
      rawEmail.toLowerCase().includes("singkut.mathfingers") ||
      rawEmail.toLowerCase().includes("bangko.mathfingers") ||
      rawEmail.toLowerCase().includes("sarolangun.mathfingers") ||
      rawEmail.toLowerCase().includes("febriantidewi") ||
      rawEmail.toLowerCase().includes("dwsafitri") ||
      rawEmail.toLowerCase().includes("aturrahmah"));

  const isTutor =
    !isSuperAdmin &&
    !isBranchAdmin &&
    !isBranchAssistant &&
    (rawRole === "TUTOR" || rawRole === "Tutor" || rawRole === "Pengajar");

  let allowedBranch: string | null = null;
  if (!isSuperAdmin) {
    if (rawBranch && !rawBranch.toLowerCase().includes("pusat") && !rawBranch.toLowerCase().includes("semua")) {
      allowedBranch = rawBranch.replace(/^Cabang\s+/i, "").trim();
    } else if (
      rawEmail.toLowerCase().includes("bangko") ||
      rawEmail.toLowerCase().includes("dwsafitri") ||
      rawEmail.toLowerCase().includes("uswatun")
    ) {
      allowedBranch = "Bangko";
    } else if (
      rawEmail.toLowerCase().includes("aturrahmah") ||
      rawEmail.toLowerCase().includes("sarolangun")
    ) {
      allowedBranch = "Sarolangun";
    } else if (
      rawEmail.toLowerCase().includes("febri") ||
      rawEmail.toLowerCase().includes("singkut")
    ) {
      allowedBranch = "Singkut";
    } else {
      allowedBranch = "Singkut";
    }
  }

  const canAccess = (pathname: string): boolean => {
    if (isSuperAdmin) return true;

    // Admin Cabang cannot access Cabang, Pengaturan, Database, Website, and Kartu QR
    if (isBranchAdmin) {
      if (pathname.startsWith("/dashboard/cabang")) return false;
      if (pathname.startsWith("/dashboard/pengaturan")) return false;
      if (pathname.startsWith("/dashboard/database")) return false;
      if (pathname.startsWith("/dashboard/website")) return false;
      if (pathname.startsWith("/dashboard/kartu-qr")) return false;
      return true;
    }

    // Asisten Cabang cannot access Cabang, Pengaturan, Database, Website, Kartu QR, Keuangan, and Presensi Tutor Admin
    if (isBranchAssistant) {
      if (pathname.startsWith("/dashboard/cabang")) return false;
      if (pathname.startsWith("/dashboard/pengaturan")) return false;
      if (pathname.startsWith("/dashboard/database")) return false;
      if (pathname.startsWith("/dashboard/website")) return false;
      if (pathname.startsWith("/dashboard/kartu-qr")) return false;
      if (pathname.startsWith("/dashboard/presensi-tutor")) return false;
      if (pathname.startsWith("/dashboard/arus-keuangan")) return false;
      if (pathname.startsWith("/dashboard/riwayat-spp")) return false;
      if (pathname.startsWith("/dashboard/spp")) return false;
      return true;
    }

    // Tutor has same restrictions as assistant
    if (isTutor) {
      if (pathname.startsWith("/dashboard/cabang")) return false;
      if (pathname.startsWith("/dashboard/pengaturan")) return false;
      if (pathname.startsWith("/dashboard/database")) return false;
      if (pathname.startsWith("/dashboard/website")) return false;
      if (pathname.startsWith("/dashboard/kartu-qr")) return false;
      if (pathname.startsWith("/dashboard/presensi-tutor")) return false;
      if (pathname.startsWith("/dashboard/arus-keuangan")) return false;
      if (pathname.startsWith("/dashboard/riwayat-spp")) return false;
      if (pathname.startsWith("/dashboard/spp")) return false;
      return true;
    }

    return true;
  };

  return {
    id: (session?.user as any)?.id || localUser?.id,
    name: rawName,
    email: rawEmail,
    role: isSuperAdmin
      ? "Super Admin"
      : isBranchAdmin
      ? "Admin Cabang"
      : isBranchAssistant
      ? "Asisten Cabang"
      : isTutor
      ? "Tutor"
      : rawRole,
    branchName: allowedBranch ? `Cabang ${allowedBranch}` : "Semua Cabang (Pusat)",
    avatarUrl,
    isSuperAdmin,
    isBranchAdmin,
    isBranchAssistant,
    isTutor,
    allowedBranch,
    impersonatedBy: (session?.user as any)?.impersonatedBy || null,
    canAccess,
  };
}
