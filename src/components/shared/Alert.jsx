import React, { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { hideAlert } from "../../store/states/alert.slice";
import "./styles/Alert.css";

const Alert = ({ platform = false }) => {
  const dispatch = useDispatch();
  const { show, message, alertType } = useSelector((state) => state.alert);
  const getAlertColor = () => {
    switch (alertType) {
      case 1:
        return "var(--alert1-color)";
      case 2:
        return "var(--alert2-color)";
      case 3:
        return "var(--alert3-color)";
      default:
        return "var(--alert4-color)";
    }
  };

  useEffect(() => {
    if (show && (!platform || alertType !== 1)) {
      const timer = setTimeout(() => {
        dispatch(hideAlert());
      }, platform ? 6500 : 4500);
      return () => clearTimeout(timer);
    }
  }, [show, platform, alertType, message, dispatch]);

  if (platform && show) {
    const tone = alertType === 1 ? "error" : alertType === 2 ? "success" : "info";
    return (
      <div className={`idr-notification idr-notification--${tone}`}>
        <div role={tone === "error" ? "alert" : "status"}>
          <strong>{tone === "error" ? "Revisa este aviso" : tone === "success" ? "Confirmación" : "Información"}</strong>
          <p>{message}</p>
        </div>
        <button type="button" aria-label="Cerrar aviso" onClick={() => dispatch(hideAlert())}>×</button>
      </div>
    );
  }

  return (
    show && (
      <div
        className="alert-message"
        style={{ backgroundColor: getAlertColor() }}
      >
        {message}
      </div>
    )
  );
};

export default Alert;
