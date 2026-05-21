import React, { useState, useEffect } from 'react';
import api from './api';
import { useAuth } from './AuthContext';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const DashboardOverview = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalMotorcycles: 0,
    pendingBookings: 0,
    totalUsers: 0,
    totalRevenue: 0,
    approvedBookings: 0,
    rejectedBookings: 0,
  });
  const [monthlyRevenueData, setMonthlyRevenueData] = useState([]);
  const [topMotorcycles, setTopMotorcycles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      if (!user || !user.isAdmin) { // Only fetch if admin
        setLoading(false);
        return;
      }
      try {
        const [statsResponse, monthlyRevenueResponse, topMotorcyclesResponse] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/monthly-revenue'),
          api.get('/dashboard/top-motorcycles')
        ]);
        setStats(statsResponse.data);
        setMonthlyRevenueData(monthlyRevenueResponse.data);
        setTopMotorcycles(topMotorcyclesResponse.data);
      } catch (err) {
        setError('Failed to fetch dashboard statistics.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [user]);

  const calculatePercentage = (value) => {
    const total = stats.pendingBookings + stats.approvedBookings + stats.rejectedBookings;
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  };

  const approvedPct = calculatePercentage(stats.approvedBookings);
  const pendingPct = calculatePercentage(stats.pendingBookings);
  const rejectedPct = calculatePercentage(stats.rejectedBookings);

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard Overview</h1>
      
      {error && <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg shadow-sm">{error}</div>}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Total Motorcycles</p>
          <p className="text-2xl font-bold text-gray-900">{loading ? '...' : stats.totalMotorcycles}</p>
          <div className="h-1 w-12 mt-4 rounded bg-blue-500"></div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Pending Bookings</p>
          <p className="text-2xl font-bold text-gray-900">{loading ? '...' : stats.pendingBookings}</p>
          <div className="h-1 w-12 mt-4 rounded bg-yellow-500"></div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Total Users</p>
          <p className="text-2xl font-bold text-gray-900">{loading ? '...' : stats.totalUsers}</p>
          <div className="h-1 w-12 mt-4 rounded bg-purple-500"></div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 mb-1">Total Revenue</p>
          <p className="text-2xl font-bold text-gray-900">{loading ? '...' : `$${stats.totalRevenue.toLocaleString()}`}</p>
          <div className="h-1 w-12 mt-4 rounded bg-green-500"></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Monthly Revenue Chart */}
        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-semibold mb-6 text-gray-800">Revenue Growth (Last 6 Months)</h3>
          {loading ? (
            <div className="text-center text-gray-500">Loading chart data...</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={monthlyRevenueData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#8884d8" activeDot={{ r: 8 }} name="Revenue" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Booking Distribution */}
        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-xl font-semibold mb-6 text-gray-800">Booking Status Distribution</h3>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Approved</span>
                <span className="font-bold">{approvedPct}%</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-green-500 h-full transition-all duration-500" style={{ width: `${approvedPct}%` }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Pending</span>
                <span className="font-bold">{pendingPct}%</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-yellow-500 h-full transition-all duration-500" style={{ width: `${pendingPct}%` }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Rejected</span>
                <span className="font-bold">{rejectedPct}%</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-red-500 h-full transition-all duration-500" style={{ width: `${rejectedPct}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Rented Motorcycles Ranking */}
      <div className="mt-8 bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        <h3 className="text-xl font-semibold mb-6 text-gray-800">Top 5 Most Rented Motorcycles</h3>
        {loading ? (
          <div className="text-center text-gray-500">Loading ranking data...</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topMotorcycles} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={100} />
              <Tooltip />
              <Legend />
              <Bar dataKey="rentalCount" fill="#4F46E5" name="Total Rentals" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default DashboardOverview;