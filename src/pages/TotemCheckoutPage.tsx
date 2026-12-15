import { useShell } from "../shell/ShellContext";
import { formatCurrency } from "../api";
import { formatDateDdMmYyyy } from "../lib/helpers";
import { getAllergenDisplayTitle } from "../i18n";
import { ALLERGEN_OPTIONS } from "../components/allergen-icons";

export function TotemCheckoutPage() {
  const shell = useShell();
  const { goToMenuPage, t, uiLanguage } = shell.nav;
  const { dishAllergenMap, menu, publicExcludedAllergens, setDishAllergenMap } = shell.publicStore;
  const { orderItemsList, orderTotalAmount } = shell.cart;
  const { handlePickupDateChange, menuCheckoutForm, pickupAllowedHours, pickupAllowedMinutesForHour, pickupDateNotice, setMenuCheckoutForm, todayIsoForPickup } = shell.checkout;
  const { setTotemKbCaps, setTotemKbField, setTotemPickupChoice, submitTotemOrder, totemKbField, totemPickupChoice } = shell.totem;
  const { saving } = shell.publicStore;

  return (
    <section className="checkout-page checkout-page--totem">
      <div className="checkout-hero">
        <div className="container">
          <p className="section-kicker">Totem</p>
          <h2>{t("totemSummaryTitle")}</h2>
        </div>
      </div>
      <div className="container section-padding checkout-flow">
        <article className="card checkout-step-card">
          {orderItemsList.length === 0 ? (
            <div className="empty-checkout">
              <p>{t("emptyOrder")}</p>
              <button className="menu-cta" onClick={goToMenuPage}>{t("backToMenu")}</button>
            </div>
          ) : (
            <>
              <div className="order-list checkout-order-list">
                {orderItemsList.map((item) => (
                  <div key={item.id} className="order-row">
                    <div className="order-row-main">
                      <div className="order-row-head">
                        <strong>{item.name}</strong>
                        <span className="order-row-price">{formatCurrency(item.price * item.quantity)}</span>
                      </div>
                      <p>{formatCurrency(item.price)} x {item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="order-total">
                <strong>{t("total")}</strong>
                <strong>{formatCurrency(orderTotalAmount)}</strong>
              </div>
              <div className="totem-checkout-name-form">
                {/* Step 1: scelta ritiro ora / più tardi */}
                {totemPickupChoice === null && (
                  <div className="totem-pickup-choice">
                    <h3>{t("totemPickupWhen")}</h3>
                    <div className="totem-pickup-choice-btns">
                      <button
                        className="cta big totem-pickup-btn"
                        onClick={() => setTotemPickupChoice("now")}
                      >
                        {t("totemPickupNow")}
                      </button>
                      <button
                        className="cta big totem-pickup-btn totem-pickup-btn--later"
                        onClick={() => setTotemPickupChoice("later")}
                      >
                        {t("totemPickupLater")}
                      </button>
                    </div>
                    <button className="checkout-back-btn" onClick={goToMenuPage}>
                      {t("backToMenu")}
                    </button>
                  </div>
                )}

                {/* Step 2a: selezione orario (solo se "più tardi") */}
                {totemPickupChoice === "later" && (
                  <div className="totem-later-time">
                    <h3>{t("totemPickupTimeTitle")}</h3>
                    <div className="checkout-date-row">
                      <label htmlFor="totem-pickup-date">{t("pickupDay")}</label>
                      <input
                        id="totem-pickup-date"
                        type="date"
                        min={todayIsoForPickup}
                        value={menuCheckoutForm.pickup_date}
                        onChange={(e) => handlePickupDateChange(e.target.value)}
                      />
                    </div>
                    {pickupDateNotice && (
                      <p className="checkout-date-closed-banner" role="alert">{pickupDateNotice}</p>
                    )}
                    <div className="checkout-time-selects">
                      <select
                        value={menuCheckoutForm.pickup_hour}
                        onChange={(e) => setMenuCheckoutForm((old) => ({ ...old, pickup_hour: e.target.value, pickup_minute: "" }))}
                      >
                        <option value="">{t("selectHour")}</option>
                        {pickupAllowedHours.map((hour) => (
                          <option key={hour} value={hour}>{hour}</option>
                        ))}
                      </select>
                      <span>:</span>
                      <select
                        value={menuCheckoutForm.pickup_minute}
                        onChange={(e) => setMenuCheckoutForm((old) => ({ ...old, pickup_minute: e.target.value }))}
                      >
                        <option value="">{t("selectMinutes")}</option>
                        {pickupAllowedMinutesForHour.map((minute) => (
                          <option key={minute} value={minute}>{minute}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      className="checkout-back-btn"
                      onClick={() => setTotemPickupChoice(null)}
                    >
                      {t("back")}
                    </button>
                  </div>
                )}

                {/* Step 2b/3: form dati cliente (visibile quando scelta fatta e orario valido) */}
                {totemPickupChoice !== null && (
                  totemPickupChoice === "now" ||
                  (totemPickupChoice === "later" && menuCheckoutForm.pickup_date && menuCheckoutForm.pickup_hour && menuCheckoutForm.pickup_minute)
                ) && (
                  <>
                    {totemPickupChoice === "later" && (
                      <p className="totem-later-summary">
                        {t("pickupLabel")}: <strong>{formatDateDdMmYyyy(menuCheckoutForm.pickup_date)} {menuCheckoutForm.pickup_hour}:{menuCheckoutForm.pickup_minute}</strong>
                        <button className="totem-later-edit-btn" onClick={() => setMenuCheckoutForm((old) => ({ ...old, pickup_hour: "", pickup_minute: "" }))}>
                          {t("edit")}
                        </button>
                      </p>
                    )}
                    <h3>{t("customerData")}</h3>
                    <div className="form-grid">
                      <input
                        placeholder={t("firstNamePlaceholder")}
                        value={menuCheckoutForm.first_name}
                        readOnly
                        className={totemKbField === "first_name" ? "totem-kb-active-input" : ""}
                        onPointerDown={(e) => { e.preventDefault(); setTotemKbField("first_name"); setTotemKbCaps(true); }}
                      />
                      <input
                        placeholder={t("lastNamePlaceholder")}
                        value={menuCheckoutForm.last_name}
                        readOnly
                        className={totemKbField === "last_name" ? "totem-kb-active-input" : ""}
                        onPointerDown={(e) => { e.preventDefault(); setTotemKbField("last_name"); setTotemKbCaps(true); }}
                      />
                      {totemPickupChoice === "later" && (
                        <input
                          placeholder={`${t("phonePlaceholder")} *`}
                          value={menuCheckoutForm.phone}
                          readOnly
                          className={totemKbField === "phone" ? "totem-kb-active-input" : ""}
                          style={{ gridColumn: "1 / -1" }}
                          onPointerDown={(e) => { e.preventDefault(); setTotemKbField("phone"); setTotemKbCaps(false); }}
                        />
                      )}
                    </div>
                    <label className="field-label" style={{ marginTop: "10px" }}>
                      <span>{t("orderNotes")}</span>
                      <textarea
                        placeholder={t("orderNotesPlaceholder")}
                        value={menuCheckoutForm.order_note}
                        readOnly
                        rows={2}
                        className={totemKbField === "order_note" ? "totem-kb-active-input" : ""}
                        onPointerDown={(e) => { e.preventDefault(); setTotemKbField("order_note"); setTotemKbCaps(false); }}
                      />
                    </label>
                    {publicExcludedAllergens.length > 0 && (
                      <div className="checkout-dish-allergens">
                        <h4>{t("allergenPerDishTitle")}</h4>
                        <p className="checkout-dish-allergens__lead muted">{t("allergenTapLead")}</p>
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
                                    onPointerDown={(e) => {
                                      e.preventDefault();
                                      setDishAllergenMap((old) => {
                                        const cur = old[item.id] ?? [];
                                        const next = selected ? cur.filter((c) => c !== code) : [...cur, code];
                                        return { ...old, [item.id]: next };
                                      });
                                    }}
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
                    )}
                    <button
                      className="cta big"
                      style={{ width: "100%", marginTop: "8px" }}
                      disabled={saving || !menuCheckoutForm.first_name.trim() || !menuCheckoutForm.last_name.trim() || (totemPickupChoice === "later" && !menuCheckoutForm.phone.trim())}
                      onClick={() => void submitTotemOrder()}
                    >
                      {saving ? t("sending") : t("sendOrder")}
                    </button>
                    {totemPickupChoice === "now" && (
                      <button className="checkout-back-btn" onClick={() => setTotemPickupChoice(null)} disabled={saving}>
                        {t("back")}
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
