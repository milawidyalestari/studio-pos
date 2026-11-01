import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  CreditCard,
  AlertTriangle,
  Wallet,
  LoaderCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useDashboardUnifiedData } from '@/hooks/useDashboardUnifiedData';
import { formatCurrency } from '@/utils/formatters';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface FinanceDashboardUnifiedProps {
  dateRange?: 'today' | 'week' | 'month' | 'year' | 'all' | 'custom';
  selectedDate?: Date;
  selectedEndDate?: Date;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const FinanceDashboardUnified: React.FC<FinanceDashboardUnifiedProps> = ({
  dateRange = 'today',
  selectedDate,
  selectedEndDate,
}) => {
  const { transactions, statistics, isLoading } = useDashboardUnifiedData(dateRange, selectedDate, selectedEndDate);

  // Calculate selected period statistics
  const periodStats = useMemo(() => {
    // Payment methods breakdown (income only)
    const paymentMethods: Record<string, number> = {};
    transactions.forEach(tx => {
      if (tx.type !== 'expense') {
        const method = tx.payment_method || 'Unknown';
        paymentMethods[method] = (paymentMethods[method] || 0) + tx.amount;
      }
    });

    return {
      paymentMethods,
    };
  }, [transactions]);

  // Format payment methods for display
  const paymentMethodsDisplay = useMemo(() => {
    const total = Object.values(periodStats.paymentMethods).reduce((a, b) => a + b, 0);
    return Object.entries(periodStats.paymentMethods)
      .map(([method, amount]) => ({
        name: method,
        amount,
        percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodStats.paymentMethods]);

  // Format data for charts
  const chartData = useMemo(() => {
    return statistics.dailyRevenue.map(day => ({
      date: new Date(day.date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }),
      revenue: day.revenue,
      transactions: day.transactionCount,
    }));
  }, [statistics.dailyRevenue]);

  const monthlyChartData = useMemo(() => {
    return statistics.monthlyRevenue.map(month => ({
      month: new Date(month.month + '-01').toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }),
      revenue: month.revenue,
      transactions: month.transactionCount,
    }));
  }, [statistics.monthlyRevenue]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Row: Revenue Snapshot & Cashflow */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Revenue Snapshot */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Revenue Snapshot
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                <p className="text-sm text-blue-600 font-medium mb-1">Total Pendapatan</p>
                <p className="text-2xl font-bold text-blue-900">{formatCurrency(statistics.totalRevenue)}</p>
                <p className="text-xs text-blue-500 mt-1">Dari {transactions.filter(t => t.type !== 'expense').length} transaksi</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg border border-red-100">
                <p className="text-sm text-red-600 font-medium mb-1">Total Pengeluaran</p>
                <p className="text-2xl font-bold text-red-900">{formatCurrency(statistics.totalExpenses)}</p>
                <p className="text-xs text-red-500 mt-1">{transactions.filter(t => t.type === 'expense').length} pengeluaran</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                <p className="text-sm text-green-600 font-medium mb-1">Net Revenue</p>
                <p className="text-2xl font-bold text-green-900">{formatCurrency(statistics.netRevenue)}</p>
                <p className="text-xs text-green-500 mt-1">Pendapatan - Pengeluaran</p>
              </div>
              <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                <p className="text-sm text-indigo-600 font-medium mb-1">Total Transaksi</p>
                <p className="text-2xl font-bold text-indigo-900">{transactions.filter(t => t.type !== 'expense').length}</p>
                <p className="text-xs text-indigo-500 mt-1">Dalam periode filter</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cashflow Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-purple-600" />
              Data Sources
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-blue-50 rounded">
                <span className="text-sm font-medium text-blue-700">Orders</span>
                <Badge variant="secondary">{transactions.filter(t => t.type === 'order').length}</Badge>
              </div>
              <div className="flex justify-between items-center p-2 bg-green-50 rounded">
                <span className="text-sm font-medium text-green-700">Cashier</span>
                <Badge variant="secondary">{transactions.filter(t => t.type === 'cashier').length}</Badge>
              </div>
              <div className="flex justify-between items-center p-2 bg-red-50 rounded">
                <span className="text-sm font-medium text-red-700">Pengeluaran</span>
                <Badge variant="secondary">{transactions.filter(t => t.type === 'expense').length}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Middle Row: Payment Methods & Top Products */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment Methods */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-orange-600" />
              Metode Pembayaran (Periode Filter)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {paymentMethodsDisplay.length > 0 ? (
                paymentMethodsDisplay.map((method) => (
                  <div key={method.name} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{method.name}</span>
                      <span className="text-gray-600">{formatCurrency(method.amount)}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-orange-500 h-2 rounded-full"
                        style={{ width: `${method.percentage}%` }}
                      />
                    </div>
                    <div className="text-xs text-gray-500">{method.percentage}%</div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">Tidak ada transaksi pada periode ini</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              Produk Terlaris (7 Hari Terakhir)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {statistics.topProducts.length > 0 ? (
                statistics.topProducts.slice(0, 5).map((product, index) => (
                  <div key={product.name} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{product.name}</p>
                      <p className="text-xs text-gray-500">{product.quantity} unit</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-green-600">{formatCurrency(product.revenue)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">Tidak ada data produk</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              Revenue Harian
            </CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => formatCurrency(value)} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3b82f6"
                    name="Revenue"
                    strokeWidth={2}
                    isAnimationActive={false} // Prevent blinking on refresh
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                Tidak ada data
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-green-600" />
              Revenue Bulanan
            </CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => formatCurrency(value)} />
                  <Legend />
                  <Bar
                    dataKey="revenue"
                    fill="#10b981"
                    name="Revenue"
                    isAnimationActive={false} // Prevent blinking on refresh
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                Tidak ada data
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-blue-600" />
            Transaksi Terbaru
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Kode</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Nama</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Sumber</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Tanggal</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-700">Metode</th>
                  <th className="text-right py-2 px-2 font-semibold text-gray-700">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {statistics.recentTransactions.length > 0 ? (
                  statistics.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-2 font-mono text-xs text-gray-600">{tx.transaction_code}</td>
                      <td className="py-3 px-2 text-sm text-gray-700 font-medium">{tx.customer_name || '-'}</td>
                      <td className="py-3 px-2">
                        <Badge
                          variant={tx.type === 'expense' ? 'destructive' : tx.type === 'order' ? 'default' : 'secondary'}
                          className={tx.type === 'expense' ? 'bg-red-100 text-red-700' : ''}
                        >
                          {tx.type === 'order' ? 'Order' : tx.type === 'cashier' ? 'Kasir' : 'Pengeluaran'}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-gray-600">
                        {tx.date.toLocaleDateString('id-ID', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-2 text-gray-600">{tx.payment_method || '-'}</td>
                      <td className={`py-3 px-2 text-right font-semibold ${tx.type === 'expense' ? 'text-red-600' : 'text-gray-900'}`}>
                        {tx.type === 'expense' ? '-' : ''}{formatCurrency(tx.amount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      Tidak ada transaksi
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FinanceDashboardUnified;
