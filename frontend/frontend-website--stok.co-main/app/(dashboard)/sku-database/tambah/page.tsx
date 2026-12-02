
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import {
  Laptop,
  Package,
  Boxes,
  CheckCircle2,
  Zap,
  Network,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import ProfilManager from "@/components/profile/ProfilManager";
import { apiFetch } from "@/lib/api";

// ==========================================
// TYPES
// ==========================================

type CategoryItem = {
  id: number;
  name: string;
  description?: string | null;
  item_count?: number;
};

type CategoryAPIResponse = {
  success: boolean;
  message?: string;
  data?: CategoryItem[];
};

type ProductResponse = {
  id: number;
  sku?: string;
  name: string;
  category?: string;
  category_name?: string;
  category_id?: number | null;
  stock: number;
  location?: string;
};

type APIResponse = {
  success: boolean;
  message?: string;
  data?: ProductResponse;
};

type SKUPreview = {
  id: number;
  sku: string;
  name: string;
  category: string;
  stock: number;
  location: string;
};

// ==========================================
// CATEGORY ICON
// Tidak ada daftar kategori dummy.
// Ikon hanya menyesuaikan nama dari database.
// ==========================================

function getCategoryIcon(name: string): LucideIcon {
  const normalized = name.toLowerCase();

  if (normalized.includes("elektronik")) {
    return Laptop;
  }

  if (normalized.includes("jaringan")) {
    return Network;
  }

  if (normalized.includes("aksesori")) {
    return Package;
  }

  if (normalized.includes("listrik")) {
    return Zap;
  }

  return Boxes;
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function TambahSKUPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [categoryId, setCategoryId] = useState("");

  const [isLoadingCategories, setIsLoadingCategories] =
    useState(true);

  const [categoryError, setCategoryError] = useState("");

  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const [savedSKU, setSavedSKU] =
    useState<SKUPreview | null>(null);

  // ========================================
  // GET CATEGORIES FROM DATABASE
  // ========================================

  useEffect(() => {
    let isMounted = true;

    async function fetchCategories() {
      try {
        setIsLoadingCategories(true);
        setCategoryError("");

        const response = await apiFetch("categories", {
          method: "GET",
        });

        const result: CategoryAPIResponse =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Gagal mengambil data kategori."
          );
        }

        if (!Array.isArray(result.data)) {
          throw new Error(
            "Format data kategori dari server tidak valid."
          );
        }

        if (isMounted) {
          // Menggunakan kategori asli dari database.
          // Tidak menggunakan kategori hardcode.
          setCategories(result.data);
        }
      } catch (error) {
        console.error("Gagal mengambil kategori:", error);

        if (isMounted) {
          setCategoryError(
            error instanceof Error
              ? error.message
              : "Gagal memuat kategori."
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingCategories(false);
        }
      }
    }

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  // ========================================
  // SELECTED CATEGORY
  // ========================================

  const selectedCategory = categories.find(
    (item) => String(item.id) === categoryId
  );

  // ========================================
  // CREATE SKU
  // ========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isPending) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    const nama = String(
      formData.get("nama") ?? ""
    ).trim();

    const rawStok = String(
      formData.get("stok") ?? ""
    );

    const lokasi = String(
      formData.get("lokasi") ?? ""
    ).trim();

    const deskripsi = String(
      formData.get("deskripsi") ?? ""
    ).trim();

    const stok = Number(rawStok);

    if (
      !nama ||
      !categoryId ||
      !rawStok ||
      !lokasi
    ) {
      setSuccess(false);
      setMessage(
        "Lengkapi semua data wajib terlebih dahulu."
      );
      return;
    }

    if (!selectedCategory) {
      setSuccess(false);
      setMessage(
        "Kategori tidak valid. Silakan pilih kategori kembali."
      );
      return;
    }

    if (
      !Number.isInteger(stok) ||
      stok < 0
    ) {
      setSuccess(false);
      setMessage(
        "Stok harus berupa bilangan bulat dan tidak boleh negatif."
      );
      return;
    }

    setIsPending(true);
    setMessage("");
    setSavedSKU(null);

    try {
      const response = await apiFetch("products", {
        method: "POST",
        body: JSON.stringify({
          name: nama,

          // ID kategori asli dari database.
          category_id: selectedCategory.id,

          // Nama kategori asli dari database.
          category: selectedCategory.name,

          stock: stok,
          location: lokasi,
          description: deskripsi,
          unit: "pcs",
          price: 0,
        }),
      });

      const result: APIResponse = await response.json();

      if (
        !response.ok ||
        !result.success ||
        !result.data
      ) {
        throw new Error(
          result.message || "Gagal menyimpan SKU."
        );
      }

      const product = result.data;

      setSavedSKU({
        id: Number(product.id),
        sku: product.sku ?? `SKU-${product.id}`,
        name: product.name ?? nama,
        category:
          product.category_name ??
          product.category ??
          selectedCategory.name,
        stock: Number(product.stock ?? stok),
        location: product.location ?? lokasi,
      });

      setSuccess(true);
      setMessage("SKU berhasil ditambahkan.");

      form.reset();
      setCategoryId("");
    } catch (error) {
      console.error("Gagal menyimpan SKU:", error);

      setSuccess(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan SKU."
      );
    } finally {
      setIsPending(false);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="sku-page">
      <main className="sku-main">
        <header className="sku-topbar">
          <div>
            <p>Dashboard / SKU Database / Tambah SKU</p>
            <h1>Tambah SKU</h1>
          </div>

          <ProfilManager />
        </header>

        <section className="sku-content">
          <div className="sku-page-heading">
            <div>
              <h2>Tambah SKU</h2>
              <p>
                Tambahkan data barang baru ke sistem.
              </p>
            </div>
          </div>

          <div className="sku-form-layout">
            <form
              className="sku-form-card"
              onSubmit={handleSubmit}
            >
              {/* NAMA BARANG */}
              <div className="sku-form-group">
                <label htmlFor="sku-nama">
                  Nama Barang
                </label>

                <input
                  id="sku-nama"
                  name="nama"
                  placeholder="Masukkan nama barang"
                  maxLength={100}
                  required
                  disabled={isPending}
                />
              </div>

              {/* KATEGORI DARI DATABASE */}
              <div className="sku-form-group">
                <label htmlFor="sku-kategori">
                  Kategori
                </label>

                <select
                  id="sku-kategori"
                  name="kategori"
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setMessage("");
                  }}
                  required
                  disabled={
                    isPending ||
                    isLoadingCategories ||
                    categories.length === 0
                  }
                >
                  <option value="">
                    {isLoadingCategories
                      ? "Memuat kategori..."
                      : categories.length === 0
                        ? "Kategori belum tersedia"
                        : "Pilih kategori"}
                  </option>

                  {categories.map((item) => (
                    <option
                      key={item.id}
                      value={String(item.id)}
                    >
                      {item.name}
                    </option>
                  ))}
                </select>

                {categoryError && (
                  <p
                    role="alert"
                    className="text-red-600 mt-2"
                  >
                    {categoryError}
                  </p>
                )}
              </div>

              {/* STOK */}
              <div className="sku-form-group">
                <label htmlFor="sku-stok">
                  Jumlah Stok
                </label>

                <input
                  id="sku-stok"
                  name="stok"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Masukkan jumlah stok"
                  required
                  disabled={isPending}
                />
              </div>

              {/* LOKASI */}
              <div className="sku-form-group">
                <label htmlFor="sku-lokasi">
                  Rak / Lokasi
                </label>

                <input
                  id="sku-lokasi"
                  name="lokasi"
                  placeholder="Contoh: A1"
                  maxLength={100}
                  required
                  disabled={isPending}
                />
              </div>

              {/* DESKRIPSI */}
              <div className="sku-form-group">
                <label htmlFor="sku-deskripsi">
                  Deskripsi (Opsional)
                </label>

                <textarea
                  id="sku-deskripsi"
                  name="deskripsi"
                  rows={3}
                  maxLength={500}
                  placeholder="Tambahkan deskripsi barang..."
                  disabled={isPending}
                />
              </div>

              {/* MESSAGE */}
              {message && (
                <p
                  role="status"
                  className={
                    success
                      ? "text-green-600"
                      : "text-red-600"
                  }
                >
                  {message}
                </p>
              )}

              {/* SUCCESS PREVIEW */}
              {savedSKU && (
                <div
                  className="sku-optimistic-preview"
                  aria-live="polite"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      size={20}
                      className="text-green-600"
                    />

                    <strong>
                      SKU berhasil disimpan
                    </strong>
                  </div>

                  <p>
                    <strong>Nama:</strong>{" "}
                    {savedSKU.name}
                  </p>

                  <p>
                    <strong>Kategori:</strong>{" "}
                    {savedSKU.category}
                  </p>

                  <p>
                    <strong>Stok:</strong>{" "}
                    {savedSKU.stock}
                  </p>

                  <p>
                    <strong>Lokasi:</strong>{" "}
                    {savedSKU.location}
                  </p>

                  <p>
                    <strong>Kode SKU:</strong>{" "}
                    {savedSKU.sku}
                  </p>
                </div>
              )}

              {/* ACTIONS */}
              <div className="sku-form-actions">
                <Link
                  href="/sku-database"
                  className="sku-cancel-button"
                >
                  Batal
                </Link>

                <button
                  type="submit"
                  className="sku-save-button"
                  disabled={
                    isPending ||
                    isLoadingCategories ||
                    categories.length === 0
                  }
                >
                  {isPending
                    ? "Menyimpan..."
                    : "Simpan"}
                </button>
              </div>
            </form>

            {/* CATEGORY LIST FROM DATABASE */}
            <aside className="sku-category-card">
              <h3>Kategori Barang</h3>

              {isLoadingCategories && (
                <p>Memuat kategori...</p>
              )}

              {!isLoadingCategories &&
                categoryError && (
                  <p className="text-red-600">
                    {categoryError}
                  </p>
                )}

              {!isLoadingCategories &&
                !categoryError &&
                categories.length === 0 && (
                  <p>
                    Belum ada kategori. Silakan tambahkan
                    kategori terlebih dahulu.
                  </p>
                )}

              {!isLoadingCategories &&
                !categoryError &&
                categories.map((item) => {
                  const Icon = getCategoryIcon(item.name);

                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        setCategoryId(String(item.id));
                        setMessage("");
                      }}
                      disabled={isPending}
                      className={`sku-category-item ${
                        categoryId === String(item.id)
                          ? "selected"
                          : ""
                      }`}
                    >
                      <span className="sku-category-icon">
                        <Icon size={17} />
                      </span>

                      <span>{item.name}</span>
                    </button>
                  );
                })}
            </aside>
          </div>
        </section>
      </main>
    </div>
  );
}
