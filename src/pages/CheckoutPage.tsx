import { useShell } from "../shell/ShellContext";
import { PICKUP_HOUR_ASAP_VALUE, PRIVACY_POLICY_URL } from "../constants";
import { formatCurrency } from "../api";
import { goTo, formatAllergenCodesForNote } from "../lib/helpers";
import { getAllergenDisplayTitle } from "../i18n";
import { ALLERGEN_OPTIONS } from "../components/allergen-icons";

export function CheckoutPage() {
  const shell = useShell();
  const { error, goToMenuPage, goToPokePage, loading, t, uiLanguage } = shell.nav;
  const { appSettings } = shell.settings;
  const { dishAllergenMap, menu, publicExcludedAllergens, setDishAllergenMap } = shell.publicStore;
  const { getDisplayDetailsForOrderItem, openOrderItemEdit, orderItemsList, orderTotalAmount, removeFromOrder, updateDishQtyById } = shell.cart;
  const { canGoStep2, canGoStep3, canGoStep4, customerTouched, handlePickupDateChange, isEmailValid, isPhoneValid, isPickupAsapSelected, menuCheckoutCompleted, menuCheckoutForm, menuCheckoutMessage, menuCheckoutProgress, menuCheckoutStep, pickupAllowedHours, pickupAllowedMinutesForHour, pickupDateNotice, pickupDateTimeLabel, setCustomerTouched, setMenuCheckoutCompleted, setMenuCheckoutForm, setMenuCheckoutStep, submitCheckoutOrder, todayIsoForPickup } = shell.checkout;
  const { isTableOrderMode } = shell.table;
  const { saving } = shell.publicStore;

  return (
    <section className="checkout-page">
      <div className="checkout-hero">
        <div className="container">
          <p className="section-kicker">{t("orderSummary")}</p>
          <h2>{t("pickupCheckoutTitle")}</h2>
          <p>{t("confirmDishes")}</p>
        </div>
      </div>

      <div className="container section-padding checkout-flow">
        <div className="checkout-progress">
          <div className="checkout-progress-track">
            <span style={{ width: `${menuCheckoutProgress}%` }} />
          </div>
          <div className="checkout-steps-labels">
            <span className={menuCheckoutStep >= 1 ? "active" : ""}>1. {t("confirmDishes")}</span>
            <span className={menuCheckoutStep >= 2 ? "active" : ""}>2. {t("pickupOnlyTitle")}</span>
            <span className={menuCheckoutStep >= 3 ? "active" : ""}>3. {t("customerData")}</span>
            <span className={menuCheckoutStep >= 4 ? "active" : ""}>4. {t("finalSummary")}</span>
          </div>
        </div>

        <article className="card checkout-step-card">
          {menuCheckoutCompleted ? (
            <section className="checkout-complete-card">
              <div className="checkout-complete-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M9.2 16.2 5.5 12.5l-1.4 1.4 5.1 5.1L20 8.2l-1.4-1.4z" />
                </svg>
              </div>
              <h3>{t("orderSent")}</h3>
              <p>{t("orderSentSub")}</p>
              <div className="checkout-complete-actions">
                <button className="cta" onClick={() => goToPokePage()}>
                  {t("createPoke")}
                </button>
                <button onClick={goToMenuPage}>{t("menu")}</button>
                <button
                  onClick={() => {
                    setMenuCheckoutCompleted(false);
                    setMenuCheckoutStep(1);
                    goTo("/completa-ordine");
                  }}
                >
                  {isTableOrderMode ? t("sendOrder") : t("completeOrder")}
                </button>
              </div>
            </section>
          ) : (
            <>
              {menuCheckoutMessage && <p className="success">{menuCheckoutMessage}</p>}

          {menuCheckoutStep === 1 && (
            <>
              <h3>{t("confirmDishes")}</h3>
              {orderItemsList.length === 0 ? (
                <div className="empty-checkout">
                  <p>{t("emptyOrder")}</p>
                  <button className="menu-cta" onClick={goToMenuPage}>
                    {t("backToMenu")}
                  </button>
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
                          {getDisplayDetailsForOrderItem(item).length > 0 && (
                            <ul className="order-item-details">
                              {getDisplayDetailsForOrderItem(item).map((detail, idx) => (
                                <li key={`${item.id}-checkout-${idx}`}>{detail}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div className="order-row-actions">
                          <div className="dish-qty-controls">
                            <button className="qty-text-action" onClick={() => updateDishQtyById(item.id, -1)}>
                              -
                            </button>
                            <span>{item.quantity}</span>
                            <button className="qty-text-action" onClick={() => updateDishQtyById(item.id, 1)}>
                              +
                            </button>
                          </div>
                          <button className="order-edit-btn" onClick={() => openOrderItemEdit(item)}>
                            Modifica
                          </button>
                          <button className="order-remove-btn" onClick={() => removeFromOrder(item.id)}>
                            {t("remove")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="order-total">{t("total")}: {formatCurrency(orderTotalAmount)}</p>
                </>
              )}
            </>
          )}

          {menuCheckoutStep === 2 && (
            <>
              <h3>{t("pickupOnlyTitle")}</h3>
              <p className="muted checkout-pickup-hint">
                {t("pickupOnlyHint")}
              </p>
              <div className="checkout-date-row">
                <label htmlFor="pickup-date">{t("pickupDay")}</label>
                <input
                  id="pickup-date"
                  type="date"
                  min={todayIsoForPickup}
                  value={menuCheckoutForm.pickup_date}
                  onChange={(e) => handlePickupDateChange(e.target.value)}
                />
                <small>{t("pickupDayHint")}</small>
              </div>
              {pickupDateNotice && (
                <p className="checkout-date-closed-banner" role="alert">{pickupDateNotice}</p>
              )}
              <div className={`checkout-time-selects${isPickupAsapSelected ? " checkout-time-selects-asap" : ""}`}>
                <select
                  value={menuCheckoutForm.pickup_hour}
                  onChange={(e) =>
                    setMenuCheckoutForm((old) => ({
                      ...old,
                      pickup_hour: e.target.value,
                      pickup_minute: ""
                    }))
                  }
                >
                  <option value="">{t("selectHour")}</option>
                  {appSettings.site.pickup_asap_enabled ? (
                    <option value={PICKUP_HOUR_ASAP_VALUE}>{t("pickupAsapLabel")}</option>
                  ) : null}
                  {pickupAllowedHours.map((hour) => (
                    <option key={hour} value={hour}>
                      {hour}
                    </option>
                  ))}
                </select>
                {!isPickupAsapSelected ? (
                  <>
                <span>:</span>
                <select
                  value={menuCheckoutForm.pickup_minute}
                  onChange={(e) => setMenuCheckoutForm((old) => ({ ...old, pickup_minute: e.target.value }))}
                >
                  <option value="">{t("selectMinutes")}</option>
                  {pickupAllowedMinutesForHour.map((minute) => (
                    <option key={minute} value={minute}>
                      {minute}
                    </option>
                  ))}
                </select>
                  </>
                ) : null}
              </div>
            </>
          )}

          {menuCheckoutStep === 3 && (
            <>
              <h3>{t("customerData")}</h3>
              <div className="form-grid">
                <input
                  placeholder={t("firstNamePlaceholder")}
                  value={menuCheckoutForm.first_name}
                  onChange={(e) => setMenuCheckoutForm((old) => ({ ...old, first_name: e.target.value }))}
                />
                <input
                  placeholder={t("lastNamePlaceholder")}
                  value={menuCheckoutForm.last_name}
                  onChange={(e) => setMenuCheckoutForm((old) => ({ ...old, last_name: e.target.value }))}
                />
                <div className="form-field">
                <input
                  placeholder={t("phonePlaceholder")}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={10}
                    pattern="\d{10}"
                    aria-invalid={customerTouched.phone && !isPhoneValid}
                    className={customerTouched.phone && !isPhoneValid ? "is-invalid" : ""}
                  value={menuCheckoutForm.phone}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setMenuCheckoutForm((old) => ({ ...old, phone: digits }));
                    }}
                    onBlur={() => setCustomerTouched((old) => ({ ...old, phone: true }))}
                  />
                  {customerTouched.phone && !isPhoneValid && (
                    <small className="form-field-error">{t("phoneInvalid")}</small>
                  )}
                </div>
                <div className="form-field">
                <input
                  placeholder="Email"
                  type="email"
                    autoComplete="email"
                    aria-invalid={customerTouched.email && !isEmailValid}
                    className={customerTouched.email && !isEmailValid ? "is-invalid" : ""}
                  value={menuCheckoutForm.email}
                  onChange={(e) => setMenuCheckoutForm((old) => ({ ...old, email: e.target.value }))}
                    onBlur={() => setCustomerTouched((old) => ({ ...old, email: true }))}
                />
                  {customerTouched.email && !isEmailValid && (
                    <small className="form-field-error">{t("emailInvalid")}</small>
                  )}
                </div>
              </div>
              <div className="checkout-customer-allergens">
                <h4>{t("checkoutCustomerAllergensTitle")}</h4>
                <p className="checkout-customer-allergens-lead">{t("checkoutCustomerAllergensLead")}</p>
                <p className="allergen-modal-disclaimer">{t("allergenFilterDisclaimer")}</p>
                <p className="checkout-customer-allergens-privacy" style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{t("checkoutCustomerAllergensPrivacy")}</p>
                <div className="public-allergen-grid checkout-customer-allergen-grid">
                  {ALLERGEN_OPTIONS.map((allergen) => {
                    const selected = menuCheckoutForm.customer_allergen_codes.includes(allergen.id);
                    return (
                      <button
                        key={`checkout-customer-allergen-${allergen.id}`}
                        type="button"
                        className={`public-allergen-option ${selected ? "selected" : ""}`.trim()}
                        onClick={() =>
                          setMenuCheckoutForm((old) => ({
                            ...old,
                            customer_allergen_codes: old.customer_allergen_codes.includes(allergen.id)
                              ? old.customer_allergen_codes.filter((code) => code !== allergen.id)
                              : [...old.customer_allergen_codes, allergen.id].sort((a, b) => a - b)
                          }))
                        }
                      >
                        {allergen.icon_url ? (
                          <img src={allergen.icon_url} alt={getAllergenDisplayTitle(allergen.id, uiLanguage)} />
                        ) : (
                          <span className="allergen-fallback">{allergen.id}</span>
                        )}
                        <small>{allergen.id}. {getAllergenDisplayTitle(allergen.id, uiLanguage)}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
              {(() => {
                const relevantAllergens = [...new Set([...publicExcludedAllergens, ...menuCheckoutForm.customer_allergen_codes])];
                if (relevantAllergens.length === 0) return null;
                return (
                  <div className="checkout-dish-allergens">
                    <h4>{t("allergenPerDishTitle")}</h4>
                    <p className="checkout-dish-allergens__lead muted">{t("allergenCheckoutLead")}</p>
                    {orderItemsList.map((item) => (
                      <div key={item.id} className="dish-allergen-row">
                        <span className="dish-allergen-row__name">{item.name}</span>
                        <div className="dish-allergen-row__btns">
                          {relevantAllergens.map((code) => {
                            const al = ALLERGEN_OPTIONS.find((a) => a.id === code);
                            const selected = (dishAllergenMap[item.id] ?? []).includes(code);
                            return (
                              <button
                                key={code}
                                type="button"
                                className={`dish-allergen-btn${selected ? " selected" : ""}`}
                                onClick={() =>
                                  setDishAllergenMap((old) => {
                                    const cur = old[item.id] ?? [];
                                    const next = selected ? cur.filter((c) => c !== code) : [...cur, code];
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
                );
              })()}
            </>
          )}

          {menuCheckoutStep === 4 && (
            <>
              <h3>{t("finalSummary")}</h3>
              <p>
                {menuCheckoutForm.first_name} {menuCheckoutForm.last_name} - {menuCheckoutForm.phone} -{" "}
                {menuCheckoutForm.email}
              </p>
              {menuCheckoutForm.customer_allergen_codes.length > 0 && (
                <p>
                  {t("checkoutCustomerAllergensSummary", {
                    allergens: formatAllergenCodesForNote(menuCheckoutForm.customer_allergen_codes)
                  })}
                </p>
              )}
              <p>
                {t("servicePickup", { pickup: pickupDateTimeLabel })}
              </p>
              <label className="field-label">
                <span>{t("orderNotes")}</span>
                <textarea
                  placeholder={t("orderNotesPlaceholder")}
                  value={menuCheckoutForm.order_note}
                  onChange={(e) => setMenuCheckoutForm((old) => ({ ...old, order_note: e.target.value }))}
                />
              </label>
              <div className="order-list checkout-order-list compact">
                {orderItemsList.map((item) => (
                  <div key={item.id} className="order-row">
                    <div className="order-row-head">
                      <strong>{item.name}</strong>
                      <span className="order-row-price">
                        {item.quantity} x {formatCurrency(item.price)}
                      </span>
                    </div>
                    {getDisplayDetailsForOrderItem(item).length > 0 && (
                      <ul className="order-item-details">
                        {getDisplayDetailsForOrderItem(item).map((detail, idx) => (
                          <li key={`${item.id}-final-${idx}`}>{detail}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
              <p className="order-total">{t("total")}: {formatCurrency(orderTotalAmount)}</p>
            </>
          )}

          <div className="checkout-step-actions">
            <button
              onClick={() => setMenuCheckoutStep((s) => Math.max(1, s - 1))}
              disabled={menuCheckoutStep === 1 || saving}
            >
              {t("back")}
            </button>
            {menuCheckoutStep < 4 ? (
              <button
                className="cta"
                onClick={() => setMenuCheckoutStep((s) => Math.min(4, s + 1))}
                disabled={
                  saving ||
                  (menuCheckoutStep === 1 && !canGoStep2) ||
                  (menuCheckoutStep === 2 && !canGoStep3) ||
                  (menuCheckoutStep === 3 && !canGoStep4)
                }
              >
                {t("next")}
              </button>
            ) : (
              <button className="cta" onClick={submitCheckoutOrder} disabled={saving || orderItemsList.length === 0}>
                {saving ? <span className="page-loading-spinner btn-inline-spinner" aria-hidden="true" /> : t("sendOrder")}
              </button>
            )}
          </div>
          {menuCheckoutStep === 4 && (() => {
            const [prima, dopo] = t("checkoutPrivacyNotice").split("{link}");
            return (
              <p className="checkout-privacy-notice" style={{ fontSize: 12, opacity: 0.7, marginTop: 8, marginBottom: 72, textAlign: "center" }}>
                {prima}
                <a href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer">{t("checkoutPrivacyNoticeLink")}</a>
                {dopo}
              </p>
            );
          })()}
            </>
          )}
        </article>
      </div>
    </section>
  );
}
