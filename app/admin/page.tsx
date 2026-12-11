'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  COLOR_PALETTE,
  ProductCategory,
  ProductItem,
  getColorTheme,
  loadFeaturedIds,
  loadProducts,
  saveFeaturedIds,
  saveProducts,
} from '@/lib/mezquiteStore';

const ADMIN_USER = 'admin';
const ADMIN_PASS = 'mezquite2026';
const SESSION_KEY = 'mezquite_admin_auth_v1';

interface ProductFormState {
  id: number | null;
  name: string;
  tagline: string;
  weight: string;
  category: ProductCategory;
  price: string;
  description: string;
  imageUrl: string;
  accentColor: string;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  name: '',
  tagline: '',
  weight: '500 GR',
  category: 'Yogurt',
  price: '',
  description: '',
  imageUrl: '/hero/yogurt-main.png',
  accentColor: '',
};

export default function AdminPanelPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [featuredIds, setFeaturedIds] = useState<number[]>([]);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.sessionStorage.getItem(SESSION_KEY) === '1') {
        setAuthenticated(true);
      }
    }
    const initialProds = loadProducts();
    setProducts(initialProds);
    setFeaturedIds(loadFeaturedIds(initialProds));
  }, []);

  const usedColorsByOtherProducts = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => {
      if (form.id !== null && p.id === form.id) return;
      if (p.accentColor) {
        map.set(p.accentColor.toUpperCase(), p.name);
      }
    });
    return map;
  }, [products, form.id]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === ADMIN_USER && password === ADMIN_PASS) {
      window.sessionStorage.setItem(SESSION_KEY, '1');
      setAuthenticated(true);
      setLoginError('');
    } else {
      setLoginError('Usuario o contraseña incorrectos.');
    }
  };

  const handleLogout = () => {
    window.sessionStorage.removeItem(SESSION_KEY);
    setAuthenticated(false);
    setPassword('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const startEdit = (product: ProductItem) => {
    setForm({
      id: product.id,
      name: product.name,
      tagline: product.tagline,
      weight: product.weight,
      category: product.category,
      price: String(product.price),
      description: product.description,
      imageUrl: product.imageUrl,
      accentColor: product.accentColor,
    });
    setStatusMessage('');
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setStatusMessage('');
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const numericPrice = Number(form.price);
    if (!cleanName || Number.isNaN(numericPrice) || numericPrice <= 0) {
      setStatusMessage('Completa al menos el nombre y un precio válido mayor a 0.');
      return;
    }

    const chosenColor = form.accentColor.trim().toUpperCase();
    if (chosenColor && usedColorsByOtherProducts.has(chosenColor)) {
      setStatusMessage(
        `Ese color ya está asignado a "${usedColorsByOtherProducts.get(chosenColor)}". Elige otro color disponible.`
      );
      return;
    }

    const firstFreeColor =
      COLOR_PALETTE.find((c) => !usedColorsByOtherProducts.has(c.hex.toUpperCase()))?.hex ||
      '#EA580C';

    const finalColor = chosenColor || firstFreeColor;

    let updatedList: ProductItem[];
    let savedId: number;

    if (form.id !== null) {
      savedId = form.id;
      updatedList = products.map((p) =>
        p.id === form.id
          ? {
              id: p.id,
              name: cleanName,
              tagline: form.tagline.trim() || 'Artesanal',
              weight: form.weight.trim() || '500 GR',
              category: form.category,
              price: numericPrice,
              description: form.description.trim() || 'Elaboración artesanal de Corazón Mezquite.',
              imageUrl: form.imageUrl.trim() || '/hero/yogurt-main.png',
              accentColor: finalColor,
            }
          : p
      );
      setStatusMessage(`Producto "${cleanName}" actualizado.`);
    } else {
      const nextId =
        products.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
      savedId = nextId;
      const newProduct: ProductItem = {
        id: nextId,
        name: cleanName,
        tagline: form.tagline.trim() || 'Artesanal',
        weight: form.weight.trim() || '500 GR',
        category: form.category,
        price: numericPrice,
        description: form.description.trim() || 'Elaboración artesanal de Corazón Mezquite.',
        imageUrl: form.imageUrl.trim() || '/hero/yogurt-main.png',
        accentColor: finalColor,
      };
      updatedList = [...products, newProduct];
      setStatusMessage(`Producto "${cleanName}" agregado.`);
    }

    setProducts(updatedList);
    saveProducts(updatedList);

    if (featuredIds.length < 3 && !featuredIds.includes(savedId)) {
      const nextFeatured = [...featuredIds, savedId].slice(0, 3);
      setFeaturedIds(nextFeatured);
      saveFeaturedIds(nextFeatured);
    }

    setForm(EMPTY_FORM);
  };

  const handleDeleteProduct = (id: number) => {
    const updatedList = products.filter((p) => p.id !== id);
    setProducts(updatedList);
    saveProducts(updatedList);

    const remainingFeatured = featuredIds.filter((fid) => fid !== id);
    const filledFeatured =
      remainingFeatured.length >= 3
        ? remainingFeatured.slice(0, 3)
        : [
            ...remainingFeatured,
            ...updatedList
              .map((p) => p.id)
              .filter((pid) => !remainingFeatured.includes(pid)),
          ].slice(0, 3);

    setFeaturedIds(filledFeatured);
    saveFeaturedIds(filledFeatured);

    if (form.id === id) {
      setForm(EMPTY_FORM);
    }
    setStatusMessage('Producto eliminado.');
  };

  const toggleFeaturedProduct = (id: number) => {
    setFeaturedIds((prev) => {
      let next: number[];
      if (prev.includes(id)) {
        next = prev.filter((item) => item !== id);
      } else {
        if (prev.length >= 3) {
          setStatusMessage('Solo puedes seleccionar 3 productos destacados. Quita uno antes de elegir otro.');
          return prev;
        }
        next = [...prev, id];
      }
      saveFeaturedIds(next);
      setStatusMessage('Selección de productos destacados guardada.');
      return next;
    });
  };

  if (!authenticated) {
    return (
      <main className="min-h-screen bg-[#f6f7f9] text-[#14171F] flex items-center justify-center p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-white border border-black/10 p-7 shadow-sm space-y-5"
        >
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-widest text-black/50 font-semibold">
              Acceso Privado
            </p>
            <h1 className="text-2xl font-bold tracking-tight">Panel Administrativo</h1>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1">Usuario</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                placeholder="Usuario"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                placeholder="Contraseña"
              />
            </div>
          </div>

          {loginError && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-[#14171F] text-white py-2.5 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
          >
            Iniciar sesión
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f7f9] text-[#14171F] py-10 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white border border-black/10 rounded-2xl p-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-black/50 font-semibold">
              Corazón Mezquite
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Administración de Productos y Destacados
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold hover:bg-black/5 transition"
            >
              Ver tienda
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl bg-[#14171F] text-white px-4 py-2 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        {statusMessage && (
          <div className="rounded-xl bg-white border border-black/15 px-4 py-3 text-sm font-medium text-[#14171F]">
            {statusMessage}
          </div>
        )}

        <section className="bg-white border border-black/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">3 Productos Destacados del Carrusel</h2>
              <p className="text-xs text-black/60">
                Selecciona exactamente 3 productos para el showcase superior ({featuredIds.length}/3 seleccionados).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {products.map((item) => {
              const isFeatured = featuredIds.includes(item.id);
              const theme = getColorTheme(item.accentColor);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleFeaturedProduct(item.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer ${
                    isFeatured
                      ? 'border-[#14171F] bg-[#14171F]/5 ring-1 ring-[#14171F]'
                      : 'border-black/10 hover:border-black/30'
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-12 h-12 rounded-lg object-cover bg-black/5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{item.name}</p>
                    <p className="text-xs text-black/60 truncate">{item.tagline}</p>
                  </div>
                  <span
                    className="w-4 h-4 rounded-full shrink-0 border border-black/20"
                    style={{ backgroundColor: theme.hex }}
                  />
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 bg-white border border-black/10 rounded-2xl p-6 space-y-4 h-fit"
          >
            <h2 className="text-lg font-bold">
              {form.id !== null ? 'Editar producto' : 'Agregar nuevo producto'}
            </h2>

            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1">Nombre</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                required
                className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm outline-none focus:border-black"
                placeholder="Ej. Cajeta con Nuez"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-black/70 mb-1">
                  Colección / Etiqueta
                </label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm outline-none focus:border-black"
                  placeholder="Ej. Cocción lenta en cazo"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black/70 mb-1">
                  Presentación / Peso
                </label>
                <input
                  type="text"
                  value={form.weight}
                  onChange={(e) => setForm((p) => ({ ...p, weight: e.target.value }))}
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm outline-none focus:border-black"
                  placeholder="Ej. 500 GR o 1 L"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-black/70 mb-1">Categoría</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, category: e.target.value as ProductCategory }))
                  }
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm outline-none focus:border-black bg-white"
                >
                  <option value="Yogurt">Yogurt</option>
                  <option value="Cajeta">Cajeta</option>
                  <option value="Queso">Queso</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-black/70 mb-1">Precio ($)</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  required
                  className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm outline-none focus:border-black"
                  placeholder="95"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-black/70 mb-1">Descripción</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-sm outline-none focus:border-black"
                placeholder="Describe el sabor, textura y elaboración..."
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-black/70">
                Foto del producto (archivo o ruta)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="block w-full text-xs text-black/70 file:mr-3 file:rounded-lg file:border-0 file:bg-black/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold hover:file:bg-black/15"
              />
              <input
                type="text"
                value={form.imageUrl}
                onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-xs outline-none focus:border-black"
                placeholder="/hero/yogurt-main.png"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-black/70">
                Color del producto (sin repetir)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_PALETTE.map((color) => {
                  const owner = usedColorsByOtherProducts.get(color.hex.toUpperCase());
                  const isTaken = Boolean(owner);
                  const isSelected = form.accentColor.toUpperCase() === color.hex.toUpperCase();

                  return (
                    <button
                      key={color.hex}
                      type="button"
                      disabled={isTaken}
                      onClick={() => setForm((p) => ({ ...p, accentColor: color.hex }))}
                      title={isTaken ? `En uso por ${owner}` : color.name}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium text-left transition ${
                        isTaken
                          ? 'opacity-40 cursor-not-allowed border-black/10 bg-black/5 line-through'
                          : isSelected
                          ? 'border-[#14171F] ring-2 ring-[#14171F] bg-black/5 cursor-pointer'
                          : 'border-black/15 hover:border-black/40 cursor-pointer'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-black/20"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="truncate">{color.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#14171F] text-white py-2.5 text-sm font-semibold hover:opacity-90 transition cursor-pointer"
              >
                {form.id !== null ? 'Guardar cambios' : 'Agregar producto'}
              </button>
              {form.id !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-black/15 px-4 py-2.5 text-sm font-semibold hover:bg-black/5 transition cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white border border-black/10 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold">Productos actuales ({products.length})</h2>
            <div className="space-y-3">
              {products.map((product) => {
                const isFeatured = featuredIds.includes(product.id);
                return (
                  <div
                    key={product.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 rounded-xl border border-black/10 p-3.5"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-14 h-14 rounded-xl object-cover bg-black/5 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm truncate">{product.name}</span>
                          {isFeatured && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-black/10 text-[#14171F]">
                              Destacado
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-black/60 truncate">
                          {product.tagline} · {product.category} · {product.weight} · ${product.price}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="w-4 h-4 rounded-full border border-black/20"
                        style={{ backgroundColor: product.accentColor }}
                      />
                      <button
                        type="button"
                        onClick={() => startEdit(product)}
                        className="rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-black/5 transition cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product.id)}
                        className="rounded-lg border border-red-200 text-red-600 px-3 py-1.5 text-xs font-semibold hover:bg-red-50 transition cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
