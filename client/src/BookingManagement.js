import React, { useState, useEffect, useCallback } from 'react';
import api from './api';
import { useAuth } from './AuthContext';

function BookingManagement() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null); // To track loading state for specific actions

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = user.isAdmin ? '/bookings' : '/bookings/my-bookings';
      const response = await api.get(endpoint);
      setBookings(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch bookings.');
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchBookings();
    } else {
      setLoading(false);
    }
  }, [user, fetchBookings]);

  const handleStatusUpdate = async (bookingId, status, rejectionReason = null) => {
    setActionLoading(bookingId);
    if (!window.confirm(`Are you sure you want to ${status} this booking?`)) {
      setActionLoading(null);
      return;
    }
    try {
      await api.patch(`/bookings/${bookingId}`, { status, rejectionReason });
      alert(`Booking ${status} successfully!`);
      fetchBookings(); // Refresh the list
    } catch (err) {
      alert(err.response?.data?.message || `Failed to update booking status to ${status}.`);
      console.error('Error updating booking status:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to delete this booking? This action cannot be undone.')) {
      return;
    }
    try {
      await api.delete(`/bookings/${bookingId}`);
      alert('Booking deleted successfully!');
      fetchBookings(); // Refresh the list
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete booking.');
      console.error('Error deleting booking:', err);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading bookings...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">{user.isAdmin ? 'Booking Management' : 'My Bookings'}</h1>

      {bookings.length === 0 ? (
        <p className="text-gray-600">No bookings found.</p>
      ) : (
        <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Motorcycle</th>
                {user.isAdmin && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dates</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cost</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                {user.isAdmin && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{booking.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{booking.motorcycleName}</td>
                  {user.isAdmin && <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{booking.userName || booking.userEmail}</td>}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(booking.startDate).toLocaleDateString()} - {new Date(booking.endDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${booking.totalCost}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      booking.status === 'approved' ? 'bg-green-100 text-green-800' :
                      booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {booking.status}
                    </span>
                  </td>
                  {user.isAdmin && (
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {booking.status === 'pending' && (
                        <>
                          <button onClick={() => handleStatusUpdate(booking.id, 'approved')} className="text-green-600 hover:text-green-900 mr-3">Approve</button>
                        <button onClick={() => handleStatusUpdate(booking.id, 'rejected', prompt('Reason for rejection:'))}
                          className="text-yellow-600 hover:text-yellow-900 mr-3"
                          disabled={actionLoading === booking.id}
                        >
                          {actionLoading === booking.id ? 'Processing...' : 'Reject'}
                        </button>
                        </>
                      )}
                    <button onClick={() => handleDeleteBooking(booking.id)} className="text-red-600 hover:text-red-900" disabled={actionLoading === booking.id}>
                      {actionLoading === booking.id ? 'Deleting...' : 'Delete'}
                    </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default BookingManagement;