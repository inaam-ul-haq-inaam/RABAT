import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { ContactModalProvider } from './context/ContactModalContext.jsx';
import { ReviewModalProvider } from './context/ReviewModalContext.jsx';
import { LightboxProvider } from './context/LightboxContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { CustomMenuProvider } from './context/CustomMenuContext.jsx';
import { normalizeLegacyHash } from './lib/navigation.js';

// Register a WebMCP tool for in-browser agents when supported (best-effort).
if (typeof navigator !== 'undefined' && navigator.modelContext && typeof navigator.modelContext.registerTool === 'function') {
  try {
    navigator.modelContext.registerTool({
      name: 'get_rabat_contact',
      description: 'Return contact details for Rabat Banquet Hall in Lahore.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => ({
        name: 'Rabat Banquet Hall',
        phone: '+923017130942',
        email: 'info@rabathall.com',
        address: 'Saadat Farooq Rd, Area Garrison, Saddar Town, Lahore, 54000, Pakistan',
      }),
    });
  } catch (e) {
    // ignore
  }
}

// Pre-migration shared links (#hallplan, #gallery, #hallmarks …) are translated
// into route hashes before the router reads the URL.
normalizeLegacyHash();

// No StrictMode: the ported DOM effects (page-enter fade, 94% reveal queue,
// coverflow autoplay) are intentionally single-initialised, exactly as in main.js.
createRoot(document.getElementById('root')).render(
  <HashRouter>
    <ThemeProvider>
      <CustomMenuProvider>
        <LightboxProvider>
          <ContactModalProvider>
            <ReviewModalProvider>
              <App />
            </ReviewModalProvider>
          </ContactModalProvider>
        </LightboxProvider>
      </CustomMenuProvider>
    </ThemeProvider>
  </HashRouter>,
);
