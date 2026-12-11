"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Save,
  Upload,
  RotateCcw,
  Building2,
  CheckCircle2,
  AlertCircle,
  FileBadge2,
  Plus,
  Trash2,
  Share2,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { BranchItem } from "@/lib/mock-data";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { compressImageFileToDataUrl } from "@/lib/image-compress";
import CustomSelect from "@/components/ui/CustomSelect";
import KopRaporHeader, {
  KopSocialItem,
  matchBranchByName,
  parseKopSocialItems,
  serializeKopSocialItems,
} from "./KopRaporHeader";

interface KopRaporSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultBranchName?: string;
}

const SUGGESTED_PLATFORMS = ["Instagram", "TikTok", "Facebook", "YouTube", "Website", "Threads"];

export default function KopRaporSettingsModal({
  isOpen,
  onClose,
  defaultBranchName,
}: KopRaporSettingsModalProps) {
  const { branches, patchBranchLocal } = useAppStore();
  const { isSuperAdmin, allowedBranch } = useCurrentUser();

  const availableBranches = isSuperAdmin
    ? branches
    : branches.filter((b) => {
        const cleanAllowed = (allowedBranch || "").replace(/^Cabang\s+/i, "").trim().toLowerCase();
        const bName = (b.name || "").trim().toLowerCase();
        return cleanAllowed
          ? bName === cleanAllowed || matchBranchByName([b], cleanAllowed) !== undefined
          : true;
      });

  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [kopLogoUrl, setKopLogoUrl] = useState<string>("");
  const [kopName, setKopName] = useState<string>("");
  const [kopSubtitle, setKopSubtitle] = useState<string>("");
  const [kopAddress, setKopAddress] = useState<string>("");
  const [kopPhone, setKopPhone] = useState<string>("");
  const [socialItems, setSocialItems] = useState<KopSocialItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const syncedBranchRef = useRef<string>("");

  const activeBranch =
    availableBranches.find((b) => b.id === selectedBranchId) ||
    matchBranchByName(availableBranches, defaultBranchName || allowedBranch) ||
    availableBranches[0] ||
    branches[0];

  const populateFieldsFromBranch = (branch?: BranchItem) => {
    if (!branch) return;
    setKopLogoUrl(branch.kopLogoUrl || "");
    setKopName(
      branch.kopName ||
        `EASY LEARNING HOUSE • MATH FINGERS CABANG ${(branch.name || "").toUpperCase()}`
    );
    setKopSubtitle(
      branch.kopSubtitle !== undefined && branch.kopSubtitle !== null
        ? branch.kopSubtitle
        : "Lembaga Bimbingan Belajar Berhitung Cepat & Akurat Tanpa Alat"
    );
    setKopAddress(
      branch.kopAddress !== undefined && branch.kopAddress !== null
        ? branch.kopAddress
        : branch.address || ""
    );
    setKopPhone(
      branch.kopPhone !== undefined && branch.kopPhone !== null
        ? branch.kopPhone
        : branch.phone && branch.phone !== "-"
        ? branch.phone
        : ""
    );
    setSocialItems(parseKopSocialItems(branch.kopSocial));
    setConfirmReset(false);
  };

  // Reset selected branch whenever modal opens
  useEffect(() => {
    if (!isOpen) {
      syncedBranchRef.current = "";
      setConfirmReset(false);
      return;
    }
    setFeedback(null);
    const initial =
      matchBranchByName(
        availableBranches,
        isSuperAdmin ? defaultBranchName : allowedBranch || defaultBranchName
      ) || availableBranches[0];
    if (initial) {
      setSelectedBranchId(initial.id);
    }
  }, [isOpen, defaultBranchName, allowedBranch, isSuperAdmin]);

  // Populate fields from activeBranch whenever modal opens or selected branch changes
  useEffect(() => {
    if (!isOpen || !activeBranch) return;
    const key = `${activeBranch.id}`;
    if (syncedBranchRef.current === key) return;
    syncedBranchRef.current = key;
    populateFieldsFromBranch(activeBranch);
  }, [isOpen, activeBranch]);

  if (!isOpen) return null;

  const invalidateBranchesEtagOnly = () => {
    try {
      const rawEtags = localStorage.getItem("mf_api_etags");
      if (rawEtags) {
        const parsed = JSON.parse(rawEtags);
        if (parsed && typeof parsed === "object") {
          delete parsed["/api/branches"];
          localStorage.setItem("mf_api_etags", JSON.stringify(parsed));
        }
      }
    } catch {}
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: "Ukuran file logo terlalu besar (maksimal 15 MB).",
      });
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth: 320,
        maxHeight: 320,
        mimeType: "image/webp",
        quality: 0.85,
        maxBytes: 80 * 1024,
      });
      setKopLogoUrl(compressed);
      setFeedback(null);
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal membaca gambar logo. Coba pilih file PNG atau JPG lain.",
      });
    }
  };

  const handleAddSocialItem = () => {
    const used = new Set(socialItems.map((s) => s.platform.trim().toLowerCase()));
    const nextPlatform =
      SUGGESTED_PLATFORMS.find((p) => !used.has(p.toLowerCase())) || "Instagram";
    setSocialItems((prev) => [
      ...prev,
      {
        id: `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform: nextPlatform,
        handle: "",
      },
    ]);
    setFeedback(null);
  };

  const handleUpdateSocialItem = (
    id: string,
    field: "platform" | "handle",
    value: string
  ) => {
    setSocialItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleDeleteSocialItem = (id: string) => {
    setSocialItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranch) return;
    if (!kopName.trim()) {
      setFeedback({ type: "error", message: "Nama bimbel pada KOP Rapor wajib diisi." });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    const serializedSocial = serializeKopSocialItems(socialItems);

    try {
      const res = await fetch("/api/branches", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeBranch.id,
          kopLogoUrl: kopLogoUrl || null,
          kopName: kopName.trim(),
          kopSubtitle: kopSubtitle.trim(),
          kopAddress: kopAddress.trim(),
          kopPhone: kopPhone.trim(),
          kopSocial: serializedSocial,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan KOP Rapor ke database.");
      }

      if (data?.id) {
        patchBranchLocal(data);
      }
      invalidateBranchesEtagOnly();
      populateFieldsFromBranch(data);

      setFeedback({
        type: "success",
        message: `KOP Rapor & akun sosmed Cabang ${activeBranch.name} berhasil disimpan permanen di database!`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.message || "Terjadi kesalahan saat menyimpan KOP Rapor.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetKopToDefault = async () => {
    if (!activeBranch) return;
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/branches", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeBranch.id,
          kopLogoUrl: null,
          kopName: null,
          kopSubtitle: null,
          kopAddress: null,
          kopPhone: null,
          kopSocial: null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal mereset KOP Rapor ke default.");
      }

      if (data?.id) {
        patchBranchLocal(data);
      }
      invalidateBranchesEtagOnly();
      populateFieldsFromBranch(data);

      setFeedback({
        type: "success",
        message: `KOP Rapor Cabang ${activeBranch.name} dikembalikan ke pengaturan default.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.message || "Terjadi kesalahan saat mereset KOP Rapor.",
      });
    } finally {
      setIsSaving(false);
      setConfirmReset(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#0f1a36] rounded-3xl border border-slate-200 dark:border-[#1d2d5a] shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#1d2d5a] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <FileBadge2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base truncate">
                Pengaturan KOP Rapor Resmi
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Logo, nama bimbel, alamat & akun sosmed tersimpan terpisah per cabang.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {/* Branch Picker / Locked Branch Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a]">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-bold">
              <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>KOP Rapor Untuk Cabang:</span>
            </div>

            {isSuperAdmin && availableBranches.length > 1 ? (
              <div className="w-full sm:w-56">
                <CustomSelect
                  value={activeBranch?.id || ""}
                  onChange={(branchId) => {
                    syncedBranchRef.current = "";
                    setFeedback(null);
                    setSelectedBranchId(branchId);
                  }}
                  size="sm"
                  className="w-full"
                  options={availableBranches.map((b) => ({
                    value: b.id,
                    label: `Cabang ${b.name} (${b.code})`,
                  }))}
                />
              </div>
            ) : (
              <span className="px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs border border-emerald-200 dark:border-emerald-800 self-start sm:self-center">
                Cabang {activeBranch?.name || allowedBranch || "-"}
              </span>
            )}
          </div>

          {/* Live Mini Preview */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pratinjau KOP Rapor Langsung
            </div>
            <KopRaporHeader
              compact
              kop={{
                branchName: activeBranch?.name || "Cabang",
                logoUrl: kopLogoUrl || "/logo.png",
                name: kopName || "EASY LEARNING HOUSE • MATH FINGERS",
                subtitle: kopSubtitle,
                address: kopAddress,
                phone: kopPhone,
                socialItems: socialItems.filter((s) => s.handle.trim().length > 0),
              }}
            />
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                feedback.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                  : "bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Logo Uploader */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a] flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
              <img
                src={kopLogoUrl || "/logo.png"}
                alt="Logo KOP Preview"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex-1 space-y-1.5">
              <div className="font-extrabold text-slate-800 dark:text-slate-200">
                Logo Resmi Cabang (PNG / JPG / SVG)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Logo Cabang</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                </label>

                {kopLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setKopLogoUrl("")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 font-bold text-[11px] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Gunakan Logo Default</span>
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-400">
                Jika belum diunggah, rapor otomatis menggunakan logo bawaan Easy Learning House.
              </p>
            </div>
          </div>

          {/* Nama Bimbel & Subtitle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-extrabold text-slate-700 dark:text-slate-200 mb-1">
                Nama Bimbel / Lembaga di KOP
              </label>
              <input
                type="text"
                required
                value={kopName}
                onChange={(e) => setKopName(e.target.value)}
                placeholder="Contoh: EASY LEARNING HOUSE • MATH FINGERS SINGKUT"
                className="w-full p-2.5 rounded-xl bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white font-bold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 dark:text-slate-200 mb-1">
                Subjudul / Tagline KOP
              </label>
              <input
                type="text"
                value={kopSubtitle}
                onChange={(e) => setKopSubtitle(e.target.value)}
                placeholder="Contoh: Berhitung Cepat & Akurat Tanpa Alat"
                className="w-full p-2.5 rounded-xl bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Alamat & Telepon */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-extrabold text-slate-700 dark:text-slate-200 mb-1">
                Alamat Lengkap Cabang pada KOP
              </label>
              <textarea
                rows={2}
                value={kopAddress}
                onChange={(e) => setKopAddress(e.target.value)}
                placeholder="Contoh: Jl. Lintas Sumatera, Sungai Gedang, Kec. Singkut..."
                className="w-full p-2.5 rounded-xl bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-extrabold text-slate-700 dark:text-slate-200 mb-1">
                Kontak / No. WA KOP
              </label>
              <input
                type="text"
                value={kopPhone}
                onChange={(e) => setKopPhone(e.target.value)}
                placeholder="0812-xxxx-xxxx"
                className="w-full p-2.5 rounded-xl bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* CRUD Akun Media Sosial Cabang */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Akun Media Sosial Cabang (Strip Bawah KOP)</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Tampil rata tengah, warna putih Semi Bold Italic (Plus Jakarta Sans).
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddSocialItem}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Sosmed</span>
              </button>
            </div>

            <datalist id="kop-social-platform-list">
              {SUGGESTED_PLATFORMS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>

            {socialItems.length === 0 ? (
              <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-[11px] text-slate-500 dark:text-slate-400">
                Belum ada akun sosmed untuk Cabang {activeBranch?.name || "-"}. Klik{" "}
                <strong>+ Tambah Sosmed</strong> untuk menambahkan.
              </div>
            ) : (
              <div className="space-y-2">
                {socialItems.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-2 items-center bg-white dark:bg-[#0f1a36] p-2 rounded-xl border border-slate-200 dark:border-[#1d2d5a]"
                  >
                    <input
                      type="text"
                      list="kop-social-platform-list"
                      value={item.platform}
                      onChange={(e) =>
                        handleUpdateSocialItem(item.id, "platform", e.target.value)
                      }
                      placeholder="Platform (opsional)"
                      className="col-span-4 sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a] text-slate-800 dark:text-white font-bold text-[11px] focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      value={item.handle}
                      onChange={(e) =>
                        handleUpdateSocialItem(item.id, "handle", e.target.value)
                      }
                      placeholder="Username / Link (cth: @mathfingers.singkut)"
                      className="col-span-7 sm:col-span-7 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a] text-slate-900 dark:text-white font-semibold italic text-[11px] focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteSocialItem(item.id)}
                      title="Hapus akun sosmed ini"
                      className="col-span-1 h-8 flex items-center justify-center rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#1d2d5a]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleResetKopToDefault}
                className={`px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors ${
                  confirmReset
                    ? "bg-rose-600 hover:bg-rose-700 text-white"
                    : "bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{confirmReset ? "Klik Lagi untuk Reset KOP" : "Reset KOP Default"}</span>
              </button>
              {confirmReset && (
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold cursor-pointer transition-colors"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? "Menyimpan..." : "Simpan KOP Cabang"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
