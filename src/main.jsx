import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { ContactModalProvider } from './context/ContactModalContext.jsx';
import { ReviewModalProvider } from './context/ReviewModalContext.jsx';
import { LightboxProvider } from './context/LightboxContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { CustomMenuProvider } from './context/CustomMenuContext.jsx';
import { normalizeLegacyHash } from './lib/navigation.js';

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
