'use client';

import { Provider } from 'react-redux';
import { makeStore, AppStore } from './store';
import { useRef } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';

// Design tokens (design audit 2026-12-07): the MUI theme previously defined
// no palette and no typography, so MUI defaults leaked in (Roboto family,
// h6 20px/500, body 14px/400) wherever `sx` did not override. These values
// mirror the CSS tokens in src/app/globals.css — same brand colours, same
// Woodford family. Do not change a value here without updating globals.css
// and the Flutter app's lib/core/theme.dart as well.
const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#00A77F' },
    secondary: { main: '#E56A16' },
    error: { main: '#EF4444' },
    success: { main: '#22C55E' },
    background: { default: '#0E0E0E', paper: '#121316' },
    text: { primary: '#FFFFFF', secondary: '#9CA3AF' },
  },
  typography: {
    fontFamily: "'Woodford Bourne Pro', Arial, Helvetica, sans-serif",
    h6: { fontSize: '20px', fontWeight: 600, lineHeight: 1.6 },
    h5: { fontSize: '24px', fontWeight: 400, lineHeight: 1.33 },
    h4: { fontSize: '34px', fontWeight: 400, lineHeight: 1.23 },
    h3: { fontSize: '48px', fontWeight: 400, lineHeight: 1.17 },
    body1: { fontSize: '16px', fontWeight: 400, lineHeight: 1.5 },
    body2: { fontSize: '14px', fontWeight: 400, lineHeight: 1.5 },
    subtitle2: { fontSize: '14px', fontWeight: 500, lineHeight: 1.57 },
  },
  components: {
    MuiPopover: {
      defaultProps: {
        disableScrollLock: true,
      },
    },
    MuiMenu: {
      defaultProps: {
        disableScrollLock: true,
      },
    },
    MuiSelect: {
      defaultProps: {
        MenuProps: {
          disableScrollLock: true,
        },
      },
    },
    MuiModal: {
      defaultProps: {
        disableScrollLock: false,
      },
    },
    MuiDialog: {
      defaultProps: {
        disableScrollLock: false,
      },
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }
  return (
    <Provider store={storeRef.current}>
      <ThemeProvider theme={theme}>
        {children}
      </ThemeProvider>
    </Provider>
  );
}