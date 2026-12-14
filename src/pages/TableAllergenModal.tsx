import type { CSSProperties } from "react";
import * as React from "react";
import { useShell } from "../shell/ShellContext";
import { getAllergenDisplayTitle } from "../i18n";
import { ALLERGEN_OPTIONS } from "../components/allergen-icons";

export function TableAllergenModal() {
  const shell = useShell();
  const { t, uiLanguage } = shell.nav;
  const { dishAllergenMap, publicExcludedAllergens, setDishAllergenMap } = shell.publicStore;
  const { orderItemsList } = shell.cart;
  const { setTableAllergenModalOpen, submitTableOrder } = shell.table;

  return (
    <div
      className="overlay modal-center"
      style={{ zIndex: 99999 } as React.CSSProperties}
      onClick={(e) => e.stopPropagation()}
    >
      <article className="info-modal admin-modal" style={{ maxWidth: 480, width: "92vw" } as React.CSSProperties}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={() => setTableAllergenModalOpen(false)}
          aria-label={t("close")}
        >
          <wa-icon name="xmark" variant="solid" aria-hidden="true"></wa-icon>
        </button>
        <h4>{t("allergenPerDishTitle")}</h4>
        <p className="muted" style={{ marginBottom: 12 } as React.CSSProperties}>{t("allergenPerDishSub")}</p>
        <div className="checkout-dish-allergens">
          {orderItemsList.map((item) => (
            <div key={item.id} className="dish-allergen-row">
              <span className="dish-allergen-row__name">{item.name}</span>
              <div className="dish-allergen-row__btns">
                {publicExcludedAllergens.map((code) => {
                  const al = ALLERGEN_OPTIONS.find((a) => a.id === code);
                  const selected = (dishAllergenMap[item.id] ?? []).includes(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      className={`dish-allergen-btn${selected ? " selected" : ""}`}
                      onClick={() =>
                        setDishAllergenMap((old) => {
                          const prev = old[item.id] ?? [];
                          const next = selected ? prev.filter((c) => c !== code) : [...prev, code];
                          return { ...old, [item.id]: next };
                        })
                      }
                    >
                      {al?.icon_url ? <img src={al.icon_url} alt="" /> : <span>{code}</span>}
                      <small>{getAllergenDisplayTitle(code, uiLanguage)}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <button
          className="cta big"
          style={{ marginTop: 20, width: "100%", display: "block" } as React.CSSProperties}
          onClick={() => { setTableAllergenModalOpen(false); submitTableOrder(); }}
        >
          {t("sendOrder")}
        </button>
      </article>
    </div>
  );
}
