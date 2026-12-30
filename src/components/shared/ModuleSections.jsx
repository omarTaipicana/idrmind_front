import { usePsychometricReports } from "../../preferences/usePsychometricReports";
import { useContext } from "react";
import { createPortal } from "react-dom";
import { ModuleNavigation } from "./AdministrativeLayout";

export default function ModuleSections({ label, sections, selected, onSelect, disabled = false }) {
  const { t } = usePsychometricReports();
  const navigation = useContext(ModuleNavigation);
  const controls = (
    <nav className="idr-module-sections" aria-label={t(label)}>
      {sections.map(([id, title, Icon]) => (
        <button key={id} type="button" title={t(title)} aria-pressed={selected === id} disabled={disabled}
          onClick={() => {
            onSelect(id);
            navigation?.close();
          }}>
          <Icon aria-hidden="true" />
          <span>{t(title)}</span>
        </button>
      ))}
    </nav>
  );
  return navigation ? createPortal(controls, navigation.target) : controls;
}
