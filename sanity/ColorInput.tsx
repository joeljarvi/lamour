import { set, type StringInputProps } from "sanity";
import { HEX_COLOR } from "../lib/hexColor";

// A colour: the browser's colour picker beside its code (#rrggbb)
export function ColorInput(props: StringInputProps) {
  const { value, onChange, readOnly, renderDefault } = props;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input
        type="color"
        aria-label="Pick a color"
        disabled={readOnly}
        // (Built-in: the dark red, globals.css)
        value={value && HEX_COLOR.test(value) ? value : "#6f0000"}
        onChange={(e) => onChange(set(e.currentTarget.value))}
        style={{
          width: 48,
          height: 35,
          padding: 0,
          border: 0,
          background: "none",
          cursor: "pointer",
          flexShrink: 0,
        }}
      />
      <div style={{ flex: 1 }}>{renderDefault(props)}</div>
    </div>
  );
}
