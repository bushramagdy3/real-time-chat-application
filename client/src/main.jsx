import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ChatsProvider } from './context/ChatsContext.jsx';
import './styles/common.css';
import './styles/chats.css';
import './styles/auth.css';
import './styles/home.css';
import './styles/theme.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ChatsProvider><App /></ChatsProvider>
  </BrowserRouter>,
);
