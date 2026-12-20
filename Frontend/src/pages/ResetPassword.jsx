
import { useTheme } from "../context/ThemeContext";

import GenZResetPassword from "../components/themes/genz/GenZResetPassword";
import MillenialResetPassword from "../components/themes/millenial/MillenialResetPassword";

export default function ResetPassword() {
  const { theme } = useTheme();

  if (theme === "genz") {
    return <GenZResetPassword />;
  }

  return <MillenialResetPassword />;
}
