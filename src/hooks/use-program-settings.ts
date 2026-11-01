import { useState, useEffect } from 'react';

/**
 * Hook untuk mengakses pengaturan program
 */
export const useProgramSettings = () => {
  const [programName, setProgramName] = useState<string>('Azuro');
  const [programLogo, setProgramLogo] = useState<string>('');
  const [currency, setCurrency] = useState<string>('IDR');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load settings dari localStorage
    const savedProgramName = localStorage.getItem('programName');
    const savedProgramLogo = localStorage.getItem('programLogo');
    const savedCurrency = localStorage.getItem('currency');

    if (savedProgramName) setProgramName(savedProgramName);
    if (savedProgramLogo) setProgramLogo(savedProgramLogo);
    if (savedCurrency) setCurrency(savedCurrency);

    setIsLoading(false);
  }, []);

  const updateProgramName = (name: string) => {
    setProgramName(name);
    localStorage.setItem('programName', name);
  };

  const updateProgramLogo = (logo: string) => {
    setProgramLogo(logo);
    localStorage.setItem('programLogo', logo);
  };

  const updateCurrency = (curr: string) => {
    setCurrency(curr);
    localStorage.setItem('currency', curr);
  };

  return {
    programName,
    programLogo,
    currency,
    isLoading,
    updateProgramName,
    updateProgramLogo,
    updateCurrency,
  };
};
