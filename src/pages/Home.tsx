import React from 'react';
import { Home as HomeIcon, BookOpen, MousePointer, Settings, HelpCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Home = () => {
    // Get current user
    const getCurrentUser = () => {
        try {
            const userStr = sessionStorage.getItem('current_user') || localStorage.getItem('azuro_user');
            if (userStr) {
                return JSON.parse(userStr);
            }
            return null;
        } catch (error) {
            return null;
        }
    };

    const user = getCurrentUser();
    const displayName = user?.full_name || user?.nama || user?.username || 'User';
    const role = user?.role || 'User';

    // Get current time for greeting
    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Selamat Pagi';
        if (hour < 15) return 'Selamat Siang';
        if (hour < 18) return 'Selamat Sore';
        return 'Selamat Malam';
    };

    // Guide items based on common features
    const guideItems = [
        {
            icon: MousePointer,
            title: 'Navigasi Menu',
            description: 'Gunakan menu sidebar di sebelah kiri untuk mengakses berbagai fitur aplikasi. Klik pada menu yang tersedia sesuai dengan hak akses Anda.'
        },
        {
            icon: BookOpen,
            title: 'Mulai Bekerja',
            description: 'Pilih menu sesuai kebutuhan Anda: Kasir untuk transaksi penjualan, Orderan untuk mengelola pesanan, atau Inventory untuk melihat stok barang.'
        },
        {
            icon: Settings,
            title: 'Pengaturan',
            description: 'Akses menu Settings untuk mengatur profil, preferensi aplikasi, dan konfigurasi sistem (khusus Administrator).'
        },
        {
            icon: HelpCircle,
            title: 'Butuh Bantuan?',
            description: 'Jika mengalami kendala atau memiliki pertanyaan, silakan hubungi Administrator atau tim IT untuk mendapatkan bantuan.'
        }
    ];

    return (
        <div className="p-6 bg-gradient-to-br from-blue-50 via-white to-purple-50 min-h-full">
            <div className="max-w-4xl mx-auto">
                {/* Welcome Section */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-700 text-white mb-6 shadow-lg">
                        <HomeIcon className="w-10 h-10" />
                    </div>

                    <p className="text-lg text-gray-500 mb-2">
                        {getGreeting()},
                    </p>

                    <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                        {displayName}
                    </h1>

                    <p className="text-gray-600 mb-4">
                        Selamat datang di Studio POS - Sistem Point of Sale untuk Digital Printing
                    </p>

                    <div className="inline-flex items-center px-5 py-2.5 bg-blue-700 text-white rounded-full text-sm font-semibold shadow-md">
                        <span className="mr-2">👤</span>
                        {role}
                    </div>
                </div>

                {/* Usage Guide Section */}
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                        📋 Panduan Penggunaan
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {guideItems.map((item, index) => {
                            const Icon = item.icon;
                            return (
                                <Card key={index} className="border border-gray-200 hover:shadow-md transition-shadow">
                                    <CardContent className="p-5">
                                        <div className="flex items-start gap-4">
                                            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-gray-900 mb-1">
                                                    {item.title}
                                                </h3>
                                                <p className="text-sm text-gray-600 leading-relaxed">
                                                    {item.description}
                                                </p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </div>

                {/* Footer Note */}
                <div className="text-center text-sm text-gray-400 mt-8">
                    <p>© 2024 Studio POS. Semua hak dilindungi.</p>
                </div>
            </div>
        </div>
    );
};

export default Home;

