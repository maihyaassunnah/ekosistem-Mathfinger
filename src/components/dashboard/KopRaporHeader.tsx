"use client";

import React from "react";
import { MapPin, Phone } from "lucide-react";
import { BranchItem } from "@/lib/mock-data";

export interface KopSocialItem {
  id: string;
  platform: string;
  handle: string;
}

export interface BranchKopData {
  branchName: string;
  logoUrl: string;
  name: string;
  subtitle: string;
  address: string;
  phone: string;
  socialItems: KopSocialItem[];
}

export function parseKopSocialItems(raw?: string | null): KopSocialItem[] {
  if (!raw || !raw.trim()) return [];
  const trimmed = raw.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item: any, idx: number) => ({
          id: typeof item?.id === "string" && item.id ? item.id : `soc-${idx}`,
          platform: typeof item?.platform === "string" ? item.platform.trim() : "",
          handle: typeof item?.handle === "string" ? item.handle.trim() : "",
        }))
        .filter((item) => item.handle.length > 0);
    }
  } catch {
    // Plain string fallback
  }
  return [{ id: "soc-0", platform: "", handle: trimmed }];
}

export function serializeKopSocialItems(items: KopSocialItem[]): string {
  const cleaned = items
    .map((item, idx) => ({
      id: item.id || `soc-${idx}`,
      platform: (item.platform || "").trim(),
      handle: (item.handle || "").trim(),
    }))
    .filter((item) => item.handle.length > 0);
  return JSON.stringify(cleaned);
}

export function matchBranchByName(
  branches: BranchItem[],
  branchName?: string | null
): BranchItem | undefined {
  const clean = (branchName || "").replace(/^Cabang\s+/i, "").trim().toLowerCase();
  if (!clean) return branches[0];
  return (
    branches.find((b) => b.name?.trim().toLowerCase() === clean) ||
    branches.find((b) => {
      const bName = (b.name || "").trim().toLowerCase();
      const bCode = (b.code || "").trim().toLowerCase();
      if (clean.includes("bangko") || clean.includes("tabir")) {
        return bName.includes("bangko") || bName.includes("tabir") || bCode === "bgk";
      }
      if (clean.includes("singkut")) {
        return bName.includes("singkut") || bCode === "skt";
      }
      if (clean.includes("sarolangun")) {
        return bName.includes("sarolangun") || bCode === "srl";
      }
      return bName.includes(clean) || clean.includes(bName);
    })
  );
}

export function resolveBranchKopInfo(
  branches: BranchItem[],
  branchName?: string | null
): BranchKopData {
  const matched = matchBranchByName(branches, branchName);
  const resolvedBranchName = matched?.name || branchName || "Singkut";

  const logoUrl = matched?.kopLogoUrl?.trim() || "/logo.png";
  const name =
    matched?.kopName?.trim() ||
    `EASY LEARNING HOUSE • MATH FINGERS CABANG ${resolvedBranchName.toUpperCase()}`;
  const subtitle =
    matched?.kopSubtitle !== undefined && matched?.kopSubtitle !== null
      ? matched.kopSubtitle.trim()
      : "Lembaga Bimbingan Belajar Berhitung Cepat & Akurat Tanpa Alat";
  const address =
    matched?.kopAddress !== undefined && matched?.kopAddress !== null
      ? matched.kopAddress.trim()
      : matched?.address?.trim() || "";
  const rawBranchPhone = matched?.phone?.trim() || "";
  const rawPhone =
    matched?.kopPhone !== undefined && matched?.kopPhone !== null
      ? matched.kopPhone.trim()
      : rawBranchPhone && rawBranchPhone !== "-"
      ? rawBranchPhone
      : "";
  const socialItems = parseKopSocialItems(matched?.kopSocial);

  return {
    branchName: resolvedBranchName,
    logoUrl,
    name,
    subtitle,
    address,
    phone: rawPhone,
    socialItems,
  };
}

interface KopRaporHeaderProps {
  kop: BranchKopData;
  compact?: boolean;
}

