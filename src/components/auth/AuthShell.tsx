import React from 'react';
import { WindowControls } from '@/components/WindowControls';
import { APP_CONFIG } from '@/utils/constants';
import { cn } from '@/lib/utils';
import appLogo from '@/assets/app-logo.png';

/**
 * Tampilan bersama untuk halaman sebelum masuk aplikasi (login & setup pertama kali).
 * Hanya berisi UI: latar biru Cetakasir, kartu putih, logo, dan kontrol jendela.
 */

// Warna brand Cetakasir (#0050C8). Di-scope ke halaman auth saja supaya
// komponen shadcn (Button, Progress, focus ring) ikut biru tanpa mengubah halaman lain.
const brandVars = {
  '--primary': '216 100% 39%',
  '--primary-foreground': '0 0% 100%',
  '--ring': '216 100% 39%',
} as React.CSSProperties;

interface AuthShellProps {
  children: React.ReactNode;
  /** Tanpa latar biru: hanya kartu yang melayang di jendela transparan. */
  transparent?: boolean;
}

const dragRegion = { WebkitAppRegion: 'drag' } as React.CSSProperties;

export const authDragRegion = dragRegion;

export const AuthShell: React.FC<AuthShellProps> = ({ children, transparent = false }) => {
  if (transparent) {
    return (
      <div
        className="fixed inset-0 flex overflow-y-auto bg-transparent p-6 text-slate-900"
        style={brandVars}
      >
        <div className="m-auto flex w-full justify-center">{children}</div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 overflow-hidden text-slate-900"
      style={{
        ...brandVars,
        background: 'linear-gradient(135deg, #0A58D6 0%, #0050C8 42%, #0A2E73 100%)',
      }}
    >
      {/* Dekorasi latar */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-[120px] -top-[150px] h-[460px] w-[460px] rounded-full bg-white/10 blur-[2px]" />
        <div className="absolute -bottom-[120px] -right-[80px] h-[360px] w-[360px] rounded-full bg-white/[0.08] blur-[2px]" />
        <div className="absolute bottom-[120px] left-[160px] h-[220px] w-[220px] rounded-full bg-white/[0.06] blur-[2px]" />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(circle at 50% 42%, #000 0%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 42%, #000 0%, transparent 72%)',
          }}
        />
      </div>

      {/* Area geser jendela + kontrol jendela (jendela Electron tanpa frame) */}
      <div
        className="absolute inset-x-0 top-0 z-30 flex h-9 items-center justify-end"
        style={dragRegion}
      >
        <div style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <WindowControls />
        </div>
      </div>

      {/* Konten */}
      <div className="absolute inset-0 z-10 overflow-y-auto">
        <div className="flex min-h-full flex-col items-center px-6 pb-4 pt-12">
          <div className="flex w-full flex-1 items-center justify-center">{children}</div>
          <div className="mt-5 text-center text-xs text-white/65">
            {APP_CONFIG.APP_NAME} Desktop &middot; v{APP_CONFIG.VERSION}
          </div>
        </div>
      </div>
    </div>
  );
};

interface AuthCardProps {
  children: React.ReactNode;
  className?: string;
}

export const AuthCard: React.FC<AuthCardProps> = ({ children, className }) => (
  <div
    className={cn(
      'w-full max-w-[420px] rounded-[22px] border border-white/40 bg-white/[0.97] px-9 pb-7 pt-9 backdrop-blur-xl',
      'shadow-[0_30px_70px_rgba(5,20,60,0.35)]',
      className
    )}
  >
    {children}
  </div>
);

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 64, className }) => (
  <img
    src={appLogo}
    alt=""
    aria-hidden
    draggable={false}
    className={cn('shrink-0 select-none object-contain', className)}
    style={{ width: size, height: size }}
  />
);

/** Logo + nama + tagline, susunan tengah (dipakai di kartu login). */
export const BrandHeader: React.FC = () => (
  <div className="mb-5 flex flex-col items-center gap-3" style={dragRegion}>
    <BrandLogo />
    <div className="text-center">
      <div className="text-2xl font-extrabold leading-none tracking-tight text-slate-900">
        {APP_CONFIG.APP_NAME}
      </div>
      <div className="mt-1.5 text-[12.5px] text-slate-500">{APP_CONFIG.TAGLINE}</div>
    </div>
  </div>
);

export const AuthFooter: React.FC = () => (
  <div className="mt-5 text-center text-[11.5px] text-slate-400">
    &copy; {new Date().getFullYear()} {APP_CONFIG.APP_NAME} &middot; Semua hak dilindungi
  </div>
);

export default AuthShell;
