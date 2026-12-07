import React, { createContext, useContext, useState } from 'react';

const ChatsContext = createContext(null);

export function ChatsProvider({ children }) {
  const [chats, setChats] = useState(null);
  const [transport, setTransport] = useState('http');

  return <ChatsContext.Provider value={{ chats, setChats, transport, setTransport }}>{children}</ChatsContext.Provider>;
}

export function useChats() {
  return useContext(ChatsContext);
}
