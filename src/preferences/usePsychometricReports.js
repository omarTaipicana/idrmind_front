import { usePreferences, useTranslation } from "./Preferences";
import english from "./psychometricReportsEnglish.json";

export function usePsychometricReports() {
  const { language } = usePreferences();
  const translate = useTranslation();
  return {
    language,
    t: value => language === "en" && Object.hasOwn(english, value) ? english[value] : translate(value),
  };
}
