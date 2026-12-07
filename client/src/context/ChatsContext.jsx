import React, { createContext, useContext, useState } from 'react';

const ChatsContext = createContext(null);

export function ChatsProvider({ children }) {
  const [chats, setChats] = useState(null);

  return <ChatsContext.Provider value={{ chats, setChats }}>{children}</ChatsContext.Provider>;
}

export function useChats() {
  return useContext(ChatsContext);
}
