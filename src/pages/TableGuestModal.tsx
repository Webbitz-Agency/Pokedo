import { useShell } from "../shell/ShellContext";
import { formatCurrency } from "../api";
import { SmartNumberInput } from "../components/SmartNumberInput";

export function TableGuestModal() {
  const shell = useShell();
  const { loading, t } = shell.nav;
  const { activeTableCoverRule, setTableGuestCount, setTableGuestInput, submitTableGuestName, tableGuestCount, tableGuestInput, tableGuestName, tableGuestsList, tableOrderNumber } = shell.table;
  const { saving } = shell.publicStore;

  return (
    <div className="overlay modal-center" onClick={(e) => e.stopPropagation()}>
      <article className="info-modal table-guest-modal">
        <span className="table-guest-badge">Tavolo {tableOrderNumber}</span>
        <h3>{t("tableWelcome")}</h3>
        {tableGuestsList.length > 0 ? (
          <p>
            {t("tableGuestsPresent", { guests: tableGuestsList.join(", ") })}
          </p>
        ) : (
          <p>{t("tableGuestsEmpty")}</p>
        )}
        <form
          className="admin-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitTableGuestName();
          }}
        >
          <label className="field-label settings-field-wide">
            <span>
              {t("tableGuestCount")}
              <small className="table-covers-hint">
                {" "}— quante persone stai ordinando con <em>questo dispositivo</em>?
              </small>
            </span>
            <SmartNumberInput
              min={1}
              max={10}
              value={tableGuestCount}
              onValueChange={(next) => setTableGuestCount(Math.max(1, Math.min(10, Number(next) || 1)))}
            />
          </label>
          <label className="field-label settings-field-wide">
            <span>{t("tableGuestName")}</span>
          <input
            autoFocus
            placeholder={t("tableGuestNamePlaceholder")}
            value={tableGuestInput}
            onChange={(e) => setTableGuestInput(e.target.value)}
          />
          </label>
          {activeTableCoverRule && (
            <p className="table-cover-preview">
              {t("tableCoverPre")} <strong>{activeTableCoverRule.name}</strong> ({formatCurrency(activeTableCoverRule.cost_pp)} {t("tableCoverPerPerson")}).
              {" "}{t("tableDeviceTotal")}{" "}
              <strong>{formatCurrency(activeTableCoverRule.cost_pp * tableGuestCount)}</strong>.
            </p>
          )}
          <button
            className="cta"
            type="submit"
            disabled={saving || !tableGuestInput.trim()}
          >
            {saving ? <span className="page-loading-spinner btn-inline-spinner" aria-hidden="true" /> : t("tableConfirmName")}
          </button>
        </form>
      </article>
    </div>
  );
}
