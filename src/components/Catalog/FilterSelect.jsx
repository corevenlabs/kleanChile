"use client";

import { useEffect, useId, useRef, useState } from "react";

const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Pausa tras la cual lo tecleado empieza una búsqueda nueva. */
const TYPEAHEAD_MS = 600;

/**
 * El desplegable de la barra de filtros.
 *
 * No es un `<select>` porque la lista que abre un `<select>` la dibuja el
 * sistema operativo —azul y cuadrada en Windows— y no admite estilos. A cambio
 * hay que reponer a mano lo que aquel traía: es el patrón «select-only
 * combobox» de ARIA. El foco no sale del botón; la opción activa se anuncia con
 * `aria-activedescendant`, y funcionan flechas, Inicio/Fin, Enter, Escape, Tab
 * y escribir las primeras letras.
 */
export default function FilterSelect({ label, value, options, onChange, align = "left" }) {
  const id = useId();
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selected = options[selectedIndex];

  const show = () => { setActive(selectedIndex); setOpen(true); };
  const choose = (index) => { onChange(options[index].value); setOpen(false); };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Se mueve el scroll de la lista y no `scrollIntoView`, que arrastraría la página.
  useEffect(() => {
    const list = listRef.current;
    const option = open ? list?.children[active] : null;
    if (!option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top - 6;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 6;
  }, [open, active]);

  const onKeyDown = (event) => {
    const { key } = event;
    const last = options.length - 1;

    if (key === "Tab") { setOpen(false); return; }
    if (key === "Escape") { if (open) { event.preventDefault(); setOpen(false); } return; }

    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(key)) {
      event.preventDefault();
      if (!open) show();
      else if (key === "Enter" || key === " ") choose(active);
      else if (key === "ArrowDown") setActive(Math.min(active + 1, last));
      else if (key === "ArrowUp") setActive(Math.max(active - 1, 0));
      else setActive(key === "Home" ? 0 : last);
      return;
    }

    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      const text = (now - typed.current.at < TYPEAHEAD_MS ? typed.current.text : "") + normalize(key);
      typed.current = { text, at: now };
      const match = options.findIndex((option) => normalize(option.label).startsWith(text));
      if (match >= 0) { setActive(match); setOpen(true); }
    }
  };

  return (
    <div className={`filter-select filter-select--${align}`} ref={rootRef}>
      <span className="filter-select__label" id={`${id}-label`}>{label}</span>
      <button
        type="button"
        role="combobox"
        className="filter-select__button"
        aria-labelledby={`${id}-label`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className="filter-select__value">{selected.label}</span>
        <svg className="filter-select__arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* `preventDefault` al presionar: si no, el botón pierde el foco y la
          lista se cierra antes de que llegue el clic. */}
      <ul
        className="filter-select__list"
        id={`${id}-list`}
        role="listbox"
        aria-labelledby={`${id}-label`}
        ref={listRef}
        hidden={!open}
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          <li
            key={option.value}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === selectedIndex}
            className={`filter-select__option ${index === active ? "is-active" : ""}`}
            onPointerMove={(event) => { if (event.pointerType === "mouse" && index !== active) setActive(index); }}
            onClick={() => choose(index)}
          >
            <span>{option.label}</span>
            {option.count !== undefined && <span className="filter-select__count">{option.count}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
