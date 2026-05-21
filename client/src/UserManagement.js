import React, { useState, useEffect } from 'react';
import api from './api';
import { useAuth } from './AuthContext';

function UserManagement() {
  const { user: currentUser } = useAuth(); // Renamed to avoid conflict with 'user' in map
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null); // To track loading state for specific actions
  const [editingUser, setEditingUser] = useState(null); // User object being edited
  const [editFormData, setEditFormData] = useState({
    displayName: '',
    email: '',
    address: '',
    isAdmin: false,
  });

  useEffect(() => {
    if (currentUser && currentUser.isAdmin) {
      fetchUsers();
    } else if (currentUser) {
      setError('You do not have administrative access to manage users.');
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [currentUser]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/users');
      setUsers(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch users.');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (user) => {
    setEditingUser(user.id);
    setEditFormData({
      displayName: user.displayName || '',
      email: user.email,
      address: user.address || '',
      isAdmin: user.isAdmin,
    });
  };

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditFormData({
      ...editFormData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSaveEdit = async (userId) => {
    setActionLoading(userId);
    try {
      await api.put(`/users/${userId}`, editFormData);
      alert('User updated successfully!');
      setEditingUser(null);
      fetchUsers(); // Refresh the list
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update user.');
      console.error('Error updating user:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }
    try {
      await api.delete(`/users/${userId}`);
      alert('User deleted successfully!');
      fetchUsers(); // Refresh the list
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user.');
      console.error('Error deleting user:', err);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading users...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!currentUser || !currentUser.isAdmin) return <div className="p-8 text-center text-gray-600">Access Denied: You must be an administrator to manage users.</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">User Management</h1>

      {users.length === 0 ? (
        <p className="text-gray-600">No users found.</p>
      ) : (
        <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 overflow-x-auto"> {/* Added overflow-x-auto */}
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">Display Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Address</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[80px]">Admin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900 break-words">{user.id}</td> {/* Removed whitespace-nowrap, added break-words */}
                  <td className="px-6 py-4 text-sm text-gray-500 break-words"> {/* Removed whitespace-nowrap, added break-words */}
                    {editingUser === user.id ? <input type="text" name="displayName" value={editFormData.displayName} onChange={handleEditChange} className="border rounded px-2 py-1 w-full" /> : user.displayName || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 break-words"> {/* Removed whitespace-nowrap, added break-words */}
                    {editingUser === user.id ? <input type="email" name="email" value={editFormData.email} onChange={handleEditChange} className="border rounded px-2 py-1 w-full" /> : user.email}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 break-words"> {/* Removed whitespace-nowrap, added break-words */}
                    {editingUser === user.id ? <input type="text" name="address" value={editFormData.address} onChange={handleEditChange} className="border rounded px-2 py-1 w-full" /> : user.address || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500"> {/* Removed whitespace-nowrap */}
                    {editingUser === user.id ? <input type="checkbox" name="isAdmin" checked={editFormData.isAdmin} onChange={handleEditChange} className="form-checkbox h-5 w-5 text-blue-600" /> : (user.isAdmin ? 'Yes' : 'No')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {editingUser === user.id ? (
                      <>
                        <button onClick={() => handleSaveEdit(user.id)} disabled={actionLoading === user.id} className="text-indigo-600 hover:text-indigo-900 mr-3">
                          {actionLoading === user.id ? 'Saving...' : 'Save'}
                        </button>
                        <button onClick={() => setEditingUser(null)} disabled={actionLoading === user.id} className="text-gray-600 hover:text-gray-900">Cancel</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => handleEditClick(user)} disabled={actionLoading === user.id} className="text-blue-600 hover:text-blue-900 mr-3">Edit</button>
                        <button onClick={() => handleDeleteUser(user.id)}
                          disabled={actionLoading === user.id}
                          className="text-red-600 hover:text-red-900">
                          {actionLoading === user.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default UserManagement;