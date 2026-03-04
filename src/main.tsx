import React from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from "react-error-boundary"
import "@github/spark/spark"

import App from './App.tsx'
import { ErrorFallback } from './ErrorFallback.tsx'

import "./main.css"
import "./styles/theme.css"
import "./index.css"

function initializeApp() {
  try {
    const rootElement = document.getElementById('root')
    if (!rootElement) {
      console.error('Failed to find the root element')
      throw new Error('Root element not found')
    }

    if (typeof React === 'undefined' || !React.useState) {
      console.error('React is not properly loaded')
      throw new Error('React is not available')
    }

    const root = createRoot(rootElement)
    root.render(
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <App />
      </ErrorBoundary>
    )
  } catch (error) {
    console.error('Failed to initialize app:', error)
    const rootElement = document.getElementById('root')
    if (rootElement) {
      rootElement.innerHTML = `
        <div style="display: flex; align-items: center; justify-center; min-height: 100vh; padding: 20px; background: #0a0a12; color: #fff; font-family: sans-serif;">
          <div style="max-width: 500px; text-align: center;">
            <h1 style="color: #ff4444; margin-bottom: 16px;">Initialization Error</h1>
            <p style="margin-bottom: 16px;">The application failed to initialize. Please refresh the page.</p>
            <pre style="background: rgba(255,255,255,0.1); padding: 16px; border-radius: 8px; text-align: left; overflow: auto;">
              ${error instanceof Error ? error.message : String(error)}
            </pre>
            <button onclick="window.location.reload()" style="margin-top: 16px; padding: 10px 20px; background: #44ccff; color: #000; border: none; border-radius: 8px; cursor: pointer; font-weight: bold;">
              Reload Page
            </button>
          </div>
        </div>
      `
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp)
} else {
  initializeApp()
}
