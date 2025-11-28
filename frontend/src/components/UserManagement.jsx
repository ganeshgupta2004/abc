import { useState, useEffect } from 'react';
import axios from 'axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function UserManagement({ open, onClose }) {
  const [users, setUsers] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    password: '',
    role: 'lead_follower'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchUsers();
    }
  }, [open]);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast.error('Failed to load users');
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API}/auth/register`, formData);
      toast.success('User added successfully!');
      setShowAddForm(false);
      setFormData({
        email: '',
        name: '',
        password: '',
        role: 'lead_follower'
      });
      fetchUsers();
    } catch (error) {
      console.error('Failed to add user:', error);
      toast.error(error.response?.data?.detail || 'Failed to add user');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete ${userName}?`)) {
      return;
    }

    try {
      await axios.delete(`${API}/users/${userId}`);
      toast.success('User deleted successfully!');
      fetchUsers();
    } catch (error) {
      console.error('Failed to delete user:', error);
      toast.error('Failed to delete user');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="user-management-dialog">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-stone-800">User Management</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {!showAddForm ? (
            <div className="flex justify-end">
              <Button
                onClick={() => setShowAddForm(true)}
                className="bg-amber-600 hover:bg-amber-700 text-white"
                data-testid="show-add-user-button"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add User
              </Button>
            </div>
          ) : (
            <form onSubmit={handleAddUser} className="bg-stone-50 rounded-xl p-5 space-y-4">
              <h3 className="font-semibold text-stone-800 mb-4">Add New User</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-stone-700 font-medium">
                    Name *
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="border-stone-300"
                    data-testid="user-name-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-stone-700 font-medium">
                    Email *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="border-stone-300"
                    data-testid="user-email-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-stone-700 font-medium">
                    Password *
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    className="border-stone-300"
                    data-testid="user-password-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role" className="text-stone-700 font-medium">
                    Role *
                  </Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value) => setFormData({ ...formData, role: value })}
                  >
                    <SelectTrigger className="border-stone-300" data-testid="user-role-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lead_follower">Lead Follower</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddForm(false);
                    setFormData({
                      email: '',
                      name: '',
                      password: '',
                      role: 'lead_follower'
                    });
                  }}
                  disabled={loading}
                  className="border-stone-300"
                  data-testid="user-cancel-button"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                  data-testid="user-submit-button"
                >
                  {loading ? 'Adding...' : 'Add User'}
                </Button>
              </div>
            </form>
          )}

          {/* Users List */}
          <div className="space-y-3">
            <h3 className="font-semibold text-stone-800">All Users ({users.length})</h3>
            <div className="space-y-2" data-testid="users-list">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between bg-white rounded-lg p-4 border border-stone-200"
                  data-testid={`user-item-${user.id}`}
                >
                  <div>
                    <p className="font-medium text-stone-800">{user.name}</p>
                    <p className="text-sm text-stone-600">{user.email}</p>
                    <p className="text-xs text-stone-500 mt-1">
                      Role: <span className="font-medium">{user.role === 'admin' ? 'Admin' : 'Lead Follower'}</span>
                    </p>
                  </div>
                  {user.role !== 'admin' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteUser(user.id, user.name)}
                      className="border-red-300 text-red-600 hover:bg-red-50"
                      data-testid={`user-delete-${user.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
