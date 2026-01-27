import React, { useContext, useMemo } from "react";
import { Tooltip } from "@material-ui/core";
import useMediaQuery from "@material-ui/core/useMediaQuery";
import { i18n } from "../../translate/i18n";
import ColorModeContext from "../../layout/themeContext";
import "../../layout/mainListItems.css";
import {
  Settings as SettingsIcon,
  Calendar as CalendarIcon,
  Building2 as CompaniesIcon,
  BadgeDollarSign as PlansIcon,
  HelpCircle as HelpsIcon,
  Palette as WhitelabelIcon,
  Volume2 as TTSIcon,
} from "lucide-react";

const itemsBase = ({ schedulesEnabled, isSuper }) => [
  {
    key: "options",
    label: i18n.t("settings.tabs.options"),
    Icon: SettingsIcon,
    show: true,
  },
  {
    key: "schedules",
    label: "Horários",
    Icon: CalendarIcon,
    show: !!schedulesEnabled,
  },
  {
    key: "tts",
    label: "TTS (Áudio)",
    Icon: TTSIcon,
    show: true,
  },
  { key: "companies", label: "Empresas", Icon: CompaniesIcon, show: !!isSuper },
  {
    key: "plans",
    label: i18n.t("settings.tabs.plans"),
    Icon: PlansIcon,
    show: !!isSuper,
  },
  {
    key: "helps",
    label: i18n.t("settings.tabs.helps"),
    Icon: HelpsIcon,
    show: !!isSuper,
  },
  {
    key: "whitelabel",
    label: "Whitelabel",
    Icon: WhitelabelIcon,
    show: !!isSuper,
  },
];

const SettingsNavbar = ({ value, onChange, schedulesEnabled, isSuper }) => {
  const colorModeContext = useContext(ColorModeContext);
  const isDarkMode = colorModeContext?.mode === "dark";
  const isMobile = useMediaQuery("(max-width: 768px)");

  const items = useMemo(
    () => itemsBase({ schedulesEnabled, isSuper }).filter((i) => i.show),
    [schedulesEnabled, isSuper]
  );

  return (
    <nav
      className={`main-list-items${isDarkMode ? " dark" : ""}`}
      style={{ overflowX: "auto", whiteSpace: "nowrap", gap: 6 }}
    >
      {items.map(({ key, label, Icon }) => {
        const active = value === key;
        const className = `nav-button${active ? " active" : ""}`;
        const content = (
          <button
            type="button"
            className={className}
            onClick={() => onChange(key)}
          >
            <Icon className="nav-button-icon" />
            {!isMobile && <span className="menu-item-text">{label}</span>}
          </button>
        );

        return isMobile ? (
          <Tooltip key={key} title={label} placement="bottom" arrow>
            <div>{content}</div>
          </Tooltip>
        ) : (
          <div key={key}>{content}</div>
        );
      })}
    </nav>
  );
};

export default SettingsNavbar;
