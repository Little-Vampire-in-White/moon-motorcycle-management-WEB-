import React from 'react';
import { useState } from 'react';
import { useAuth } from './AuthContext'; // Ensure this is ./ not ../
import MotorcycleManagement from './MotorcycleManagement'; // Import the new component
import BookingManagement from './BookingManagement'; // New
import UserManagement from './UserManagement'; // New
import DashboardOverview from './DashboardOverview';

function DashboardLayout() {
  const { user, logout } = useAuth();
  const [activeView, setActiveView] = useState('overview');

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* Top Navigation Bar */}
      <nav className="bg-gray-900 text-white p-4 shadow-md">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold">Moon Moto Dashboard</h1>
          <div className="flex items-center space-x-4">
            {user && <span className="text-sm">Welcome, {user.displayName || user.email} {user.isAdmin && <span className="text-blue-300">(Admin)</span>}</span>}
            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="flex flex-1">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-gray-800 text-white p-4 shadow-lg">
          <nav>
            <ul>
              <li className="mb-2">
                <button 
                  onClick={() => setActiveView('overview')}
                  className={`w-full text-left block py-2 px-4 rounded hover:bg-gray-700 transition-colors ${activeView === 'overview' ? 'bg-gray-700' : ''}`}
                >
                  Dashboard Overview
                </button>
              </li>
              <li className="mb-2">
                <button 
                  onClick={() => setActiveView('motorcycles')}
                  className={`w-full text-left block py-2 px-4 rounded hover:bg-gray-700 transition-colors ${activeView === 'motorcycles' ? 'bg-gray-700' : ''}`}
                >
                  Motorcycle Management
                </button>
              </li>
              <li className="mb-2">
                <button 
                  onClick={() => setActiveView('bookings')}
                  className={`w-full text-left block py-2 px-4 rounded hover:bg-gray-700 transition-colors ${activeView === 'bookings' ? 'bg-gray-700' : ''}`}
                >
                  Booking Management
                </button>
              </li>
              {user && user.isAdmin && (
                <li className="mb-2">
                  <button 
                    onClick={() => setActiveView('users')}
                    className={`w-full text-left block py-2 px-4 rounded hover:bg-gray-700 transition-colors ${activeView === 'users' ? 'bg-gray-700' : ''}`}
                  >
                    User Management
                  </button>
                </li>
              )}
            </ul>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-auto">
          {activeView === 'overview' && <DashboardOverview />}
          {activeView === 'motorcycles' && <MotorcycleManagement />}
          {activeView === 'bookings' && <BookingManagement />}
          {activeView === 'users' && <UserManagement />}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;