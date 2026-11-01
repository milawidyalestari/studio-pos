import React, { useReducer, type ReactNode } from 'react';
import { AppContext } from './app-context';
import { appReducer, initialState } from './app-state';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};
