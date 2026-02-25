import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const MilestoneManagement = () => {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    order_index: 1,
    is_active: true
  });

  useEffect(() => {
    fetchMilestones();
  }, []);

  const fetchMilestones = async () => {
    try {
      const response = await api.get('/admin/milestones');
      setMilestones(response.data);
    } catch (error) {
      console.error('Error fetching milestones:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/milestones', formData);
      setFormData({
        title: '',
        description: '',
        order_index: milestones.length + 1,
        is_active: true
      });
      fetchMilestones();
    } catch (error) {
      console.error('Error creating milestone:', error);
      alert('Error creating milestone: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleUpdateMilestone = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/milestones/${editingMilestone.id}`, formData);
      setEditingMilestone(null);
      setFormData({
        title: '',
        description: '',
        order_index: 1,
        is_active: true
      });
      fetchMilestones();
    } catch (error) {
      console.error('Error updating milestone:', error);
      alert('Error updating milestone: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleEditMilestone = (milestone) => {
    setEditingMilestone(milestone);
    setFormData({
      title: milestone.title,
      description: milestone.description,
      order_index: milestone.order_index,
      is_active: milestone.is_active
    });
  };

  const handleDeleteMilestone = async (milestoneId) => {
    if (window.confirm('Are you sure you want to delete this milestone?')) {
      try {
        await api.delete(`/admin/milestones/${milestoneId}`);
        fetchMilestones();
      } catch (error) {
        console.error('Error deleting milestone:', error);
        alert('Error deleting milestone: ' + (error.response?.data?.message || error.message));
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingMilestone(null);
    setFormData({
      title: '',
      description: '',
      order_index: 1,
      is_active: true
    });
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="milestone-management">
      <h2>Milestone Management</h2>
      
      <div className="milestone-form">
        <h3>{editingMilestone ? 'Edit Milestone' : 'Create New Milestone'}</h3>
        <form onSubmit={editingMilestone ? handleUpdateMilestone : handleCreateMilestone}>
          <div className="form-group">
            <label htmlFor="title">Title</label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="order_index">Order</label>
            <input
              type="number"
              id="order_index"
              value={formData.order_index}
              onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) })}
              min="1"
              required
            />
          </div>
          
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              />
              Active
            </label>
          </div>
          
          <div className="form-actions">
            <button type="submit">
              {editingMilestone ? 'Update Milestone' : 'Create Milestone'}
            </button>
            {editingMilestone && (
              <button type="button" onClick={handleCancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
      
      <div className="milestone-list">
        <h3>Current Milestones</h3>
        {milestones.length === 0 ? (
          <p>No milestones found</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Title</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((milestone) => (
                <tr key={milestone.id}>
                  <td>{milestone.order_index}</td>
                  <td>{milestone.title}</td>
                  <td>{milestone.description}</td>
                  <td>
                    <span className={`status-badge ${milestone.is_active ? 'active' : 'inactive'}`}>
                      {milestone.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button 
                      onClick={() => handleEditMilestone(milestone)}
                      className="edit-btn"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => handleDeleteMilestone(milestone.id)}
                      className="delete-btn"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default MilestoneManagement;