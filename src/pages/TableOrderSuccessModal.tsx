import { useShell } from "../shell/ShellContext";

export function TableOrderSuccessModal() {
  const shell = useShell();
  const { t } = shell.nav;

  return (
    <div className="overlay modal-center">
      <article className="info-modal table-order-success-modal">
        <div className="checkout-complete-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M9.2 16.2 5.5 12.5l-1.4 1.4 5.1 5.1L20 8.2l-1.4-1.4z" />
          </svg>
        </div>
        <h3>{t("orderSent")}</h3>
        <p>{t("orderSentSub")}</p>
        <div className="table-order-success-progress">
          <span />
        </div>
      </article>
    </div>
  );
}
