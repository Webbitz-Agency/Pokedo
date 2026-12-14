import { useShell } from "../shell/ShellContext";

export function TableAccessRevokedScreen() {
  const shell = useShell();
  const { t } = shell.nav;
  const { home } = shell.publicStore;
  const { leaveClosedTable, tableOrderNumber } = shell.table;

  return (
    <div className="overlay modal-center" onClick={(e) => e.stopPropagation()}>
      <article className="info-modal table-guest-modal">
        <span className="table-guest-badge">Tavolo {tableOrderNumber}</span>
        <h3>{t("tableUnavailable")}</h3>
        <p>
          {t("tableClosed1")}
          <br />
          {t("tableClosed2")}
          <br />
          {t("tableClosed3")}
          <br />
          <small>{t("tableClosedTeam")}</small>
        </p>
        <div className="admin-modal-actions">
          <button className="cta" onClick={() => leaveClosedTable("home")}>
            {t("tableBackToSite")}
          </button>
        </div>
      </article>
    </div>
  );
}
