import React from 'react';
import ReactDOM from 'react-dom/client';

const App = () => (
  <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
    <h1>MemeScout</h1>
    <p>Select a token address on any webpage to start analyzing.</p>
  </div>
);

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
