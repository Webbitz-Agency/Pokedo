import { useShell } from "../shell/ShellContext";

export function TotemKeyboard() {
  const shell = useShell();
  const { TOTEM_KB_ROWS, handleTotemKey, setTotemKbCaps, setTotemKbField, totemKbCaps } = shell.totem;

  return (
    <div className="totem-keyboard">
      <button
        type="button"
        className="totem-keyboard__close"
        onPointerDown={(e) => { e.preventDefault(); setTotemKbField(null); }}
        aria-label="Chiudi tastiera"
      >
        ✕
      </button>
      {TOTEM_KB_ROWS.map((row, ri) => (
        <div key={ri} className="totem-keyboard__row">
          {/* Numeri: riga 0 — nessun tasto speciale */}
          {row.map((k) => (
            <button
              key={k}
              type="button"
              className="totem-keyboard__key"
              onPointerDown={(e) => {
                e.preventDefault();
                /* I numeri non cambiano maiuscolo/minuscolo */
                const isDigit = ri === 0;
                handleTotemKey(isDigit ? k : (totemKbCaps ? k.toUpperCase() : k.toLowerCase()));
              }}
            >
              {ri === 0 ? k : (totemKbCaps ? k.toUpperCase() : k.toLowerCase())}
            </button>
          ))}
          {/* ⌫ sull'ultima riga lettere (Z…M) */}
          {ri === 3 && (
            <button
              type="button"
              className="totem-keyboard__key totem-keyboard__key--wide"
              onPointerDown={(e) => { e.preventDefault(); handleTotemKey("⌫"); }}
            >
              ⌫
            </button>
          )}
        </div>
      ))}
      <div className="totem-keyboard__row">
        <button
          type="button"
          className="totem-keyboard__key totem-keyboard__key--caps"
          onPointerDown={(e) => { e.preventDefault(); setTotemKbCaps((c) => !c); }}
        >
          {totemKbCaps ? "⇧ MAIUSC" : "⇧ minusc"}
        </button>
        <button
          type="button"
          className="totem-keyboard__key totem-keyboard__key--space"
          onPointerDown={(e) => { e.preventDefault(); handleTotemKey(" "); }}
        >
          SPAZIO
        </button>
        <button
          type="button"
          className="totem-keyboard__key totem-keyboard__key--enter"
          onPointerDown={(e) => { e.preventDefault(); setTotemKbField(null); }}
        >
          INVIO ↵
        </button>
      </div>
    </div>
  );
}
