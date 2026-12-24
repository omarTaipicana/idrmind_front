import { useTranslation } from "../../preferences/Preferences";
import "./styles/IsLoading.css";

const IsLoading = ({ text = "Cargando..." }) => {
  const t = useTranslation();
  return (
    <div className="isLoadingOverlay" role="status" aria-live="polite">
      <div className="isLoadingCard">
        <div className="edukaSpinner" aria-hidden="true" />
        <p className="isLoadingText">{t(text)}</p>
      </div>
    </div>
  );
};

export default IsLoading;
