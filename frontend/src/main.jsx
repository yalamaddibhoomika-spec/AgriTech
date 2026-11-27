
import { createRoot } from "react-dom/client";
import App from "./app/App.jsx";
import { LanguageProvider } from "./i18n/LanguageContext";
import { AuthProvider } from "./app/context/AuthContext";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
	<LanguageProvider>
		<AuthProvider>
			<App />
		</AuthProvider>
	</LanguageProvider>
);