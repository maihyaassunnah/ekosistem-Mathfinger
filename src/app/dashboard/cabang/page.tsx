"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import {
  Building2,
  Users,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Edit2,
  Trash2,
  Key,
  ArrowLeftRight,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  Mail,
  Lock,
  Search,
  RefreshCw,
} from "lucide-react";
import { useAppStore, BranchAdminItem } from "@/lib/store";
import { BranchItem } from "@/lib/mock-data";
import { useCurrentUser, syncLoggedUserCache } from "@/lib/useCurrentUser";
import { compressImageFileToDataUrl } from "@/lib/image-compress";
import CustomSelect from "@/components/ui/CustomSelect";

export default function CabangDanAdminPage() {
  const {
    branches,
    addBranch,
    updateBranch,
    deleteBranch,
    refreshData,
    branchAdmins,
    addBranchAdmin,
    updateBranchAdmin,
    deleteBranchAdmin,
    students,
  } = useAppStore();

  const { update: updateSession } = useSession();
  const currentUser = useCurrentUser();

  const [activeTab, setActiveTab] = useState<"CABANG" | "ADMIN">("CABANG");
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSubmittingBranch, setIsSubmittingBranch] = useState(false);
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await refreshData();
      setSuccessToast("Data berhasil disinkronkan dengan database PostgreSQL!");
    } catch {
      setSuccessToast("Sinkronisasi database selesai.");
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSuccessToast(null), 3500);
    }
  };

  // Branch Form Modal State
  const [isAddBranchOpen, setIsAddBranchOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchItem | null>(null);
  const [branchForm, setBranchForm] = useState({
    code: "",
    name: "",
    address: "",
    phone: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
    programs: ["MATEMATIKA"] as string[],
  });

  // Admin Form Modal State
  const [isAddAdminOpen, setIsAddAdminOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<BranchAdminItem | null>(null);
  const [passwordModalAdmin, setPasswordModalAdmin] = useState<BranchAdminItem | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordAlert, setPasswordAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isSubmittingAdmin, setIsSubmittingAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    branchName: "Singkut" as any,
    role: "Admin Cabang" as any,
    status: "Aktif" as "Aktif" | "Nonaktif",
    avatarUrl: "",
    ttl: "",
    address: "",
    lastEducation: "",
    gender: "",
  });

  // Handle Branch CRUD
  const handleOpenAddBranch = () => {
    setBranchForm({
      code: "",
      name: "",
      address: "",
      phone: "0812-",
      status: "ACTIVE",
      programs: ["MATEMATIKA"],
    });
    setIsAddBranchOpen(true);
  };

  const handleOpenEditBranch = (b: BranchItem) => {
    setEditingBranch(b);
    setBranchForm({
      code: b.code,
      name: b.name,
      address: b.address,
      phone: b.phone,
      status: b.status,
      programs: Array.isArray((b as any).programs) ? (b as any).programs : ["MATEMATIKA"],
    });
  };

  const handleSubmitBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingBranch(true);
    try {
      if (editingBranch) {
        updateBranch(editingBranch.id, branchForm);
        setEditingBranch(null);
        setSuccessToast(`Cabang "${branchForm.name}" berhasil diperbarui di database!`);
      } else {
        addBranch(branchForm);
        setIsAddBranchOpen(false);
        setSuccessToast(`Cabang "${branchForm.name}" berhasil dibuka dan tersimpan di database!`);
      }
      await refreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingBranch(false);
      setTimeout(() => setSuccessToast(null), 4000);
    }
  };

  const handleDeleteBranch = async (b: BranchItem) => {
    if (confirm(`Hapus atau nonaktifkan cabang ${b.name}? Sistem akan memperbarui database.`)) {
      deleteBranch(b.id);
      setSuccessToast(`Cabang "${b.name}" telah dihapus/dinonaktifkan di database.`);
      await refreshData();
      setTimeout(() => setSuccessToast(null), 4000);
    }
  };

  // Handle Admin CRUD
  const handleOpenAddAdmin = () => {
    setAdminForm({
      fullName: "",
      email: "",
      password: "password123",
      phone: "0812-",
      branchName: (branches[0]?.name as any) || "Singkut",
      role: "Admin Cabang",
      status: "Aktif",
      avatarUrl: "",
      ttl: "",
      address: "",
      lastEducation: "",
      gender: "",
    });
    setIsAddAdminOpen(true);
  };

  const handleOpenEditAdmin = (a: BranchAdminItem) => {
    setEditingAdmin(a);
    setAdminForm({
      fullName: a.fullName,
      email: a.email,
      password: "",
      phone: a.phone,
      branchName: a.branchName,
      role: a.role,
      status: a.status,
      avatarUrl: a.avatarUrl || "",
      ttl: a.ttl || "",
      address: a.address || "",
      lastEducation: a.lastEducation || "",
      gender: a.gender || "",
    });
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalAdmin || !newPasswordInput.trim()) return;
    setIsSavingPassword(true);
    setPasswordAlert(null);

    try {
      const res = await fetch("/api/admins", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: passwordModalAdmin.id,
          password: newPasswordInput.trim(),
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal mengubah kata sandi.");
      }

      updateBranchAdmin(passwordModalAdmin.id, {
        password: newPasswordInput.trim(),
      });

      setPasswordAlert({
        type: "success",
        message: "Kata sandi berhasil diperbarui permanen di database server!",
      });
      setSuccessToast(`Kata sandi untuk ${passwordModalAdmin.fullName} berhasil diperbarui!`);

      setTimeout(() => {
        setPasswordModalAdmin(null);
        setPasswordAlert(null);
        setIsSavingPassword(false);
        setSuccessToast(null);
      }, 1500);
    } catch (err: any) {
      setPasswordAlert({
        type: "error",
        message: err.message || "Gagal memperbarui kata sandi akun.",
      });
      setIsSavingPassword(false);
    }
  };

  const handleSubmitAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingAdmin(true);
    try {
      if (editingAdmin) {
        const updatePayload: any = {
          fullName: adminForm.fullName,
          email: adminForm.email,
          phone: adminForm.phone,
          branchName: adminForm.branchName,
          role: adminForm.role,
          status: adminForm.status,
          avatarUrl: adminForm.avatarUrl,
          ttl: adminForm.ttl,
          address: adminForm.address,
          lastEducation: adminForm.lastEducation,
          gender: adminForm.gender,
        };
        if (adminForm.password && adminForm.password.trim().length > 0) {
          updatePayload.password = adminForm.password.trim();
        }
        updateBranchAdmin(editingAdmin.id, updatePayload);
        setEditingAdmin(null);
        setSuccessToast("Data akun berhasil diperbarui!");
      } else {
        addBranchAdmin({
          fullName: adminForm.fullName,
          email: adminForm.email,
          phone: adminForm.phone,
          branchName: adminForm.branchName,
          role: adminForm.role,
          status: adminForm.status,
          password: adminForm.password,
          avatarUrl: adminForm.avatarUrl,
          ttl: adminForm.ttl,
          address: adminForm.address,
          lastEducation: adminForm.lastEducation,
          gender: adminForm.gender,
        });
        setIsAddAdminOpen(false);
        setSuccessToast("Akun baru berhasil diterbitkan!");
      }
    } finally {
      setIsSubmittingAdmin(false);
      setTimeout(() => setSuccessToast(null), 3500);
    }
  };

  const handleSwitchAccount = async (adm: BranchAdminItem) => {
    if (impersonatingId) return;
    if (adm.email.toLowerCase() === currentUser.email.toLowerCase()) {
      setSuccessToast(`Akun ${adm.fullName} sedang aktif digunakan.`);
      setTimeout(() => setSuccessToast(null), 2500);
      return;
    }

    setImpersonatingId(adm.id);
    try {
      const updatedSession = await updateSession({ impersonateUserId: adm.id });
      const switchedEmail = updatedSession?.user?.email?.toLowerCase().trim();

      if (switchedEmail === adm.email.toLowerCase().trim()) {
        syncLoggedUserCache({
          id: adm.id,
          name: adm.fullName,
          email: adm.email,
          role: adm.role,
          branchName: adm.branchName,
          avatarUrl: adm.avatarUrl || "",
        });
        setSuccessToast(`Masuk langsung ke akun ${adm.fullName}...`);
        window.location.href = "/dashboard";
        return;
      }

      setSuccessToast("Gagal beralih akun. Pastikan Anda login sebagai Super Admin aktif.");
    } catch (err) {
      console.error("Error switching account:", err);
      setSuccessToast("Terjadi kesalahan saat beralih ke akun cabang.");
    } finally {
      setImpersonatingId(null);
      setTimeout(() => setSuccessToast(null), 3500);
    }
  };

  return (
    <div className="p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-[1400px] mx-auto">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
            Pengaturan Cabang & Akun Admin
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
            Sentralisasi manajemen lokasi cabang bimbingan dan penerbitan hak akses admin cabang
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 sm:gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-[11px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 w-full lg:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("CABANG")}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "CABANG"
                ? "bg-emerald-600 text-white shadow-xs"
                : "hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Kelola Cabang ({branches.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ADMIN")}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "ADMIN"
                ? "bg-emerald-600 text-white shadow-xs"
                : "hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Akun Admin ({branchAdmins.length})</span>
          </button>
        </div>
      </div>

      {activeTab === "CABANG" ? (
        /* TAB 1: KELOLA CABANG */
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2.5">
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Daftar Seluruh Cabang Terdaftar
            </span>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
                title="Tarik data terbaru dari database PostgreSQL"
              >
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isSyncing ? "animate-spin text-emerald-600" : ""}`} />
                <span>{isSyncing ? "Menyinkronkan..." : "Sinkron DB"}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddBranch}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 shadow-xs shadow-emerald-500/20 text-white text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Buka Cabang Baru</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {branches.map((b) => {
              const studentCount = students.filter((s) => s.branch === b.name).length;
              const adminCount = branchAdmins.filter((a) => a.branchName === b.name).length;

              return (
                <div
                  key={b.id}
                  className="bg-white dark:bg-[#0f1a36] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 dark:border-[#1d2d5a] shadow-xs space-y-4 hover:border-emerald-300 dark:hover:border-emerald-800 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#1d2d5a]">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-extrabold text-sm sm:text-base shadow-xs shrink-0">
                          {b.code}
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg truncate">
                            Cabang {b.name}
                          </h2>
                          <p className="text-[11px] sm:text-xs text-slate-400">Kode Cabang: #{b.code}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          {b.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenEditBranch(b)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="Edit Cabang"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBranch(b)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-[#132042] cursor-pointer"
                          title="Hapus Cabang"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3.5 sm:p-4 rounded-2xl border border-slate-100 dark:border-[#1d2d5a]/60 mt-3 sm:mt-4">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">{b.address}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>Kontak: {b.phone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Admin Penanggung Jawab: <strong>{adminCount} Akun Terhubung</strong>
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-200/60 dark:border-[#1d2d5a]/60 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold text-slate-500">Program:</span>
                        {(Array.isArray((b as any).programs) ? (b as any).programs : ["MATEMATIKA"]).map((prog: string) => (
                          <span
                            key={prog}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              prog === "MEMBACA"
                                ? "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300"
                                : "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            {prog === "MEMBACA" ? "📖 Les Membaca" : "🔢 Les Matematika"}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-1">
                    <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-[#1d2d5a]/60 text-center">
                      <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                        {studentCount || b.activeStudents}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        Siswa Terdaftar
                      </div>
                    </div>

                    <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-[#1d2d5a]/60 text-center">
                      <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                        {adminCount}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        Admin Cabang Aktif
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* TAB 2: KELOLA AKUN ADMIN CABANG */
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2.5">
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Daftar Akun Petugas & Admin Cabang
            </span>

            <button
              type="button"
              onClick={handleOpenAddAdmin}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 shadow-xs shadow-emerald-500/20 text-white text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>+ Tambah Akun Admin Cabang</span>
            </button>
          </div>

          {/* Mobile Card View (< md) */}
          <div className="md:hidden space-y-3">
            {branchAdmins.map((adm) => {
              const isSelfAccount = adm.email.toLowerCase() === currentUser.email.toLowerCase();
              return (
                <div
                  key={adm.id}
                  className="bg-white dark:bg-[#0f1a36] rounded-2xl border border-slate-200/80 dark:border-[#1d2d5a] p-3.5 shadow-xs space-y-3"
                >
                  {/* Card Top: Avatar + Name + Status */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-extrabold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-[#1d2d5a] relative">
                        {adm.avatarUrl ? (
                          <img
                            src={adm.avatarUrl}
                            alt={adm.fullName}
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                            className="w-full h-full object-cover absolute inset-0"
                          />
                        ) : null}
                        <span>{adm.fullName ? adm.fullName.charAt(0).toUpperCase() : "A"}</span>
                      </div>

                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900 dark:text-white text-sm leading-snug truncate">
                          {adm.fullName}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          {adm.role === "Super Admin" ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-1.5 py-0.5 rounded-md">
                              👑 Super Admin
                            </span>
                          ) : (
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                              {adm.role}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              adm.branchName === "Semua Cabang (Pusat)"
                                ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200"
                                : "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300"
                            }`}
                          >
                            {adm.branchName === "Semua Cabang (Pusat)"
                              ? "🏛️ Pusat"
                              : `Cabang ${adm.branchName}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateBranchAdmin(adm.id, {
                          status: adm.status === "Aktif" ? "Nonaktif" : "Aktif",
                        })
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer shrink-0 ${
                        adm.status === "Aktif"
                          ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {adm.status}
                    </button>
                  </div>

                  {/* Contact & Details */}
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-100 dark:border-[#1d2d5a] space-y-1.5 text-[11px]">
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate font-medium">{adm.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono">{adm.phone}</span>
                    </div>

                    {(adm.gender || adm.lastEducation) && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {adm.gender && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                            {adm.gender === "Perempuan" ? "👩 P" : "👨 L"}
                          </span>
                        )}
                        {adm.lastEducation && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800 text-sky-700 dark:text-sky-300 font-medium">
                            🎓 {adm.lastEducation}
                          </span>
                        )}
                      </div>
                    )}

                    {adm.ttl && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        🎂 {adm.ttl}
                      </div>
                    )}
                    {adm.address && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                        📍 {adm.address}
                      </div>
                    )}
                  </div>

                  {/* Mobile Actions Footer */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditAdmin(adm)}
                        className="p-2 rounded-lg bg-slate-100 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a] text-slate-500 hover:text-indigo-600 cursor-pointer"
                        title="Edit Admin"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPasswordModalAdmin(adm);
                          setNewPasswordInput("");
                          setPasswordAlert(null);
                        }}
                        className="p-2 rounded-lg bg-slate-100 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a] text-slate-500 hover:text-amber-600 cursor-pointer"
                        title="Ubah Password Akun"
                      >
                        <Key className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Hapus akun admin ${adm.fullName}?`)) {
                            deleteBranchAdmin(adm.id);
                          }
                        }}
                        className="p-2 rounded-lg bg-slate-100 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1d2d5a] text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="Hapus Akun"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSwitchAccount(adm)}
                      disabled={impersonatingId !== null || isSelfAccount}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-colors border ${
                        isSelfAccount
                          ? "bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed"
                          : "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                      }`}
                    >
                      {impersonatingId === adm.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      )}
                      <span>{isSelfAccount ? "Sedang Aktif" : "Masuk Akun"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Admin Accounts Table (>= md) */}
          <div className="hidden md:block bg-white dark:bg-[#0f1a36] rounded-2xl border border-slate-200/80 dark:border-[#1d2d5a] shadow-xs divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-[#0b1329] font-bold text-xs text-slate-500 uppercase tracking-wider grid grid-cols-12 gap-3">
              <div className="col-span-4">Nama Petugas Admin</div>
              <div className="col-span-3">Email & WhatsApp</div>
              <div className="col-span-2">Penugasan Cabang</div>
              <div className="col-span-1">Status</div>
              <div className="col-span-2 text-right">Aksi</div>
            </div>

            {branchAdmins.map((adm) => (
              <div
                key={adm.id}
                className="p-4 grid grid-cols-12 gap-3 items-center text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                {/* Name */}
                <div className="col-span-4 flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-extrabold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-[#1d2d5a] relative">
                    {adm.avatarUrl ? (
                      <img
                        src={adm.avatarUrl}
                        alt={adm.fullName}
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                        className="w-full h-full object-cover absolute inset-0"
                      />
                    ) : null}
                    <span>
                      {adm.fullName ? adm.fullName.charAt(0).toUpperCase() : "A"}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-900 dark:text-white text-sm truncate">{adm.fullName}</div>
                    {adm.role === "Super Admin" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-1.5 py-0.2 rounded-md">
                        👑 Super Admin
                      </span>
                    ) : (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">{adm.role}</div>
                    )}
                    <div className="flex flex-wrap items-center gap-1 mt-0.5">
                      {adm.gender && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                          {adm.gender === "Perempuan" ? "👩 P" : "👨 L"}
                        </span>
                      )}
                      {adm.lastEducation && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-medium">
                          🎓 {adm.lastEducation}
                        </span>
                      )}
                    </div>
                    {adm.ttl && (
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        🎂 {adm.ttl}
                      </div>
                    )}
                    {adm.address && (
                      <div className="text-[10px] text-slate-400 truncate max-w-[220px]" title={adm.address}>
                        📍 {adm.address}
                      </div>
                    )}
                  </div>
                </div>

                {/* Contact */}
                <div className="col-span-3 space-y-0.5 min-w-0">
                  <div className="text-slate-700 dark:text-slate-200 flex items-center gap-1 min-w-0">
                    <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{adm.email}</span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{adm.phone}</span>
                  </div>
                </div>

                {/* Cabang */}
                <div className="col-span-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold inline-block ${
                      adm.branchName === "Semua Cabang (Pusat)"
                        ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200"
                        : "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300"
                    }`}
                  >
                    {adm.branchName === "Semua Cabang (Pusat)"
                      ? "🏛️ Semua Cabang (Pusat)"
                      : `Cabang ${adm.branchName}`}
                  </span>
                </div>

                {/* Status */}
                <div className="col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateBranchAdmin(adm.id, {
                        status: adm.status === "Aktif" ? "Nonaktif" : "Aktif",
                      })
                    }
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      adm.status === "Aktif"
                        ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {adm.status}
                  </button>
                </div>

                {/* Actions */}
                <div className="col-span-2 flex items-center justify-end gap-1 text-slate-400">
                  <button
                    type="button"
                    onClick={() => handleOpenEditAdmin(adm)}
                    className="p-1.5 rounded-lg hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Edit Admin"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordModalAdmin(adm);
                      setNewPasswordInput("");
                      setPasswordAlert(null);
                    }}
                    className="p-1.5 rounded-lg hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-slate-400 hover:text-amber-600 cursor-pointer transition-colors"
                    title="Ubah Password Akun"
                  >
                    <Key className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Hapus akun admin ${adm.fullName}?`)) {
                        deleteBranchAdmin(adm.id);
                      }
                    }}
                    className="p-1.5 rounded-lg hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-[#132042] cursor-pointer"
                    title="Hapus Akun"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchAccount(adm)}
                    disabled={impersonatingId !== null}
                    className={`p-1.5 rounded-lg transition-colors ${
                      adm.email.toLowerCase() === currentUser.email.toLowerCase()
                        ? "text-slate-300 dark:text-slate-600 cursor-not-allowed"
                        : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                    }`}
                    title={
                      adm.email.toLowerCase() === currentUser.email.toLowerCase()
                        ? "Akun sedang aktif"
                        : `Masuk langsung ke akun ${adm.fullName}`
                    }
                    aria-label={`Masuk langsung ke akun ${adm.fullName}`}
                  >
                    {impersonatingId === adm.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                    ) : (
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Add / Edit Branch */}
      {(isAddBranchOpen || editingBranch) && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0f1a36] rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-[#1d2d5a]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1d2d5a]">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                {editingBranch ? `Edit Cabang ${editingBranch.name}` : "Buka Cabang Baru"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddBranchOpen(false);
                  setEditingBranch(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitBranch} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Nama Cabang</label>
                  <input
                    type="text"
                    required
                    value={branchForm.name}
                    onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                    placeholder="Contoh: Sarolangun"
                    className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-medium placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Kode Cabang (3 Huruf)</label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={branchForm.code}
                    onChange={(e) =>
                      setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })
                    }
                    placeholder="Contoh: SRL"
                    className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-bold uppercase focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Alamat Kantor Cabang</label>
                <textarea
                  rows={2}
                  required
                  value={branchForm.address}
                  onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                  placeholder="Alamat jalan, kelurahan, kecamatan..."
                  className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Nomor Telepon / WA</label>
                  <input
                    type="text"
                    required
                    value={branchForm.phone}
                    onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
                    placeholder="0812-..."
                    className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Status Operasional</label>
                  <CustomSelect
                    value={branchForm.status}
                    onChange={(val) =>
                      setBranchForm({
                        ...branchForm,
                        status: val as "ACTIVE" | "INACTIVE",
                      })
                    }
                    className="w-full"
                    size="md"
                    options={[
                      { value: "ACTIVE", label: "Aktif (Beroperasi)" },
                      { value: "INACTIVE", label: "Nonaktif (Tutup/Non-Aktif)" },
                    ]}
                  />
                </div>
              </div>

              {/* Program Toggle */}
              <div>
                <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-2">Program Les yang Tersedia</label>
                <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                  {[
                    { key: "MATEMATIKA", label: "Les Matematika", emoji: "🔢" },
                    { key: "MEMBACA", label: "Les Membaca", emoji: "📖" },
                  ].map((prog) => {
                    const isChecked = branchForm.programs.includes(prog.key);
                    return (
                      <button
                        key={prog.key}
                        type="button"
                        onClick={() => {
                          const current = branchForm.programs;
                          if (isChecked && current.length === 1) return;
                          setBranchForm({
                            ...branchForm,
                            programs: isChecked
                              ? current.filter((p) => p !== prog.key)
                              : [...current, prog.key],
                          });
                        }}
                        className={`flex-1 flex items-center gap-2 p-3 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                          isChecked
                            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300"
                            : "border-slate-200 dark:border-[#1d2d5a] text-slate-500 dark:text-slate-400 hover:border-emerald-300"
                        }`}
                      >
                        <span className="text-lg">{prog.emoji}</span>
                        <span>{prog.label}</span>
                        {isChecked && <span className="ml-auto text-emerald-500">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddBranchOpen(false);
                    setEditingBranch(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBranch}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold hover:bg-emerald-700 cursor-pointer transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {isSubmittingBranch && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  {editingBranch ? "Simpan Perubahan" : "Buat Cabang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Branch Admin Account */}
      {(isAddAdminOpen || editingAdmin) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0f1a36] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-[#1d2d5a] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1d2d5a]">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                {editingAdmin ? "Edit Akun Admin / Guru" : "Terbitkan Akun Admin / Guru Baru"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddAdminOpen(false);
                  setEditingAdmin(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitAdmin} className="space-y-3.5 text-xs">
              {/* Alert Info Akses Login Terintegrasi */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex items-start gap-3">
                <span className="text-base leading-none">🔐</span>
                <div className="space-y-0.5">
                  <span className="font-bold text-emerald-900 dark:text-emerald-200 text-xs block">
                    Akses Login Terintegrasi:
                  </span>
                  <p className="text-[11px] text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed">
                    Akun yang Anda daftarkan di sini dapat masuk ke aplikasi menggunakan <strong className="font-bold text-emerald-950 dark:text-emerald-100">Email & Password</strong> ATAU menggunakan <strong className="font-bold text-emerald-950 dark:text-emerald-100">Akun Google</strong> (jika Anda mendaftarkan alamat Gmail). Akun yang belum terdaftar di sini tidak akan diizinkan login.
                  </p>
                </div>
              </div>

              {/* Avatar Upload / Gallery Picker */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-[#1d2d5a]">
                <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-2 text-xs">
                  Foto Profil Akun (Pilih dari Galeri)
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 flex items-center justify-center shrink-0 shadow-2xs">
                    {adminForm.avatarUrl ? (
                      <img
                        src={adminForm.avatarUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-black flex items-center justify-center text-sm">
                        {adminForm.fullName
                          ? adminForm.fullName.charAt(0).toUpperCase()
                          : "A"}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 shadow-2xs transition-all">
                        <span>🖼️ Unggah Foto Galeri</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFileToDataUrl(file, {
                                  maxWidth: 360,
                                  maxHeight: 360,
                                  mimeType: "image/jpeg",
                                  quality: 0.82,
                                  maxBytes: 90 * 1024,
                                });
                                setAdminForm((prev) => ({
                                  ...prev,
                                  avatarUrl: compressed,
                                }));
                              } catch {
                                setSuccessToast("Gagal memproses foto profil.");
                              }
                            }
                          }}
                        />
                      </label>

                      {adminForm.avatarUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setAdminForm((prev) => ({ ...prev, avatarUrl: "" }))
                          }
                          className="text-[10px] text-emerald-600 font-bold hover:underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight">
                      Dapat memilih foto dari galeri HP atau komputer (JPG, PNG, WebP).
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Nama Lengkap Admin / Guru</label>
                <input
                  type="text"
                  required
                  value={adminForm.fullName}
                  onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                  placeholder="Contoh: Siti Aisyah, S.Pd"
                  className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-medium placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Email Akun</label>
                  <input
                    type="email"
                    required
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                    placeholder="nama@gmail.com"
                    className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-medium placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Gunakan Gmail agar bisa login Google
                  </span>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Kata Sandi (Password)</label>
                  <input
                    type="text"
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                    placeholder={editingAdmin ? "Kosongkan jika tidak diubah" : "password123"}
                    className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    {editingAdmin ? "Biarkan kosong jika kata sandi tidak ingin diubah" : "Untuk opsi login manual"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Penugasan Cabang</label>
                  <CustomSelect
                    value={adminForm.branchName}
                    onChange={(val) =>
                      setAdminForm({ ...adminForm, branchName: val as any })
                    }
                    className="w-full"
                    size="md"
                    options={[
                      { value: "Semua Cabang (Pusat)", label: "Semua Cabang (Pusat)" },
                      ...branches.map((b) => ({
                        value: b.name,
                        label: `Cabang: ${b.name}`,
                      })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Peran / Jabatan</label>
                  <CustomSelect
                    value={adminForm.role}
                    onChange={(val) => setAdminForm({ ...adminForm, role: val as any })}
                    className="w-full"
                    size="md"
                    options={[
                      { value: "Super Admin", label: "Super Admin" },
                      { value: "Admin Cabang", label: "Admin Cabang" },
                      { value: "Asisten Cabang", label: "Asisten Cabang" },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Nomor Telepon / WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={adminForm.phone}
                    onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                    placeholder="0812-..."
                    className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">Status Akun</label>
                  <CustomSelect
                    value={adminForm.status}
                    onChange={(val) =>
                      setAdminForm({ ...adminForm, status: val as "Aktif" | "Nonaktif" })
                    }
                    className="w-full"
                    size="md"
                    options={[
                      { value: "Aktif", label: "🟢 Aktif (Dapat Login)" },
                      { value: "Nonaktif", label: "🔴 Nonaktif (Akses Dikunci)" },
                    ]}
                  />
                </div>
              </div>

              {/* BARIS OPSIONAL: TTL & JENIS KELAMIN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">
                    TTL (Tempat, Tgl Lahir) <span className="text-slate-400 font-normal text-[11px]">(Opsional)</span>
                  </label>
                  <input
                    type="text"
                    value={adminForm.ttl}
                    onChange={(e) => setAdminForm({ ...adminForm, ttl: e.target.value })}
                    placeholder="Contoh: Jambi, 15 Januari 1995"
                    className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-medium placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">
                    Jenis Kelamin <span className="text-slate-400 font-normal text-[11px]">(Opsional)</span>
                  </label>
                  <CustomSelect
                    value={adminForm.gender}
                    onChange={(val) => setAdminForm({ ...adminForm, gender: val })}
                    className="w-full"
                    size="md"
                    options={[
                      { value: "", label: "-- Pilih Jenis Kelamin --" },
                      { value: "Perempuan", label: "Perempuan (P)" },
                      { value: "Laki-laki", label: "Laki-laki (L)" },
                    ]}
                  />
                </div>
              </div>

              {/* BARIS OPSIONAL: PENDIDIKAN TERAKHIR */}
              <div>
                <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">
                  Pendidikan Terakhir <span className="text-slate-400 font-normal text-[11px]">(Opsional)</span>
                </label>
                <input
                  type="text"
                  value={adminForm.lastEducation}
                  onChange={(e) => setAdminForm({ ...adminForm, lastEducation: e.target.value })}
                  placeholder="Contoh: S1 Pendidikan Matematika / SMA"
                  className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-medium placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* BARIS OPSIONAL: ALAMAT DOMISILI */}
              <div>
                <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">
                  Alamat Domisili <span className="text-slate-400 font-normal text-[11px]">(Opsional)</span>
                </label>
                <textarea
                  rows={2}
                  value={adminForm.address}
                  onChange={(e) => setAdminForm({ ...adminForm, address: e.target.value })}
                  placeholder="Alamat jalan, kelurahan, kecamatan, kab/kota domisili saat ini..."
                  className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddAdminOpen(false);
                    setEditingAdmin(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 shadow-xs shadow-emerald-500/20 text-white font-extrabold cursor-pointer transition-colors"
                >
                  {isSubmittingAdmin ? "Menyimpan..." : (editingAdmin ? "Simpan Akun" : "Terbitkan Akun")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Floating Success Toast */}
      {successToast && (
        <div className="fixed bottom-24 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Modal Ubah Password Akun */}
      {passwordModalAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0f1a36] rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-[#1d2d5a]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#1d2d5a]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                    Ubah Kata Sandi
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {passwordModalAdmin.fullName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPasswordModalAdmin(null);
                  setPasswordAlert(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {passwordAlert && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  passwordAlert.type === "success"
                    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                }`}
              >
                {passwordAlert.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                )}
                <span>{passwordAlert.message}</span>
              </div>
            )}

            <form onSubmit={handleSaveNewPassword} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-200 font-extrabold mb-1">
                  Kata Sandi Baru
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="Masukkan kata sandi baru..."
                  className="w-full p-2.5 bg-white dark:bg-[#0b1329] border border-slate-300 dark:border-[#1d2d5a] text-slate-900 dark:text-white rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Password akan dienkripsi dan langsung disimpan ke database server.
                </span>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModalAdmin(null);
                    setPasswordAlert(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingPassword || !newPasswordInput.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 shadow-xs text-white font-extrabold cursor-pointer transition-colors disabled:opacity-50"
                >
                  {isSavingPassword ? "Menyimpan..." : "Simpan Kata Sandi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
