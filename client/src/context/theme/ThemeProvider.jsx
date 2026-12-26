import { useEffect, useState } from "react";
import ThemeContext from "./ThemeContext";
import useAuth from "@/context/auth/useAuth";
import axios from "@/services/api/axios";

const getInitialTheme = () => localStorage.getItem("app-theme") || "system";

const isValidTheme = (value) => ["light", "dark", "system"].includes(value);

const ThemeProvider = ({ children }) => {
  const [selectedTheme, setSelectedTheme] = useState(null);

  const { user, loading } = useAuth();

  // Prefer manually selected theme, then server preference.
  const theme =
    selectedTheme ??
    (!loading && user ? user.theme || "system" : getInitialTheme());

  const updateTheme = async (value) => {
    if (!isValidTheme(value)) return;

    setSelectedTheme(value);
    localStorage.setItem("app-theme", value);

    if (!user) return;

    try {
      await axios.patch("/user/theme", { theme: value });
    } catch (error) {
      console.error("Failed to save theme preference:", error);
    }
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      console.log(user);
      const resolvedTheme =
        theme === "system" ? (mediaQuery.matches ? "dark" : "light") : theme;

      document.documentElement.setAttribute("data-theme", resolvedTheme);
    };

    applyTheme();

    if (theme !== "system") return;

    mediaQuery.addEventListener("change", applyTheme);

    return () => {
      mediaQuery.removeEventListener("change", applyTheme);
    };
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, updateTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeProvider;
