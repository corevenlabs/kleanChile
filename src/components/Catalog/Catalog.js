"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Picture from "../media/Picture";
import QuickAddButton from "../cart/QuickAddButton";
import { formatPrice, isPriceOnRequest } from "../../domain/shared/pricing";
import { useScrollReveal } from "../../hooks/useScrollReveal";

function ProductReveal({ children, index }) {
  const ref = useScrollReveal({
    threshold: 0.1,
    rootMargin: "40px 0px -36px 0px",
  });

  return (
    <div
      ref={ref}
      className="product-reveal scroll-section scroll-section--fade-up"
      style={{ "--delay": `${(index % 4) * 55}ms` }}
    >
      {children}
    </div>
  );
}

/**
 * The filter bar and the grid. Rendered inside `View/Category`, which owns the
 * page wrapper, the heading and the case where there is nothing to show.
 *
 * The type filter is a dropdown, not a wall of pills: with seventeen types the
 * pills wrapped to four sticky rows and covered the products they filtered. Each
 * option keeps its count, which comes from the loaded products so it cannot
 * disagree with the grid — including on a page narrowed by a classification.
 */

/*
 * Los productos a consultar quedan al final, ordene por lo que ordene.
 *
 * Su precio guardado es cero, así que una comparación aritmética los pondría
 * primeros en "Menor precio" — la vitrina abriría con lo que parece lo más
 * barato de la tienda y no tiene precio. Tampoco son los más caros: no se sabe
 * cuánto cuestan, y lo que no se sabe va después de lo que sí.
 */
const byPrice = (direction) => (a, b) => {
  const askA = isPriceOnRequest(a.price);
  const askB = isPriceOnRequest(b.price);
  if (askA !== askB) return askA ? 1 : -1;
  return direction * (a.price - b.price);
};

const SORTS = {
  relevance: { label: "Destacados", compare: null },
  priceAsc: { label: "Menor precio", compare: byPrice(1) },
  priceDesc: { label: "Mayor precio", compare: byPrice(-1) },
};

// Estas composiciones vienen del proveedor a menos de 160 px y pierden fuerza
// al ampliarse. La corrección es de presentación; no altera logos ni portadas.
const LOW_CONTRAST_SKUS = new Set(["552296", "552313", "552328", "552315"]);

// Types arrive lowercase from the catalogue ("químico"); shown capitalised
// rather than forced lowercase in CSS, which was making them read as filler.
const titleCase = (value) => value.charAt(0).toUpperCase() + value.slice(1);

export default function Catalog({ products = [], linkProducts = false }) {
  const [selectedType, setSelectedType] = useState("todos");
  const [sort, setSort] = useState("relevance");

  const types = useMemo(() => {
    const counts = new Map();
    for (const product of products) {
      counts.set(product.type, (counts.get(product.type) ?? 0) + 1);
    }
    return [
      { value: "todos", label: "Todos", count: products.length },
      ...[...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([value, count]) => ({ value, label: titleCase(value), count })),
    ];
  }, [products]);

  const visible = useMemo(() => {
    const result =
      selectedType === "todos"
        ? [...products]
        : products.filter((product) => product.type === selectedType);

    const compare = SORTS[sort].compare;
    if (compare) result.sort(compare);
    return result;
  }, [products, selectedType, sort]);

  return (
    <>
      <div className="catalog__topbar">
        {/* "Todos 2 · Químico 2" is not a choice: with a single type the control
            would do nothing, so it is not drawn. */}
        {types.length > 2 && (
          <label className="catalog__select catalog__select--type">
            <span>Tipo</span>
            <select value={selectedType} onChange={(event) => setSelectedType(event.target.value)}>
              {types.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label} ({type.count})
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="catalog__select catalog__select--sort">
          <span>Ordenar</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            {Object.entries(SORTS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="catalog__grid">
        {visible.map((product, index) => {
          const content = (
            <>
              <div className="product-card__img">
                {/* 4 columnas a 1280px, 3 a 1000px, 2 en teléfono — así el
                    navegador baja la rendition del tamaño que va a mostrar y no
                    la más grande que exista. */}
                <Picture
                  src={product.image}
                  alt={product.name}
                  className={
                    LOW_CONTRAST_SKUS.has(product.skuCode)
                      ? "product-card__photo--enhanced"
                      : undefined
                  }
                  sizes="(max-width: 720px) 50vw, (max-width: 1000px) 33vw, 300px"
                />
                {!product.inStock && <span className="product-card__flag">Sin stock</span>}
              </div>
              <div className="product-card__info">
                <p className="product-card__type">{titleCase(product.type)}</p>
                <h3>{product.name}</h3>
                <div className="product-card__foot">
                  <span
                    className={`product-card__price ${isPriceOnRequest(product.price) ? "product-card__price--ask" : ""}`}
                  >
                    {formatPrice(product.price)}
                  </span>
                  {product.skuCode && <span className="k-sku">{product.skuCode}</span>}
                </div>
              </div>
            </>
          );

          // El botón va fuera del enlace: un <button> dentro de un <a> es HTML
          // inválido y tocarlo abriría la ficha.
          return (
            <ProductReveal key={product.id} index={index}>
              <article className={`product-card ${product.inStock ? "" : "product-card--out"}`}>
                {linkProducts ? (
                  <Link href={`/product/${String(product.id)}`} className="product-link">
                    {content}
                  </Link>
                ) : (
                  content
                )}
                <QuickAddButton
                  productId={product.id}
                  productName={product.name}
                  inStock={product.inStock}
                />
              </article>
            </ProductReveal>
          );
        })}
      </div>
    </>
  );
}
