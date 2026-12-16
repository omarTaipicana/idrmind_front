import { useContext } from "react";
import { createPortal } from "react-dom";
import { ModuleNavigation } from "./AdministrativeLayout";

export default function ModuleSections({ label, sections, selected, onSelect, disabled = false }) {
  const navigation = useContext(ModuleNavigation);
  const controls = (
    <nav className="idr-module-sections" aria-label={label}>
      {sections.map(([id, title, Icon]) => (
        <button key={id} type="button" title={title} aria-pressed={selected === id} disabled={disabled}
          onClick={() => {
            onSelect(id);
            navigation?.close();
          }}>
          <Icon aria-hidden="true" />
          <span>{title}</span>
        </button>
      ))}
    </nav>
  );
  return navigation ? createPortal(controls, navigation.target) : controls;
}
