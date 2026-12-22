declare global {
  interface Window {
    electronAPI: {
      database: {
        getInfo: () => Promise<{
          type: 'postgresql' | 'sqlite' | 'none';
          connected: boolean;
          currentTime?: string;
          error?: string;
        }>;
        query: (table: string, options?: any) => Promise<any[]>;
        create: (table: string, data: any) => Promise<any>;
        update: (table: string, id: string, data: any) => Promise<any>;
        delete: (table: string, id: string) => Promise<void>;
        deleteWhere: (table: string, where: any) => Promise<void>;
        transaction: (operations: any[]) => Promise<any[]>;
        updateConfig: (config: any) => Promise<any>;
        getConfig: () => Promise<any>;
      };
      orders: {
        getAll: () => Promise<any[]>;
      };
      dialog: {
        showOpenDialog: (options: any) => Promise<{
          canceled: boolean;
          filePaths: string[];
        }>;
        showSaveDialog: (options: any) => Promise<{
          canceled: boolean;
          filePath?: string;
        }>;
      };
      app: {
        getVersion: () => string;
        getPlatform: () => string;
        isDev: () => boolean;
      };
      print?: {
        print: (options: { html: string; printer?: string; copies?: number; pageWidth?: number }) => Promise<boolean>;
        getPrinters: () => Promise<any[]>;
      };
      shift?: {
        getActive: (userId: string) => Promise<{ data?: any; error?: string }>;
        open: (userId: string, startingCash: number) => Promise<{ data?: any; error?: string }>;
        close: (shiftId: string, actualCash: number, expectedCash: number, notes: string) => Promise<{ data?: any; error?: string }>;
        getHistory: () => Promise<{ data?: any[]; error?: string }>;
        getDetail: (shiftId: string) => Promise<{ data?: { shift: any; transactions: any[] }; error?: string }>;
      };
    };
  }
}

export { };