export default function KopRaporHeader({
  kop,
  compact = false,
}: KopRaporHeaderProps) {
  const visibleSocials = (kop.socialItems || []).filter((s) => s.handle.trim().length > 0);

  return (
    <div className="rapor-keep-together rounded-2xl border border-emerald-200/90 bg-white overflow-hidden shadow-xs">
      {/* Upper Official Institutional Letterhead (Rata Tengah) */}
      <div
        className={`${
          compact
            ? "px-3.5 py-3 gap-2.5 sm:gap-3"
            : "px-4 py-4 sm:px-6 sm:py-5 print:px-4 print:py-3.5 gap-3 sm:gap-4 print:gap-4"
        } flex flex-col sm:flex-row print:flex-row items-center bg-white`}
      >
        <div
          className={`${
            compact
              ? "w-12 h-12 p-1 rounded-xl"
              : "w-14 h-14 sm:w-20 sm:h-20 print:w-16 print:h-16 p-1.5 rounded-2xl"
          } shrink-0 bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden`}
        >
          <img
            src={kop.logoUrl || "/logo.png"}
            alt={`Logo ${kop.name}`}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="min-w-0 flex-1 text-center space-y-0.5">
          <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] text-emerald-700 text-center">
            Lembaga Bimbingan Belajar
          </div>
          <h2
            className={`${
              compact ? "text-sm sm:text-base" : "text-base sm:text-xl print:text-lg"
            } font-black text-slate-900 tracking-tight uppercase leading-tight break-words text-center`}
          >
            {kop.name}
          </h2>
          {kop.subtitle && (
            <p
              className={`${
                compact ? "text-[10px]" : "text-[11px] sm:text-xs"
              } font-bold text-emerald-800 leading-snug text-center`}
            >
              {kop.subtitle}
            </p>
          )}
          {(kop.address || kop.phone) && (
            <div
              className={`${
                compact ? "text-[9.5px]" : "text-[10px] sm:text-[11px]"
              } text-slate-600 pt-0.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 leading-snug text-center`}
            >
              {kop.address && (
                <span className="inline-flex items-center justify-center gap-1">
                  <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>{kop.address}</span>
                </span>
              )}
              {kop.phone && (
                <span className="inline-flex items-center justify-center gap-1 font-semibold text-slate-700">
                  <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>{kop.phone}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right spacer matching logo width so letterhead text stays mathematically centered */}
        <div
          aria-hidden="true"
          className={`hidden sm:block print:block shrink-0 ${
            compact ? "w-12" : "sm:w-20 print:w-16"
          }`}
        />
      </div>

      {/* Classic Official Double-Line Letterhead Divider */}
      <div className="border-t-[3px] border-emerald-700">
        <div className="h-[2px] bg-emerald-600/30 mt-[2px]" />
      </div>

      {/* Bottom Social Media Strip (Rata Tengah, Putih, Semi Bold, Italic, Plus Jakarta Sans) */}
      <div
        style={{ fontFamily: '"Plus Jakarta Sans", var(--font-sans), sans-serif' }}
        className={`${
          compact
            ? "px-3.5 py-2 text-[11px]"
            : "px-4 py-2.5 sm:px-6 sm:py-2.5 print:px-4 print:py-2 text-xs sm:text-[13px] print:text-[11.5px]"
        } bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold italic text-center flex flex-wrap items-center justify-center gap-x-3 gap-y-1`}
      >
        {visibleSocials.length > 0 ? (
          visibleSocials.map((item, idx) => (
            <React.Fragment key={item.id || `${item.platform}-${idx}`}>
              {idx > 0 && <span className="text-white/70">•</span>}
              <span className="inline-flex items-center justify-center">
                {item.platform ? `${item.platform}: ${item.handle}` : item.handle}
              </span>
            </React.Fragment>
          ))
        ) : compact ? (
          <span className="text-white/85">
            Tambahkan akun sosmed cabang pada form di bawah...
          </span>
        ) : (
          <>
            <span className="print:hidden text-white/90">
              Akun sosmed cabang belum diatur — atur di menu Atur KOP Rapor
            </span>
            <span className="hidden print:inline text-white">
              Easy Learning House • Cabang {kop.branchName}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
