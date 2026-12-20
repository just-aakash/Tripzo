
import { useTheme } from "../context/ThemeContext";

import GenZForgotPassword from "../components/themes/genz/GenZForgotPassword";
import MillenialForgotPassword from "../components/themes/millenial/MillenialForgotPassword";

export default function ForgotPassword() {
  const { theme } = useTheme();

  if (theme === "genz") {
    return <GenZForgotPassword />;
  }

  return <MillenialForgotPassword />;
}
