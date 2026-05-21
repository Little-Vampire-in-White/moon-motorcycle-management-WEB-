import React, { useState, useEffect } from 'react';
import api from './api';
import { useAuth } from './AuthContext';

function MotorcycleManagement() {
  const { user } = useAuth();
  const [motorcycles, setMotorcycles] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    imageUrl: '',
    engine: '',
    power: '',
    torque: '',
    id: null // For editing
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchMotorcycles();
  }, []);

  const fetchMotorcycles = async () => {
    try {
      const response = await api.get('/motorcycles');
      setMotorcycles(response.data);
    } catch (error) {
      console.error('Error fetching motorcycles:', error);
      // Handle error, e.g., show a message to the user
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData };
    setIsSubmitting(true);
    delete payload.id; // Don't send ID in the body for POST/PUT

    try {
      if (formData.id) {
        await api.put(`/motorcycles/${formData.id}`, payload);
        alert('Motorcycle Updated Successfully!');
      } else {
        await api.post('/motorcycles', payload);
        alert('Motorcycle Added Successfully!');
      }
      setFormData({ name: '', description: '', price: '', imageUrl: '', engine: '', power: '', torque: '', id: null });
      fetchMotorcycles();
    } catch (error) {
      alert(error.response?.data?.message || `Error ${formData.id ? 'updating' : 'adding'} motorcycle. Make sure you are logged in as admin.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (bike) => {
    setFormData(bike); // Populate form with bike data for editing
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Scroll to form
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm('Are you sure you want to delete this motorcycle?')) {
      return;
    }
    // No specific loading state for delete button, but could add one if needed
    try {
      await api.delete(`/motorcycles/${id}`);
      alert('Motorcycle Deleted Successfully!');
      fetchMotorcycles();
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting motorcycle. Make sure you are logged in as admin.');
      console.error('Delete Motorcycle Error:', error);
    } finally {
      // If a specific loading state was added for delete, it would be reset here
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Motorcycle Management</h1>

      {user && user.isAdmin && (
        <div className="bg-white rounded-xl shadow-md p-8 mb-10 border border-gray-100">
          <h2 className="text-2xl font-semibold mb-6 text-gray-800">Add New Motorcycle</h2>
          {formData.id && <p className="text-sm text-gray-500 mb-4">Editing Motorcycle ID: {formData.id}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <input name="name" placeholder="Motorcycle Name" value={formData.name} onChange={handleInputChange} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required />
            <input name="price" type="number" placeholder="Price (USD)" value={formData.price} onChange={handleInputChange} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required />
            <input name="engine" placeholder="Engine (e.g. 1000cc V-Twin)" value={formData.engine} onChange={handleInputChange} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            <input name="power" placeholder="Max Power (e.g. 200 HP)" value={formData.power} onChange={handleInputChange} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            <input name="torque" placeholder="Max Torque (e.g. 113 Nm)" value={formData.torque} onChange={handleInputChange} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            <input name="imageUrl" placeholder="Image URL" value={formData.imageUrl} onChange={handleInputChange} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            <textarea name="description" placeholder="Description" value={formData.description} onChange={handleInputChange} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none md:col-span-2 lg:col-span-3" rows="3"></textarea>
            
            <button type="submit" disabled={isSubmitting} className="md:col-span-2 lg:col-span-3 bg-gray-900 text-white font-bold py-3 px-6 rounded-lg hover:bg-gray-800 transition-colors uppercase tracking-wider">
              {isSubmitting ? (formData.id ? 'Updating...' : 'Adding...') : (formData.id ? 'Update Motorcycle' : 'Add to Inventory')}
            </button>
            {formData.id && (
              <button type="button" disabled={isSubmitting} onClick={() => setFormData({ name: '', description: '', price: '', imageUrl: '', engine: '', power: '', torque: '', id: null })}
                className="md:col-span-2 lg:col-span-3 bg-gray-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-gray-600 transition-colors uppercase tracking-wider">
                Cancel Edit
              </button>
            )}
          </form>
        </div>
      )}

      <h2 className="text-2xl font-semibold mb-6 text-gray-800">Current Fleet</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {motorcycles.map((bike) => (
          <div key={bike.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow">
            <div className="h-48 bg-gray-200">
              <img src={bike.imageUrl || 'https://via.placeholder.com/400x250?text=No+Image'} alt={bike.name} className="w-full h-full object-cover" />
            </div>
            <div className="p-6">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-xl font-bold text-gray-900">{bike.name}</h3>
                <span className="bg-green-100 text-green-800 text-sm font-bold px-3 py-1 rounded-full">${bike.price}</span>
              </div>
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">{bike.description}</p>
              <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-gray-500 uppercase tracking-tight">
                <div className="bg-gray-50 p-2 rounded">Engine: <span className="text-gray-900 block">{bike.engine || 'N/A'}</span></div>
                <div className="bg-gray-50 p-2 rounded">Power: <span className="text-gray-900 block">{bike.power || 'N/A'}</span></div>
              </div>
              {user && user.isAdmin && (
                <div className="mt-4 flex justify-end space-x-2">
                  <button onClick={() => handleEditClick(bike)} className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-600">Edit</button>
                  <button onClick={() => handleDeleteClick(bike.id)} className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-600">Delete</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MotorcycleManagement;